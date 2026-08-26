import Link from "next/link";
import { CalendarClock } from "lucide-react";

import { listarRenovacoes } from "@/app/actions/post-sales";
import { MODALIDADE_LABEL } from "@/lib/funil";

export const dynamic = "force-dynamic";

function data(v: Date | string | null) {
  return v ? new Date(v).toLocaleDateString("pt-BR") : "--";
}

function diasAte(v: Date | string | null) {
  if (!v) return null;
  const alvo = new Date(v).getTime();
  if (Number.isNaN(alvo)) return null;
  return Math.ceil((alvo - Date.now()) / (1000 * 60 * 60 * 24));
}

export default async function RenovacoesPage() {
  const lista = await listarRenovacoes();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
          Renovações
        </h1>
        <p className="text-sm text-muted-foreground">
          Contratos com aniversário no próximo mês. É no reajuste anual que a
          carteira se perde para outro corretor, então o alerta vale mais que o
          relatório.
        </p>
      </div>

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
          <CalendarClock className="mx-auto mb-3 text-slate-300" size={28} />
          <p className="text-sm text-slate-400">
            Nenhum contrato com aniversário nos próximos 30 dias.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {lista.map((lead) => {
            const dias = diasAte(lead.dataAniversario);
            const urgente = dias != null && dias <= 15;

            return (
              <li
                key={lead.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <Link
                    href={`/leads/${lead.id}`}
                    className="font-bold text-[#032B6B] hover:text-sky-600"
                  >
                    {lead.nome}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {lead.modalidade
                      ? MODALIDADE_LABEL[lead.modalidade]
                      : "modalidade não definida"}
                    {lead.vidas != null
                      ? ` · ${lead.vidas} ${lead.vidas === 1 ? "vida" : "vidas"}`
                      : ""}
                    {lead.cidade ? ` · ${lead.cidade}` : ""}
                  </p>
                </div>

                <div className="text-right">
                  <p
                    className={
                      urgente
                        ? "text-sm font-bold text-amber-700"
                        : "text-sm font-bold text-slate-600"
                    }
                  >
                    {data(lead.dataAniversario)}
                  </p>
                  {dias != null && (
                    <p className="text-xs text-slate-400">
                      {dias <= 0
                        ? "vence hoje ou já venceu"
                        : `em ${dias} ${dias === 1 ? "dia" : "dias"}`}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
