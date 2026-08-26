import { listarLeads } from "@/app/actions/leads";
import {
  criarComissao,
  darBaixaComissao,
  listarComissoes,
} from "@/app/actions/post-sales";

export const dynamic = "force-dynamic";

const campo =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]";

function moeda(valor: string | null) {
  if (valor == null) return "--";
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function data(v: Date | string | null) {
  return v ? new Date(v).toLocaleDateString("pt-BR") : "--";
}

export default async function FinanceiroPage() {
  const [linhas, leads] = await Promise.all([listarComissoes(), listarLeads()]);

  const hoje = Date.now();
  const previsto = linhas
    .filter((l) => l.comissao.status === "pendente")
    .reduce((soma, l) => soma + Number(l.comissao.valorEsperado ?? 0), 0);
  const recebido = linhas
    .filter((l) => l.comissao.status === "pago")
    .reduce((soma, l) => soma + Number(l.comissao.valorPago ?? 0), 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
          Comissões
        </h1>
        <p className="text-sm text-muted-foreground">
          A comissão fica presa ao lead porque o funil não acaba na assinatura:
          o agenciamento costuma ser liberado pela compensação da primeira
          mensalidade, e o cancelamento cedo gera estorno.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-400">A receber</p>
          <p className="mt-1 text-2xl font-bold text-[#032B6B]">
            {moeda(previsto.toFixed(2))}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-400">Recebido</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {moeda(recebido.toFixed(2))}
          </p>
        </div>
      </div>

      <details className="rounded-2xl border border-slate-200 bg-white p-5">
        <summary className="cursor-pointer text-sm font-bold text-[#032B6B]">
          Lançar parcela de comissão
        </summary>
        <form action={criarComissao} className="mt-5 grid gap-4 sm:grid-cols-4">
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">Lead</span>
            <select name="leadId" required className={campo}>
              <option value="">Selecione</option>
              {leads.map(({ lead }) => (
                <option key={lead.id} value={lead.id}>
                  {lead.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Parcela
            </span>
            <input
              name="parcela"
              type="number"
              min={1}
              required
              className={campo}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Valor esperado
            </span>
            <input
              name="valorEsperado"
              type="number"
              step="0.01"
              min="0.01"
              required
              className={campo}
            />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">
              Data esperada
            </span>
            <input
              name="dataEsperada"
              type="date"
              required
              className={campo}
            />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">
              Descrição
            </span>
            <input name="descricao" className={campo} />
          </label>
          <div className="sm:col-span-4">
            <button
              type="submit"
              className="rounded-xl bg-[#032B6B] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#04357f]"
            >
              Lançar
            </button>
          </div>
        </form>
      </details>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/60 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-bold">Lead</th>
              <th className="px-4 py-3 font-bold">Parcela</th>
              <th className="px-4 py-3 font-bold">Esperado</th>
              <th className="px-4 py-3 font-bold">Vencimento</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {linhas.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center text-slate-400"
                >
                  Nenhuma comissão lançada.
                </td>
              </tr>
            )}
            {linhas.map(({ comissao, lead }) => {
              const atrasada =
                comissao.status === "pendente" &&
                comissao.dataEsperada != null &&
                new Date(comissao.dataEsperada).getTime() < hoje;

              return (
                <tr
                  key={comissao.id}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className="px-4 py-3 font-semibold text-[#032B6B]">
                    {lead.nome}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {comissao.parcela ?? "--"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {moeda(comissao.valorEsperado)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        atrasada
                          ? "rounded-lg border border-red-100 bg-red-50 px-2 py-1 text-xs font-bold text-red-700"
                          : "text-slate-600"
                      }
                    >
                      {data(comissao.dataEsperada)}
                      {atrasada ? " · atrasada" : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-600">
                      {comissao.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {comissao.status === "pendente" && (
                      <form
                        action={async () => {
                          "use server";
                          await darBaixaComissao(
                            comissao.id,
                            Number(comissao.valorEsperado ?? 0),
                          );
                        }}
                      >
                        <button
                          type="submit"
                          className="text-xs font-bold text-emerald-600 hover:text-emerald-700"
                        >
                          Dar baixa
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
