import Link from "next/link";
import { and, inArray, isNotNull, lt, notInArray, sql } from "drizzle-orm";
import AtualizacaoAutomatica from "@/components/AtualizacaoAutomatica";

import { db } from "@/db";
import { leads } from "@/db/schema";
import { escopoDeLeads, exigirSessao } from "@/lib/dal";
import {
  COLUNAS,
  ETAPAS_FUNIL,
  ETAPAS_IMPLANTACAO,
  ORIGENS,
  ORIGEM_LABEL,
  type Etapa,
} from "@/lib/funil";

export const dynamic = "force-dynamic";

/**
 * Os mesmos numeros que a corretora ja lia na primeira aba da planilha, mais
 * um que a planilha nao dava: follow-up vencido. Na planilha a data de retorno
 * fica escrita numa coluna e ninguem e avisado quando passa, entao ela vence
 * em silencio. Esse e o unico indicador daqui que gera acao hoje.
 */

const GANHOS: Etapa[] = ["fechado_ganho", ...ETAPAS_IMPLANTACAO];

function dinheiro(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function Indicador({
  rotulo,
  valor,
  cor,
  detalhe,
}: {
  rotulo: string;
  valor: string;
  cor: string;
  detalhe?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">

      <p
        className="text-[11px] font-bold uppercase tracking-wide"
        style={{ color: cor }}
      >
        {rotulo}
      </p>
      <p className="mt-2 text-3xl font-black tracking-tight text-slate-800">
        {valor}
      </p>
      {detalhe && <p className="mt-1 text-xs text-slate-500">{detalhe}</p>}
    </div>
  );
}

export default async function PainelPage() {
  const usuario = await exigirSessao();
  const escopo = escopoDeLeads(usuario);

  const [porEtapa, porOrigem, [totais], [vencidos]] = await Promise.all([
    db
      .select({ etapa: leads.etapa, total: sql<number>`count(*)::int` })
      .from(leads)
      .where(escopo)
      .groupBy(leads.etapa),
    db
      .select({ origem: leads.origem, total: sql<number>`count(*)::int` })
      .from(leads)
      .where(escopo)
      .groupBy(leads.origem),
    db
      .select({
        total: sql<number>`count(*)::int`,
        ganhos: sql<number>`count(*) filter (where ${inArray(leads.etapa, GANHOS)})::int`,
        valorGanho: sql<number>`coalesce(sum(${leads.mensalidade}) filter (where ${inArray(leads.etapa, GANHOS)}), 0)::float`,
        valorEmAberto: sql<number>`coalesce(sum(${leads.mensalidade}) filter (where ${leads.etapa} = 'cotacao_enviada'), 0)::float`,
      })
      .from(leads)
      .where(escopo),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(leads)
      .where(
        and(
          escopo,
          isNotNull(leads.proximoFollowUp),
          lt(leads.proximoFollowUp, new Date()),
          notInArray(leads.etapa, [...GANHOS, "perdido" as Etapa]),
        ),
      ),
  ]);

  const total = totais?.total ?? 0;
  const ganhos = totais?.ganhos ?? 0;
  const conversao = total > 0 ? (ganhos / total) * 100 : 0;
  const contagem = new Map(porEtapa.map((l) => [l.etapa, l.total]));
  const contagemOrigem = new Map(
    porOrigem.map((l) => [l.origem ?? "Outro", l.total]),
  );
  const maiorEtapa = Math.max(1, ...porEtapa.map((l) => l.total));
  const maiorOrigem = Math.max(1, ...porOrigem.map((l) => l.total));

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <AtualizacaoAutomatica segundos={60} />
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          {usuario.papel === "gestor"
            ? "Carteira inteira da corretora."
            : "Apenas os leads em que você é o responsável."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador rotulo="Total de Leads" valor={String(total)} cor="#2563eb" />
        <Indicador
          rotulo="Fechados (Ganho)"
          valor={String(ganhos)}
          cor="#16a34a"
          detalhe="Inclui os que já estão em implantação."
        />
        <Indicador
          rotulo="Taxa de Conversão"
          valor={conversao.toFixed(1).replace(".", ",") + "%"}
          cor="#7c3aed"
        />
        <Indicador
          rotulo="Valor Fechado"
          valor={dinheiro(totais?.valorGanho ?? 0)}
          cor="#d97706"
          detalhe="Soma das mensalidades fechadas."
        />
      </div>

      {vencidos?.total > 0 && (
        <Link
          href="/leads"
          className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-5 transition hover:border-red-300"
        >
          <div>
            <p className="text-sm font-bold text-red-700">
              {vencidos.total} follow-up
              {vencidos.total > 1 ? "s vencidos" : " vencido"}
            </p>
            <p className="text-xs text-red-600">
              A data de retorno combinada já passou e o lead continua no funil.
              É aqui que proposta enviada vira lead perdido.
            </p>
          </div>
          <span className="text-sm font-semibold text-red-700">Ver leads →</span>
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-sm font-bold text-[#032B6B]">
            Leads por Etapa
          </h2>
          <div className="space-y-2.5">
            {[...ETAPAS_FUNIL, ...ETAPAS_IMPLANTACAO].map((etapa) => {
              const qtd = contagem.get(etapa) ?? 0;
              return (
                <div key={etapa} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 text-xs text-slate-600">
                    {COLUNAS[etapa].titulo}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#279AF1]"
                      style={{ width: (qtd / maiorEtapa) * 100 + "%" }}
                    />
                  </div>
                  <span className="w-8 text-right text-xs font-bold text-slate-700">
                    {qtd}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-sm font-bold text-[#032B6B]">
            Leads por Origem
          </h2>
          <div className="space-y-2.5">
            {ORIGENS.map((origem) => {
              const qtd = contagemOrigem.get(origem) ?? 0;
              return (
                <div key={origem} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 text-xs text-slate-600">
                    {ORIGEM_LABEL[origem]}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: (qtd / maiorOrigem) * 100 + "%" }}
                    />
                  </div>
                  <span className="w-8 text-right text-xs font-bold text-slate-700">
                    {qtd}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Valor em aberto nas propostas enviadas:{" "}
        <strong>{dinheiro(totais?.valorEmAberto ?? 0)}</strong>. É o que está na
        mesa aguardando resposta do cliente.
      </p>
    </div>
  );
}
