import { ShieldCheck } from "lucide-react";

import {
  atualizarSolicitacaoTitular,
  criarSolicitacaoTitular,
  simularExpurgoManual,
  listarPrivacidade,
} from "@/app/actions/privacidade";
import { SubmitButton } from "@/components/SubmitButton";

export const dynamic = "force-dynamic";

const campo = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#17181c] focus:ring-2 focus:ring-[#fec810]/40";
const botao = "rounded-xl bg-[#17181c] px-4 py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-60";
const rotulos = { acesso: "Acesso", eliminacao: "Eliminacao", portabilidade: "Portabilidade", correcao: "Correcao", revogacao: "Revogacao" } as const;

function data(valor: Date | string | null) {
  return valor ? new Date(valor).toLocaleDateString("pt-BR") : "--";
}

export default async function PrivacidadePage() {
  const { solicitacoes, candidatos } = await listarPrivacidade();
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header><h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-[#17181c]"><ShieldCheck className="text-[#8a6d00]" /> Privacidade e LGPD</h1><p className="mt-1 text-sm text-slate-600">Controle de pedidos dos titulares e descarte seguro de leads sem finalidade ativa.</p></header>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Candidatos vencidos</p><p className="mt-1 text-3xl font-black text-[#17181c]">{candidatos.length}</p><p className="mt-2 text-xs text-slate-500">Contratos em implantacao ou vigentes sao protegidos automaticamente.</p></div>
        <form action={simularExpurgoManual} className="flex flex-col justify-between rounded-2xl border border-[#fec810]/50 bg-[#fec810]/10 p-5"><p className="text-sm font-semibold text-slate-700">Simulacao segura: identifica quem seria anonimizado, sem alterar ou excluir nenhum dado.</p><SubmitButton pendingText="Simulando..." className={`${botao} mt-4`}>Simular expurgo</SubmitButton></form>
      </div>

      <details className="rounded-2xl border border-slate-200 bg-white p-5" open>
        <summary className="cursor-pointer text-sm font-bold text-[#17181c]">Registrar solicitacao do titular</summary>
        <form action={criarSolicitacaoTitular} className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Tipo</span><select name="tipo" required className={campo}>{Object.entries(rotulos).map(([valor, label]) => <option key={valor} value={valor}>{label}</option>)}</select></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Prazo</span><input name="prazo" type="date" required className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">ID do lead, se conhecido</span><input name="leadId" type="number" min={1} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">E-mail</span><input name="titularEmail" type="email" className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Telefone</span><input name="titularTelefone" className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Observacao</span><input name="observacao" className={campo} /></label>
          <div className="sm:col-span-3"><SubmitButton className={botao}>Registrar solicitacao</SubmitButton></div>
        </form>
      </details>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Titular</th><th>Tipo</th><th>Aberta</th><th>Prazo</th><th>Status</th></tr></thead><tbody>{solicitacoes.map((item) => <tr key={item.id} className="border-b border-slate-100"><td className="px-4 py-3"><p className="font-semibold text-slate-800">{item.titularEmail || item.titularTelefone || `Lead #${item.leadId ?? "nao vinculado"}`}</p><p className="text-xs text-slate-500">{item.observacao}</p></td><td>{rotulos[item.tipo]}</td><td>{data(item.abertaEm)}</td><td>{data(item.prazo)}</td><td><form action={atualizarSolicitacaoTitular} className="flex gap-2"><input type="hidden" name="id" value={item.id} /><select name="status" defaultValue={item.status} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"><option value="aberta">Aberta</option><option value="em_andamento">Em andamento</option><option value="concluida">Concluida</option><option value="recusada">Recusada</option></select><button className="text-xs font-bold text-[#17181c]">Salvar</button></form></td></tr>)}{solicitacoes.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-500">Nenhuma solicitacao registrada.</td></tr>}</tbody></table></div></div>
    </div>
  );
}
