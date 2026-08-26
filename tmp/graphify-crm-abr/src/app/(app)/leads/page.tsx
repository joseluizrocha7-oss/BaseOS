import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import AtualizacaoAutomatica from "@/components/AtualizacaoAutomatica";

import { criarLead, listarLeads } from "@/app/actions/leads";
import { exigirSessao } from "@/lib/dal";
import { formatarTelefone } from "@/lib/telefone";
import {
  COLUNAS,
  MODALIDADES,
  MODALIDADE_LABEL,
  MOTIVO_LABEL,
  diasParados,
} from "@/lib/funil";

export const dynamic = "force-dynamic";

function data(valor: Date | string | null) {
  if (!valor) return "--";
  return new Date(valor).toLocaleDateString("pt-BR");
}

export default async function LeadsPage() {
  const usuario = await exigirSessao();
  const linhas = await listarLeads();

  return (
    <div className="space-y-6 p-6">
      <AtualizacaoAutomatica segundos={45} />

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
            Leads
          </h1>
          <p className="text-sm text-muted-foreground">
            {usuario.papel === "gestor"
              ? "Todos os leads da corretora."
              : "Os leads em que você é o responsável."}
          </p>
        </div>
      </div>

      <details className="rounded-2xl border border-slate-200 bg-white p-5">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-bold text-[#032B6B]">
          <Plus size={16} />
          Cadastrar lead manualmente
        </summary>

        <form action={criarLead} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">Nome</span>
            <input
              name="nome"
              required
              minLength={2}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              WhatsApp
            </span>
            <input
              name="telefone"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">E-mail</span>
            <input
              name="email"
              type="email"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Cidade</span>
            <input
              name="cidade"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Modalidade
            </span>
            <select
              name="modalidade"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]"
            >
              <option value="">Ainda não sei</option>
              {MODALIDADES.map((m) => (
                <option key={m} value={m}>
                  {MODALIDADE_LABEL[m]}
                </option>
              ))}
            </select>
          </label>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-xl bg-[#032B6B] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#04357f]"
            >
              Salvar lead
            </button>
            <p className="mt-2 text-xs text-slate-400">
              Lead que chega pela landing page entra sozinho, com a origem da
              campanha e o consentimento gravados. Este formulário é para
              indicação e contato direto.
            </p>
          </div>
        </form>
      </details>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/60 text-left">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-bold">Lead</th>
                <th className="px-4 py-3 font-bold">Etapa</th>
                <th className="px-4 py-3 font-bold">Modalidade</th>
                <th className="px-4 py-3 font-bold">Origem</th>
                <th className="px-4 py-3 font-bold">Parado</th>
                <th className="px-4 py-3 font-bold">Entrada</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {linhas.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-slate-400"
                  >
                    Nenhum lead ainda. Assim que a campanha entrar no ar, eles
                    aparecem aqui sozinhos.
                  </td>
                </tr>
              )}

              {linhas.map(({ lead, operadora }) => {
                const dias = diasParados(lead.ultimaMovimentacao);
                return (
                  <tr
                    key={lead.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#032B6B]">
                        {lead.nome}
                      </div>
                      <div className="text-xs text-slate-400">
                        {formatarTelefone(lead.telefone) || "sem telefone"}
                        {lead.cidade ? ` · ${lead.cidade}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-600">
                        {COLUNAS[lead.etapa]?.titulo ?? lead.etapa}
                      </span>
                      {lead.motivoPerda && (
                        <div className="mt-1 text-[11px] text-slate-400">
                          {MOTIVO_LABEL[lead.motivoPerda]}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {lead.modalidade
                        ? MODALIDADE_LABEL[lead.modalidade]
                        : "--"}
                      {operadora?.nome ? (
                        <div className="text-xs text-slate-400">
                          {operadora.nome}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-slate-600">
                        {lead.utmCampaign || lead.canal || "--"}
                      </div>
                      {lead.utmTerm && (
                        <div className="text-[11px] text-slate-400">
                          {lead.utmTerm}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {dias} {dias === 1 ? "dia" : "dias"}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {data(lead.criadoEm)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/leads/${lead.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700"
                      >
                        Abrir
                        <ArrowUpRight size={13} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
