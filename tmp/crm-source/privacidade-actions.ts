"use server";

import { z } from "zod";
import { and, asc, desc, eq, isNull, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { leads, solicitacoesTitular } from "@/db/schema";
import { exigirGestor, registrarAuditoria } from "@/lib/dal";
import { simularExpurgo } from "@/lib/expurgo";

const idSchema = z.coerce.number().int().positive();
const tipoSchema = z.enum(["acesso", "eliminacao", "portabilidade", "correcao", "revogacao"]);
const statusSchema = z.enum(["aberta", "em_andamento", "concluida", "recusada"]);

function texto(fd: FormData, campo: string) {
  const valor = fd.get(campo);
  if (typeof valor !== "string") return undefined;
  return valor.trim() || undefined;
}

export async function listarPrivacidade() {
  const usuario = await exigirGestor();
  const agora = new Date();
  const [solicitacoes, candidatos] = await Promise.all([
    db
      .select()
      .from(solicitacoesTitular)
      .where(eq(solicitacoesTitular.corretoraId, usuario.corretoraId))
      .orderBy(desc(solicitacoesTitular.abertaEm)),
    db
      .select({ id: leads.id, nome: leads.nome, etapa: leads.etapa, expiraEm: leads.expiraEm })
      .from(leads)
      .where(
        and(
          eq(leads.corretoraId, usuario.corretoraId),
          lte(leads.expiraEm, agora),
          isNull(leads.anonimizadoEm),
        ),
      )
      .orderBy(asc(leads.expiraEm))
      .limit(100),
  ]);
  return { solicitacoes, candidatos };
}

export async function criarSolicitacaoTitular(formData: FormData) {
  const usuario = await exigirGestor();
  const dados = z.object({
    leadId: idSchema.optional(),
    titularEmail: z.string().email().max(200).optional(),
    titularTelefone: z.string().trim().max(40).optional(),
    tipo: tipoSchema,
    prazo: z.coerce.date(),
    observacao: z.string().trim().max(2000).optional(),
  }).parse({
    leadId: texto(formData, "leadId"),
    titularEmail: texto(formData, "titularEmail"),
    titularTelefone: texto(formData, "titularTelefone"),
    tipo: texto(formData, "tipo"),
    prazo: texto(formData, "prazo"),
    observacao: texto(formData, "observacao"),
  });

  const [nova] = await db.insert(solicitacoesTitular).values({
    corretoraId: usuario.corretoraId,
    leadId: dados.leadId ?? null,
    titularEmail: dados.titularEmail ?? null,
    titularTelefone: dados.titularTelefone ?? null,
    tipo: dados.tipo,
    prazo: dados.prazo,
    observacao: dados.observacao ?? null,
  }).returning({ id: solicitacoesTitular.id });
  await registrarAuditoria({ usuario, acao: "criacao", tabela: "solicitacoes_titular", registroId: nova.id });
  revalidatePath("/privacidade");
}

export async function atualizarSolicitacaoTitular(formData: FormData) {
  const usuario = await exigirGestor();
  const id = idSchema.parse(formData.get("id"));
  const status = statusSchema.parse(formData.get("status"));
  await db.update(solicitacoesTitular).set({
    status,
    concluidaEm: status === "concluida" || status === "recusada" ? new Date() : null,
  }).where(and(eq(solicitacoesTitular.id, id), eq(solicitacoesTitular.corretoraId, usuario.corretoraId)));
  await registrarAuditoria({ usuario, acao: "alteracao_status", tabela: "solicitacoes_titular", registroId: id, camposTocados: ["status", "concluidaEm"] });
  revalidatePath("/privacidade");
}

export async function simularExpurgoManual() {
  const usuario = await exigirGestor();
  const resultado = await simularExpurgo({
    corretoraId: usuario.corretoraId,
    limite: 100,
  });
  revalidatePath("/privacidade");
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  void resultado;
}
