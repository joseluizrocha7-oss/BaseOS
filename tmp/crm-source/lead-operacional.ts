"use server";

import { z } from "zod";
import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { user } from "@/db/auth-schema";
import { beneficiarios, documentos, leads, operadoras } from "@/db/schema";
import {
  exigirGestor,
  exigirLeadNoEscopo,
  exigirSessao,
  registrarAuditoria,
} from "@/lib/dal";

const idSchema = z.coerce.number().int().positive();
const textoCurto = z.string().trim().max(200).optional();

function texto(fd: FormData, campo: string): string | undefined {
  const valor = fd.get(campo);
  if (typeof valor !== "string") return undefined;
  const limpo = valor.trim();
  return limpo || undefined;
}

function numeroOpcional(fd: FormData, campo: string): number | undefined {
  const valor = texto(fd, campo);
  return valor == null ? undefined : Number(valor);
}

function dataOpcional(fd: FormData, campo: string): Date | undefined {
  const valor = texto(fd, campo);
  return valor == null ? undefined : new Date(`${valor}T12:00:00`);
}

function atualizarLead(leadId: number) {
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  revalidatePath("/painel");
}

export async function carregarOperacaoLead(idBruto: number) {
  const usuario = await exigirSessao();
  const leadId = idSchema.parse(idBruto);
  await exigirLeadNoEscopo(usuario, leadId);

  const [checklist, catalogo, equipe] = await Promise.all([
    db
      .select()
      .from(documentos)
      .where(eq(documentos.leadId, leadId))
      .orderBy(asc(documentos.tipo)),
    db
      .select({ id: operadoras.id, nome: operadoras.nome })
      .from(operadoras)
      .where(
        and(
          eq(operadoras.corretoraId, usuario.corretoraId),
          eq(operadoras.ativo, true),
        ),
      )
      .orderBy(asc(operadoras.nome)),
    usuario.papel === "gestor"
      ? db
          .select({ id: user.id, nome: user.name })
          .from(user)
          .where(
            and(
              eq(user.corretoraId, usuario.corretoraId),
              eq(user.ativo, true),
            ),
          )
          .orderBy(asc(user.name))
      : Promise.resolve([]),
  ]);

  return { documentos: checklist, operadoras: catalogo, equipe, usuario };
}

const contatoSchema = z.object({
  leadId: idSchema,
  nome: z.string().trim().min(2).max(200),
  telefone: textoCurto,
  email: z.string().trim().email().max(200).optional(),
  proximoFollowUp: z.date().optional(),
  observacoes: z.string().trim().max(4000).optional(),
  registrarContato: z.boolean(),
});

export async function salvarContatoAgenda(formData: FormData) {
  const usuario = await exigirSessao();
  const dados = contatoSchema.parse({
    leadId: formData.get("leadId"),
    nome: texto(formData, "nome"),
    telefone: texto(formData, "telefone"),
    email: texto(formData, "email"),
    proximoFollowUp: dataOpcional(formData, "proximoFollowUp"),
    observacoes: texto(formData, "observacoes"),
    registrarContato: formData.get("registrarContato") === "on",
  });
  await exigirLeadNoEscopo(usuario, dados.leadId);

  const agora = new Date();
  await db
    .update(leads)
    .set({
      nome: dados.nome,
      telefone: dados.telefone ?? null,
      email: dados.email ?? null,
      proximoFollowUp: dados.proximoFollowUp ?? null,
      observacoes: dados.observacoes ?? null,
      ultimoContato: dados.registrarContato ? agora : undefined,
      atualizadoEm: agora,
    })
    .where(eq(leads.id, dados.leadId));

  await registrarAuditoria({
    usuario,
    acao: "alteracao_contato_agenda",
    tabela: "leads",
    registroId: dados.leadId,
    camposTocados: [
      "nome",
      "telefone",
      "email",
      "proximoFollowUp",
      "observacoes",
      ...(dados.registrarContato ? ["ultimoContato"] : []),
    ],
  });
  atualizarLead(dados.leadId);
}

const responsavelSchema = z.object({
  leadId: idSchema,
  responsavelId: z.string().trim().min(1),
});

export async function atribuirResponsavel(formData: FormData) {
  const usuario = await exigirGestor();
  const dados = responsavelSchema.parse({
    leadId: formData.get("leadId"),
    responsavelId: texto(formData, "responsavelId"),
  });
  await exigirLeadNoEscopo(usuario, dados.leadId);

  const [responsavel] = await db
    .select({ id: user.id })
    .from(user)
    .where(
      and(
        eq(user.id, dados.responsavelId),
        eq(user.corretoraId, usuario.corretoraId),
        eq(user.ativo, true),
      ),
    )
    .limit(1);
  if (!responsavel) throw new Error("Responsavel invalido ou inativo.");

  await db
    .update(leads)
    .set({ corretorId: responsavel.id, atualizadoEm: new Date() })
    .where(
      and(eq(leads.id, dados.leadId), eq(leads.corretoraId, usuario.corretoraId)),
    );
  await registrarAuditoria({
    usuario,
    acao: "atribuicao_responsavel",
    tabela: "leads",
    registroId: dados.leadId,
    camposTocados: ["corretorId"],
  });
  atualizarLead(dados.leadId);
}

const beneficiarioSchema = z.object({
  leadId: idSchema,
  nome: z.string().trim().min(2).max(200),
  dataNascimento: z.date(),
  parentesco: textoCurto,
  vinculo: textoCurto,
});

export async function salvarBeneficiario(formData: FormData) {
  const usuario = await exigirSessao();
  const dados = beneficiarioSchema.parse({
    leadId: formData.get("leadId"),
    nome: texto(formData, "nome"),
    dataNascimento: dataOpcional(formData, "dataNascimento"),
    parentesco: texto(formData, "parentesco"),
    vinculo: texto(formData, "vinculo"),
  });
  await exigirLeadNoEscopo(usuario, dados.leadId);

  const [novo] = await db
    .insert(beneficiarios)
    .values({
      leadId: dados.leadId,
      nome: dados.nome,
      dataNascimento: dados.dataNascimento,
      parentesco: dados.parentesco ?? null,
      vinculo: dados.vinculo ?? null,
    })
    .returning({ id: beneficiarios.id });
  await db
    .update(leads)
    .set({ baseLegal: "art11_II_d", atualizadoEm: new Date() })
    .where(eq(leads.id, dados.leadId));
  await registrarAuditoria({
    usuario,
    acao: "criacao",
    tabela: "beneficiarios",
    registroId: novo.id,
  });
  atualizarLead(dados.leadId);
}

export async function excluirBeneficiario(formData: FormData) {
  const usuario = await exigirSessao();
  const leadId = idSchema.parse(formData.get("leadId"));
  const beneficiarioId = idSchema.parse(formData.get("beneficiarioId"));
  await exigirLeadNoEscopo(usuario, leadId);

  await db
    .delete(beneficiarios)
    .where(
      and(
        eq(beneficiarios.id, beneficiarioId),
        eq(beneficiarios.leadId, leadId),
      ),
    );
  await registrarAuditoria({
    usuario,
    acao: "exclusao",
    tabela: "beneficiarios",
    registroId: beneficiarioId,
  });
  atualizarLead(leadId);
}

const cotacaoSchema = z.object({
  leadId: idSchema,
  operadoraId: idSchema.optional(),
  planoCotado: textoCurto,
  acomodacao: textoCurto,
  coparticipacao: z.boolean(),
  mensalidade: z.number().positive().max(1_000_000).optional(),
  cotacaoEnviadaEm: z.date().optional(),
  vigenciaPrevista: z.date().optional(),
});

export async function salvarCotacao(formData: FormData) {
  const usuario = await exigirSessao();
  const dados = cotacaoSchema.parse({
    leadId: formData.get("leadId"),
    operadoraId: numeroOpcional(formData, "operadoraId"),
    planoCotado: texto(formData, "planoCotado"),
    acomodacao: texto(formData, "acomodacao"),
    coparticipacao: formData.get("coparticipacao") === "on",
    mensalidade: numeroOpcional(formData, "mensalidade"),
    cotacaoEnviadaEm: dataOpcional(formData, "cotacaoEnviadaEm"),
    vigenciaPrevista: dataOpcional(formData, "vigenciaPrevista"),
  });
  await exigirLeadNoEscopo(usuario, dados.leadId);

  if (dados.operadoraId) {
    const [operadora] = await db
      .select({ id: operadoras.id })
      .from(operadoras)
      .where(
        and(
          eq(operadoras.id, dados.operadoraId),
          eq(operadoras.corretoraId, usuario.corretoraId),
        ),
      )
      .limit(1);
    if (!operadora) throw new Error("Operadora fora do escopo da corretora.");
  }

  await db
    .update(leads)
    .set({
      operadoraId: dados.operadoraId ?? null,
      planoCotado: dados.planoCotado ?? null,
      acomodacao: dados.acomodacao ?? null,
      coparticipacao: dados.coparticipacao,
      mensalidade: dados.mensalidade?.toFixed(2) ?? null,
      cotacaoEnviadaEm: dados.cotacaoEnviadaEm ?? null,
      vigenciaPrevista: dados.vigenciaPrevista ?? null,
      atualizadoEm: new Date(),
    })
    .where(eq(leads.id, dados.leadId));
  await registrarAuditoria({
    usuario,
    acao: "alteracao_cotacao",
    tabela: "leads",
    registroId: dados.leadId,
    camposTocados: [
      "operadoraId",
      "planoCotado",
      "acomodacao",
      "coparticipacao",
      "mensalidade",
      "cotacaoEnviadaEm",
      "vigenciaPrevista",
    ],
  });
  atualizarLead(dados.leadId);
}

const documentoSchema = z.object({
  leadId: idSchema,
  tipo: z.string().trim().min(2).max(200),
  status: z.enum(["pendente", "recebido", "aprovado", "recusado"]),
  validoAte: z.date().optional(),
  observacao: z.string().trim().max(500).optional(),
});

export async function salvarDocumento(formData: FormData) {
  const usuario = await exigirSessao();
  const dados = documentoSchema.parse({
    leadId: formData.get("leadId"),
    tipo: texto(formData, "tipo"),
    status: texto(formData, "status") ?? "pendente",
    validoAte: dataOpcional(formData, "validoAte"),
    observacao: texto(formData, "observacao"),
  });
  await exigirLeadNoEscopo(usuario, dados.leadId);

  const [novo] = await db
    .insert(documentos)
    .values({
      leadId: dados.leadId,
      tipo: dados.tipo,
      status: dados.status,
      validoAte: dados.validoAte ?? null,
      recebidoEm: dados.status === "pendente" ? null : new Date(),
      observacao: dados.observacao ?? null,
    })
    .returning({ id: documentos.id });
  await registrarAuditoria({
    usuario,
    acao: "criacao",
    tabela: "documentos",
    registroId: novo.id,
  });
  atualizarLead(dados.leadId);
}

export async function atualizarDocumento(formData: FormData) {
  const usuario = await exigirSessao();
  const leadId = idSchema.parse(formData.get("leadId"));
  const documentoId = idSchema.parse(formData.get("documentoId"));
  const status = z
    .enum(["pendente", "recebido", "aprovado", "recusado"])
    .parse(formData.get("status"));
  await exigirLeadNoEscopo(usuario, leadId);

  await db
    .update(documentos)
    .set({
      status,
      recebidoEm: status === "pendente" ? null : new Date(),
    })
    .where(
      and(eq(documentos.id, documentoId), eq(documentos.leadId, leadId)),
    );
  await registrarAuditoria({
    usuario,
    acao: "alteracao_status",
    tabela: "documentos",
    registroId: documentoId,
    camposTocados: ["status", "recebidoEm"],
  });
  atualizarLead(leadId);
}

export async function excluirDocumento(formData: FormData) {
  const usuario = await exigirSessao();
  const leadId = idSchema.parse(formData.get("leadId"));
  const documentoId = idSchema.parse(formData.get("documentoId"));
  await exigirLeadNoEscopo(usuario, leadId);
  await db
    .delete(documentos)
    .where(
      and(eq(documentos.id, documentoId), eq(documentos.leadId, leadId)),
    );
  await registrarAuditoria({
    usuario,
    acao: "exclusao",
    tabela: "documentos",
    registroId: documentoId,
  });
  atualizarLead(leadId);
}

const implantacaoSchema = z.object({
  leadId: idSchema,
  numeroProposta: textoCurto,
  protocoloOperadora: textoCurto,
  transmitidaEm: z.date().optional(),
  dpsAssinadaEm: z.date().optional(),
  pendenciaTexto: z.string().trim().max(1000).optional(),
  pendenciaPrazo: z.date().optional(),
  vigenciaInicio: z.date().optional(),
  primeiraMensalidadePagaEm: z.date().optional(),
  dataAniversario: z.date().optional(),
  diaVencimento: z.number().int().min(1).max(31).optional(),
});

export async function salvarImplantacao(formData: FormData) {
  const usuario = await exigirSessao();
  const dados = implantacaoSchema.parse({
    leadId: formData.get("leadId"),
    numeroProposta: texto(formData, "numeroProposta"),
    protocoloOperadora: texto(formData, "protocoloOperadora"),
    transmitidaEm: dataOpcional(formData, "transmitidaEm"),
    dpsAssinadaEm: dataOpcional(formData, "dpsAssinadaEm"),
    pendenciaTexto: texto(formData, "pendenciaTexto"),
    pendenciaPrazo: dataOpcional(formData, "pendenciaPrazo"),
    vigenciaInicio: dataOpcional(formData, "vigenciaInicio"),
    primeiraMensalidadePagaEm: dataOpcional(
      formData,
      "primeiraMensalidadePagaEm",
    ),
    dataAniversario: dataOpcional(formData, "dataAniversario"),
    diaVencimento: numeroOpcional(formData, "diaVencimento"),
  });
  await exigirLeadNoEscopo(usuario, dados.leadId);

  await db
    .update(leads)
    .set({
      numeroProposta: dados.numeroProposta ?? null,
      protocoloOperadora: dados.protocoloOperadora ?? null,
      transmitidaEm: dados.transmitidaEm ?? null,
      dpsAssinadaEm: dados.dpsAssinadaEm ?? null,
      pendenciaTexto: dados.pendenciaTexto ?? null,
      pendenciaPrazo: dados.pendenciaPrazo ?? null,
      vigenciaInicio: dados.vigenciaInicio ?? null,
      primeiraMensalidadePagaEm: dados.primeiraMensalidadePagaEm ?? null,
      dataAniversario: dados.dataAniversario ?? null,
      diaVencimento: dados.diaVencimento ?? null,
      atualizadoEm: new Date(),
    })
    .where(eq(leads.id, dados.leadId));
  await registrarAuditoria({
    usuario,
    acao: "alteracao_implantacao",
    tabela: "leads",
    registroId: dados.leadId,
    camposTocados: Object.keys(dados).filter((campo) => campo !== "leadId"),
  });
  atualizarLead(dados.leadId);
}
