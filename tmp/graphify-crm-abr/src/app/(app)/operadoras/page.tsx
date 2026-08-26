import {
  alternarOperadora,
  criarOperadora,
  listarOperadoras,
} from "@/app/actions/operadoras";
import { lerSessao } from "@/lib/dal";

export const dynamic = "force-dynamic";

const campo =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]";

export default async function OperadorasPage() {
  const usuario = await lerSessao();
  const lista = await listarOperadoras();
  const ehGestor = usuario?.papel === "gestor";

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
          Operadoras
        </h1>
        <p className="text-sm text-muted-foreground">
          Faixa PME não é categoria da ANS: cada operadora define a sua. O
          limiar de 30 vidas importa porque é a partir dele que existe isenção
          de carência para quem adere em até 30 dias.
        </p>
      </div>

      {ehGestor && (
        <form
          action={criarOperadora}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-3"
        >
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">Nome</span>
            <input name="nome" required className={campo} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Região</span>
            <input
              name="regiao"
              placeholder="Baixada Santista"
              className={campo}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">PME de</span>
            <input name="pmeVidasMin" type="number" min={1} className={campo} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">até</span>
            <input name="pmeVidasMax" type="number" min={1} className={campo} />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Estorno (meses)
            </span>
            <input
              name="janelaEstornoMeses"
              type="number"
              min={0}
              className={campo}
            />
          </label>
          <label className="space-y-1.5 sm:col-span-3">
            <span className="text-xs font-semibold text-slate-600">
              Regra de comissionamento
            </span>
            <textarea
              name="regraComissao"
              rows={3}
              placeholder="Copie do contrato de corretagem: quando cai o agenciamento e como escalona o estorno. O percentual não é público e varia por acordo."
              className={campo}
            />
          </label>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-[#032B6B] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#04357f]"
            >
              Adicionar operadora
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/60 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-bold">Operadora</th>
              <th className="px-4 py-3 font-bold">Região</th>
              <th className="px-4 py-3 font-bold">Faixa PME</th>
              <th className="px-4 py-3 font-bold">Estorno</th>
              <th className="px-4 py-3 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-12 text-center text-slate-400"
                >
                  Nenhuma operadora cadastrada.
                </td>
              </tr>
            )}
            {lista.map((o) => (
              <tr key={o.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3 font-semibold text-[#032B6B]">
                  {o.nome}
                </td>
                <td className="px-4 py-3 text-slate-600">{o.regiao || "--"}</td>
                <td className="px-4 py-3 text-slate-600">
                  {o.pmeVidasMin != null && o.pmeVidasMax != null
                    ? o.pmeVidasMin + " a " + o.pmeVidasMax + " vidas"
                    : "--"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {o.janelaEstornoMeses != null
                    ? o.janelaEstornoMeses + " meses"
                    : "--"}
                </td>
                <td className="px-4 py-3">
                  {ehGestor ? (
                    <form
                      action={async () => {
                        "use server";
                        await alternarOperadora(o.id, o.ativo);
                      }}
                    >
                      <button
                        type="submit"
                        className={
                          o.ativo
                            ? "rounded-lg border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"
                            : "rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-500"
                        }
                      >
                        {o.ativo ? "Ativa" : "Inativa"}
                      </button>
                    </form>
                  ) : (
                    <span className="text-xs font-bold text-slate-500">
                      {o.ativo ? "Ativa" : "Inativa"}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
