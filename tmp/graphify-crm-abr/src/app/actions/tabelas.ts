"use server";

import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { operadoras, tabelasPreco } from "@/db/schema";
import { exigirGestor, exigirSessao, registrarAuditoria } from "@/lib/dal";

export async function listarTabelas() {
  const usuario = await exigirSessao();

  return db
    .select({ tabela: tabelasPreco, operadora: operadoras })
    .from(tabelasPreco)
    .leftJoin(operadoras, eq(tabelasPreco.operadoraId, operadoras.id))
    .where(eq(tabelasPreco.corretoraId, usuario.corretoraId))
    .orderBy(desc(tabelasPreco.criadoEm));
}

const novaTabelaSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da tabela."),
  operadoraId: z.coerce.number().int().positive(),
  modalidade: z
    .enum(["PME", "Adesao", "Individual", "Odontologico", "Senior"])
    .optional(),
  pdfUrl: z.string().trim().max(500).optional(),
  // Cotar com tabela vencida vira retrabalho e quebra de confianca com o
  // cliente, entao a validade e campo de primeira classe, nao observacao.
  validaAte: z.coerce.date().optional(),
  observacoes: z.string().trim().max(2000).optional(),
});

function texto(fd: FormData, campo: string): string | undefined {
  const v = fd.get(campo);
  if (typeof v !== "string") return undefined;
  const limpo = v.trim();
  return limpo === "" ? undefined : limpo;
}

export async function criarTabela(formData: FormData) {
  const usuario = await exigirGestor();

  const dados = novaTabelaSchema.parse({
    nome: texto(formData, "nome"),
    operadoraId: texto(formData, "operadoraId"),
    modalidade: texto(formData, "modalidade"),
    pdfUrl: texto(formData, "pdfUrl"),
    validaAte: texto(formData, "validaAte"),
    observacoes: texto(formData, "observacoes"),
  });

  // A operadora precisa ser da mesma corretora: sem isso, um id chutado
  // ligaria a tabela ao catalogo de outra.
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

  if (!operadora) throw new Error("Operadora nao encontrada.");

  const [nova] = await db
    .insert(tabelasPreco)
    .values({
      corretoraId: usuario.corretoraId,
      operadoraId: dados.operadoraId,
      nome: dados.nome,
      modalidade: dados.modalidade,
      pdfUrl: dados.pdfUrl ?? null,
      validaAte: dados.validaAte,
      observacoes: dados.observacoes ?? null,
      ativo: true,
    })
    .returning({ id: tabelasPreco.id });

  await registrarAuditoria({
    usuario,
    acao: "criacao",
    tabela: "tabelas_preco",
    registroId: nova.id,
  });

  revalidatePath("/tabelas");
}
