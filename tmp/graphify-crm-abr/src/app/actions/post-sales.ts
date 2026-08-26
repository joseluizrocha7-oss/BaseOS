"use server";

import { z } from "zod";
import { and, asc, eq, isNotNull, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { comissoes, leads } from "@/db/schema";
import {
  escopoDeLeads,
  exigirLeadNoEscopo,
  exigirSessao,
  registrarAuditoria,
} from "@/lib/dal";

/**
 * Pos-venda: comissao e renovacao.
 *
 * Comissao nao pende do lead por acaso. O agenciamento costuma ser liberado
 * pela compensacao da primeira mensalidade, e o cancelamento cedo gera estorno
 * escalonado: por isso a comissao vive presa ao lead e o funil continua depois
 * do "fechou". A regra de cada operadora sai do contrato de corretagem e fica
 * em `operadoras.regraComissao`, nao em codigo.
 *
 * Toda consulta aqui atravessa o escopo de leads: comissao de lead que o
 * corretor nao pode ver tambem nao pode aparecer no financeiro dele.
 */

const idSchema = z.coerce.number().int().positive();

export async function listarComissoes() {
  const usuario = await exigirSessao();

  return db
    .select({ comissao: comissoes, lead: leads })
    .from(comissoes)
    .innerJoin(leads, eq(comissoes.leadId, leads.id))
    .where(escopoDeLeads(usuario))
    .orderBy(asc(comissoes.dataEsperada));
}

const novaComissaoSchema = z.object({
  leadId: idSchema,
  parcela: z.coerce.number().int().min(1).max(120),
  valorEsperado: z.coerce.number().positive().max(1_000_000),
  dataEsperada: z.coerce.date(),
  descricao: z.string().trim().max(200).optional(),
});

function texto(fd: FormData, campo: string): string | undefined {
  const v = fd.get(campo);
  if (typeof v !== "string") return undefined;
  const limpo = v.trim();
  return limpo === "" ? undefined : limpo;
}

export async function criarComissao(formData: FormData) {
  const usuario = await exigirSessao();

  const dados = novaComissaoSchema.parse({
    leadId: formData.get("leadId"),
    parcela: formData.get("parcela"),
    valorEsperado: formData.get("valorEsperado"),
    dataEsperada: formData.get("dataEsperada"),
    descricao: texto(formData, "descricao"),
  });

  await exigirLeadNoEscopo(usuario, dados.leadId);

  const [nova] = await db
    .insert(comissoes)
    .values({
      leadId: dados.leadId,
      parcela: dados.parcela,
      valorEsperado: dados.valorEsperado.toFixed(2),
      dataEsperada: dados.dataEsperada,
      descricao: dados.descricao ?? null,
      status: "pendente",
    })
    .returning({ id: comissoes.id });

  await registrarAuditoria({
    usuario,
    acao: "criacao",
    tabela: "comissoes",
    registroId: nova.id,
  });

  revalidatePath("/financeiro");
}

const baixaSchema = z.object({
  comissaoId: idSchema,
  valorPago: z.coerce.number().positive().max(1_000_000),
});

export async function darBaixaComissao(id: number, valor: number) {
  const usuario = await exigirSessao();
  const dados = baixaSchema.parse({ comissaoId: id, valorPago: valor });

  // O dono da comissao e o lead. Confirmar o escopo pelo lead, e nao pela
  // comissao solta, e o que impede baixar parcela de carteira alheia.
  const [alvo] = await db
    .select({ leadId: comissoes.leadId })
    .from(comissoes)
    .innerJoin(leads, eq(comissoes.leadId, leads.id))
    .where(and(eq(comissoes.id, dados.comissaoId), escopoDeLeads(usuario)))
    .limit(1);

  if (!alvo) throw new Error("Comissao nao encontrada.");

  await db
    .update(comissoes)
    .set({
      status: "pago",
      valorPago: dados.valorPago.toFixed(2),
      dataPagamento: new Date(),
    })
    .where(eq(comissoes.id, dados.comissaoId));

  await registrarAuditoria({
    usuario,
    acao: "baixa_comissao",
    tabela: "comissoes",
    registroId: dados.comissaoId,
    camposTocados: ["status", "valorPago", "dataPagamento"],
  });

  revalidatePath("/financeiro");
}

/**
 * Contratos com aniversario proximo. O reajuste anual e a data de aniversario
 * sao o momento em que a carteira se perde para outro corretor, entao o alerta
 * vale mais que o relatorio.
 */
export async function listarRenovacoes() {
  const usuario = await exigirSessao();

  const limite = new Date();
  limite.setMonth(limite.getMonth() + 1);

  return db
    .select()
    .from(leads)
    .where(
      and(
        escopoDeLeads(usuario),
        eq(leads.etapa, "vigente"),
        isNotNull(leads.dataAniversario),
        lte(leads.dataAniversario, limite),
      ),
    )
    .orderBy(asc(leads.dataAniversario));
}
