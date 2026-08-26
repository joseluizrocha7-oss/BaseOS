"use server";

import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import {
  ETAPAS,
  MOTIVOS_PERDA,
  beneficiarios,
  leadEventos,
  leads,
  operadoras,
  type Etapa,
} from "@/db/schema";
import {
  escopoDeLeads,
  exigirLeadNoEscopo,
  exigirSessao,
  registrarAuditoria,
} from "@/lib/dal";

/**
 * Toda funcao exportada daqui e um endpoint POST publico. A primeira linha de
 * cada uma e `exigirSessao()`, e todo argumento passa por Zod antes de tocar
 * o banco. Nenhuma delas aceita `corretoraId` ou `corretorId` como argumento:
 * esses valores saem da sessao.
 */

const idSchema = z.coerce.number().int().positive();

/* ------------------------------------------------------------------ *
 * Leitura
 * ------------------------------------------------------------------ */

export async function listarLeads() {
  const usuario = await exigirSessao();

  return db
    .select({ lead: leads, operadora: operadoras })
    .from(leads)
    .leftJoin(operadoras, eq(leads.operadoraId, operadoras.id))
    .where(escopoDeLeads(usuario))
    .orderBy(desc(leads.ultimaMovimentacao));
}

export async function listarPipeline() {
  const usuario = await exigirSessao();

  return db
    .select({ lead: leads, operadora: operadoras })
    .from(leads)
    .leftJoin(operadoras, eq(leads.operadoraId, operadoras.id))
    .where(escopoDeLeads(usuario))
    .orderBy(desc(leads.ultimaMovimentacao));
}

export async function detalheLead(idBruto: number) {
  const usuario = await exigirSessao();
  const id = idSchema.parse(idBruto);

  const [lead] = await db
    .select()
    .from(leads)
    .where(and(eq(leads.id, id), escopoDeLeads(usuario)))
    .limit(1);

  if (!lead) return null;

  const [vidas, eventos] = await Promise.all([
    db.select().from(beneficiarios).where(eq(beneficiarios.leadId, id)),
    db
      .select()
      .from(leadEventos)
      .where(eq(leadEventos.leadId, id))
      .orderBy(desc(leadEventos.criadoEm)),
  ]);

  // Abrir cadastro de titular e acesso a dado pessoal, e acesso a dado pessoal
  // se registra: e essa trilha que responde "quem viu o que" num incidente.
  await registrarAuditoria({
    usuario,
    acao: "leitura",
    tabela: "leads",
    registroId: id,
  });

  return { lead, beneficiarios: vidas, eventos };
}

/* ------------------------------------------------------------------ *
 * Escrita
 * ------------------------------------------------------------------ */

const modalidadeSchema = z.enum([
  "PME",
  "Adesao",
  "Individual",
  "Odontologico",
  "Senior",
]);

const novoLeadSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome."),
  telefone: z.string().trim().max(40).optional(),
  email: z.string().trim().max(200).optional(),
  cidade: z.string().trim().max(120).optional(),
  modalidade: modalidadeSchema.optional(),
  vidas: z.coerce.number().int().positive().max(999).optional(),
  cnpj: z.string().trim().max(20).optional(),
  observacoes: z.string().trim().max(2000).optional(),
});

function texto(fd: FormData, campo: string): string | undefined {
  const v = fd.get(campo);
  if (typeof v !== "string") return undefined;
  const limpo = v.trim();
  return limpo === "" ? undefined : limpo;
}

export async function criarLead(formData: FormData) {
  const usuario = await exigirSessao();

  const dados = novoLeadSchema.parse({
    nome: texto(formData, "nome"),
    telefone: texto(formData, "telefone"),
    email: texto(formData, "email"),
    cidade: texto(formData, "cidade"),
    modalidade: texto(formData, "modalidade"),
    vidas: texto(formData, "vidas"),
    cnpj: texto(formData, "cnpj"),
    observacoes: texto(formData, "observacoes"),
  });

  const [novo] = await db
    .insert(leads)
    .values({
      // Da sessao, nunca do formulario.
      corretoraId: usuario.corretoraId,
      corretorId: usuario.id,
      nome: dados.nome,
      telefone: dados.telefone ?? null,
      email: dados.email ?? null,
      cidade: dados.cidade ?? null,
      modalidade: dados.modalidade,
      vidas: dados.vidas,
      cnpj: dados.cnpj ?? null,
      observacoes: dados.observacoes ?? null,
      canal: "cadastro_manual",
      etapa: "novo",
    })
    .returning({ id: leads.id });

  await registrarAuditoria({
    usuario,
    acao: "criacao",
    tabela: "leads",
    registroId: novo.id,
  });

  revalidatePath("/pipeline");
  revalidatePath("/leads");
  // Abre o cadastro recem criado: quem acabou de digitar o nome e telefone
  // ainda tem o resto do contexto na cabeca, e e ali que a qualificacao entra.
  redirect(`/leads/${novo.id}`);
}

const moverSchema = z.object({
  leadId: idSchema,
  etapa: z.enum(ETAPAS),
  motivoPerda: z.enum(MOTIVOS_PERDA).optional(),
});

/**
 * Mover para "perdido" exige motivo em lista fechada.
 *
 * Nao e burocracia: sem motivo registrado, o funil nao responde por que a
 * campanha nao converte, e a decisao de verba passa a ser tomada no chute.
 */
export async function moverEtapa(
  leadId: number,
  etapa: Etapa,
  motivoPerda?: string,
) {
  const usuario = await exigirSessao();
  const dados = moverSchema.parse({ leadId, etapa, motivoPerda });

  await exigirLeadNoEscopo(usuario, dados.leadId);

  if (dados.etapa === "perdido" && !dados.motivoPerda) {
    throw new Error("Informe o motivo da perda antes de mover o card.");
  }

  const agora = new Date();

  await db
    .update(leads)
    .set({
      etapa: dados.etapa,
      ultimaMovimentacao: agora,
      atualizadoEm: agora,
      motivoPerda: dados.etapa === "perdido" ? dados.motivoPerda : null,
      perdidoEm: dados.etapa === "perdido" ? agora : null,
    })
    .where(eq(leads.id, dados.leadId));

  await db.insert(leadEventos).values({
    leadId: dados.leadId,
    autorId: usuario.id,
    tipo: "mudanca_etapa",
    descricao:
      `Movido para ${dados.etapa}` +
      (dados.motivoPerda ? ` (motivo: ${dados.motivoPerda})` : ""),
  });

  await registrarAuditoria({
    usuario,
    acao: "mudanca_etapa",
    tabela: "leads",
    registroId: dados.leadId,
    camposTocados: ["etapa", "motivoPerda"],
  });

  revalidatePath("/pipeline");
  revalidatePath("/leads");
  revalidatePath(`/leads/${dados.leadId}`);
}

const eventoSchema = z.object({
  leadId: idSchema,
  descricao: z.string().trim().min(1, "Escreva a nota.").max(2000),
});

export async function adicionarEvento(formData: FormData) {
  const usuario = await exigirSessao();
  const dados = eventoSchema.parse({
    leadId: formData.get("leadId"),
    descricao: texto(formData, "descricao"),
  });

  await exigirLeadNoEscopo(usuario, dados.leadId);

  await db.insert(leadEventos).values({
    leadId: dados.leadId,
    autorId: usuario.id,
    tipo: "nota",
    descricao: dados.descricao,
  });

  await db
    .update(leads)
    .set({ ultimaMovimentacao: new Date() })
    .where(eq(leads.id, dados.leadId));

  revalidatePath(`/leads/${dados.leadId}`);
}

/**
 * Qualificacao. Os campos aqui, combinados, ja permitem inferir condicao de
 * saude (idade das vidas, plano anterior, motivo da troca), entao a base legal
 * do registro sobe para o art. 11 assim que sao preenchidos.
 */
const qualificacaoSchema = z.object({
  leadId: idSchema,
  cidade: z.string().trim().max(120).optional(),
  cep: z.string().trim().max(12).optional(),
  modalidade: modalidadeSchema.optional(),
  vidas: z.coerce.number().int().positive().max(999).optional(),
  cnpj: z.string().trim().max(20).optional(),
  cnpjSituacao: z.string().trim().max(60).optional(),
  planoAnteriorOperadora: z.string().trim().max(120).optional(),
  estrategiaCarencia: z
    .enum(["reducao", "portabilidade", "carencia_integral"])
    .optional(),
});

export async function salvarQualificacao(formData: FormData) {
  const usuario = await exigirSessao();

  const dados = qualificacaoSchema.parse({
    leadId: formData.get("leadId"),
    cidade: texto(formData, "cidade"),
    cep: texto(formData, "cep"),
    modalidade: texto(formData, "modalidade"),
    vidas: texto(formData, "vidas"),
    cnpj: texto(formData, "cnpj"),
    cnpjSituacao: texto(formData, "cnpjSituacao"),
    planoAnteriorOperadora: texto(formData, "planoAnteriorOperadora"),
    estrategiaCarencia: texto(formData, "estrategiaCarencia"),
  });

  await exigirLeadNoEscopo(usuario, dados.leadId);

  const revelaSaude = Boolean(
    dados.planoAnteriorOperadora || dados.estrategiaCarencia,
  );

  await db
    .update(leads)
    .set({
      cidade: dados.cidade ?? null,
      cep: dados.cep ?? null,
      modalidade: dados.modalidade,
      vidas: dados.vidas,
      cnpj: dados.cnpj ?? null,
      cnpjSituacao: dados.cnpjSituacao ?? null,
      planoAnteriorOperadora: dados.planoAnteriorOperadora ?? null,
      estrategiaCarencia: dados.estrategiaCarencia,
      // O rol do art. 11 e taxativo e nao reproduz "execucao de contrato":
      // a partir daqui o registro se sustenta em exercicio regular de direitos
      // em contrato, nao mais em procedimentos preliminares.
      baseLegal: revelaSaude ? "art11_II_d" : "art7_V",
      ultimaMovimentacao: new Date(),
      atualizadoEm: new Date(),
    })
    .where(eq(leads.id, dados.leadId));

  await registrarAuditoria({
    usuario,
    acao: "alteracao",
    tabela: "leads",
    registroId: dados.leadId,
    camposTocados: Object.keys(dados).filter((k) => k !== "leadId"),
  });

  revalidatePath(`/leads/${dados.leadId}`);
  revalidatePath("/pipeline");
}
