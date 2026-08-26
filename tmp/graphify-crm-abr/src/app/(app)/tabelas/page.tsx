import { listarOperadoras } from "@/app/actions/operadoras";
import { criarTabela, listarTabelas } from "@/app/actions/tabelas";
import { lerSessao } from "@/lib/dal";
import { MODALIDADES, MODALIDADE_LABEL } from "@/lib/funil";

export const dynamic = "force-dynamic";

const campo =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]";

function data(v: Date | string | null) {
  return v ? new Date(v).toLocaleDateString("pt-BR") : "--";
}

export default async function TabelasPage() {
  const usuario = await lerSessao();
  const [linhas, operadoras] = await Promise.all([
    listarTabelas(),
    listarOperadoras(),
  ]);
  const ehGestor = usuario?.papel === "gestor";
  const hoje = Date.now();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
          Tabelas de preço
        </h1>
        <p className="text-sm text-muted-foreground">
          Cotar com tabela vencida vira retrabalho e quebra de confiança, então
          a validade aparece na lista, não em observação.
        </p>
      </div>

      {ehGestor && (
        <form
          action={criarTabela}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2"
        >
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Nome</span>
            <input name="nome" required className={campo} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Operadora
            </span>
            <select name="operadoraId" required className={campo}>
              <option value="">Selecione</option>
              {operadoras.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Modalidade
            </span>
            <select name="modalidade" className={campo}>
              <option value="">Não definida</option>
              {MODALIDADES.map((m) => (
                <option key={m} value={m}>
                  {MODALIDADE_LABEL[m]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Válida até
            </span>
            <input name="validaAte" type="date" className={campo} />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">
              Link do PDF
            </span>
            <input name="pdfUrl" type="url" className={campo} />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-xl bg-[#032B6B] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#04357f]"
            >
              Adicionar tabela
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/60 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-bold">Tabela</th>
              <th className="px-4 py-3 font-bold">Operadora</th>
              <th className="px-4 py-3 font-bold">Modalidade</th>
              <th className="px-4 py-3 font-bold">Válida até</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {linhas.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-12 text-center text-slate-400"
                >
                  Nenhuma tabela cadastrada.
                </td>
              </tr>
            )}
            {linhas.map(({ tabela, operadora }) => {
              const vencida =
                tabela.validaAte != null &&
                new Date(tabela.validaAte).getTime() < hoje;
              return (
                <tr
                  key={tabela.id}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className="px-4 py-3 font-semibold text-[#032B6B]">
                    {tabela.nome}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {operadora?.nome || "--"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {tabela.modalidade
                      ? MODALIDADE_LABEL[tabela.modalidade]
                      : "--"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        vencida
                          ? "rounded-lg border border-red-100 bg-red-50 px-2 py-1 text-xs font-bold text-red-700"
                          : "text-slate-600"
                      }
                    >
                      {data(tabela.validaAte)}
                      {vencida ? " · vencida" : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {tabela.pdfUrl && (
                      <a
                        href={tabela.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-sky-600 hover:text-sky-700"
                      >
                        Abrir PDF
                      </a>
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
