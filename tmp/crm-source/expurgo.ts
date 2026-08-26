import "server-only";

import { and, asc, eq, isNull, lte } from "drizzle-orm";

import { db } from "@/db";
import { leads } from "@/db/schema";
import { deveAnonimizarLead } from "@/lib/crm-rules";

/**
 * Simulacao deliberadamente sem escrita. A exclusao definitiva exige uma
 * autorizacao operacional separada, pois remove dados de forma irreversivel.
 */
export async function simularExpurgo({
  corretoraId,
  limite = 100,
}: {
  corretoraId?: number;
  limite?: number;
} = {}) {
  const agora = new Date();
  const condicoes = [lte(leads.expiraEm, agora), isNull(leads.anonimizadoEm)];
  if (corretoraId != null) condicoes.push(eq(leads.corretoraId, corretoraId));

  const candidatos = await db
    .select({
      id: leads.id,
      corretoraId: leads.corretoraId,
      etapa: leads.etapa,
      expiraEm: leads.expiraEm,
      anonimizadoEm: leads.anonimizadoEm,
    })
    .from(leads)
    .where(and(...condicoes))
    .orderBy(asc(leads.expiraEm))
    .limit(Math.min(Math.max(limite, 1), 500));

  const elegiveis = candidatos.filter((lead) => deveAnonimizarLead(lead, agora));
  return {
    modo: "simulacao" as const,
    examinados: candidatos.length,
    elegiveis: elegiveis.map((lead) => lead.id),
    alteracoes: 0,
  };
}
