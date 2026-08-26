"use server";

import { z } from "zod";
import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { operadoras } from "@/db/schema";
import { exigirGestor, exigirSessao, registrarAuditoria } from "@/lib/dal";

export async function listarOperadoras() {
  const usuario = await exigirSessao();

  return db
    .select()
    .from(operadoras)
    .where(eq(operadoras.corretoraId, usuario.corretoraId))
    .orderBy(asc(operadoras.nome));
}

const novaOperadoraSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da operadora."),
  regiao: z.string().trim().max(120).optional(),
  pmeVidasMin: z.coerce.number().int().min(1).max(999).optional(),
  pmeVidasMax: z.coerce.number().int().min(1).max(999).optional(),
  // Regra copiada do contrato de corretagem daquela operadora, nao de blog:
  // percentual e escalonamento de estorno nao sao publicos e variam por acordo.
  regraComissao: z.string().trim().max(2000).optional(),
  janelaEstornoMeses: z.coerce.number().int().min(0).max(60).optional(),
});

function texto(fd: FormData, campo: string): string | undefined {
  const v = fd.get(campo);
  if (typeof v !== "string") return undefined;
  const limpo = v.trim();
  return limpo === "" ? undefined : limpo;
}

export async function criarOperadora(formData: FormData) {
  // Catalogo e configuracao da corretora, nao trabalho de carteira.
  const usuario = await exigirGestor();

  const dados = novaOperadoraSchema.parse({
    nome: texto(formData, "nome"),
    regiao: texto(formData, "regiao"),
    pmeVidasMin: texto(formData, "pmeVidasMin"),
    pmeVidasMax: texto(formData, "pmeVidasMax"),
    regraComissao: texto(formData, "regraComissao"),
    janelaEstornoMeses: texto(formData, "janelaEstornoMeses"),
  });

  const [nova] = await db
    .insert(operadoras)
    .values({
      corretoraId: usuario.corretoraId,
      nome: dados.nome,
      regiao: dados.regiao ?? null,
      pmeVidasMin: dados.pmeVidasMin,
      pmeVidasMax: dados.pmeVidasMax,
      regraComissao: dados.regraComissao ?? null,
      janelaEstornoMeses: dados.janelaEstornoMeses,
      ativo: true,
    })
    .returning({ id: operadoras.id });

  await registrarAuditoria({
    usuario,
    acao: "criacao",
    tabela: "operadoras",
    registroId: nova.id,
  });

  revalidatePath("/operadoras");
}

export async function alternarOperadora(id: number, ativaAgora: boolean) {
  const usuario = await exigirGestor();
  const operadoraId = z.coerce.number().int().positive().parse(id);

  const alterada = await db
    .update(operadoras)
    .set({ ativo: !ativaAgora })
    // O filtro por corretora vai no WHERE, nao numa checagem antes: assim nao
    // existe caminho em que um id de outra corretora seja atualizado.
    .where(
      and(
        eq(operadoras.id, operadoraId),
        eq(operadoras.corretoraId, usuario.corretoraId),
      ),
    )
    .returning({ id: operadoras.id });

  if (alterada.length === 0) throw new Error("Operadora nao encontrada.");

  await registrarAuditoria({
    usuario,
    acao: "alteracao",
    tabela: "operadoras",
    registroId: operadoraId,
    camposTocados: ["ativo"],
  });

  revalidatePath("/operadoras");
}
