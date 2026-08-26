"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound, UserPlus } from "lucide-react";

import {
  criarUsuario,
  editarUsuario,
  redefinirSenha,
  type ResultadoAcao,
} from "@/app/actions/usuarios";

const campo =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]";

const botao =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#032B6B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#04387f] disabled:opacity-60";

const botaoSecundario =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#032B6B] disabled:opacity-60";

/**
 * A senha aparece uma unica vez, aqui, e nunca mais.
 *
 * Nao vai por e-mail nem fica gravada em lugar nenhum em texto claro: o banco
 * guarda so o hash. Se a pessoa perder, o caminho e redefinir, nao recuperar.
 */
function SenhaGerada({ senha, email }: { senha: string; email?: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(senha);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* navegador sem permissao de area de transferencia */
    }
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
        Senha de primeiro acesso
        {email ? " de " + email : ""}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <code className="flex-1 rounded-lg bg-white px-3 py-2 font-mono text-sm text-slate-800">
          {senha}
        </code>
        <button type="button" onClick={copiar} className={botaoSecundario}>
          {copiado ? <Check size={14} /> : <Copy size={14} />}
          {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
      <p className="mt-2 text-xs text-amber-700">
        Anote agora: ela não é exibida de novo. Peça a troca no primeiro acesso.
      </p>
    </div>
  );
}

function Aviso({ resultado }: { resultado: ResultadoAcao | null }) {
  if (!resultado) return null;
  if (!resultado.ok) {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
        {resultado.erro}
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        {resultado.mensagem}
      </p>
      {resultado.senha && (
        <SenhaGerada senha={resultado.senha} email={resultado.email} />
      )}
    </div>
  );
}

export function NovoUsuario() {
  const [estado, acao, pendente] = useActionState<ResultadoAcao | null, FormData>(
    criarUsuario,
    null,
  );

  return (
    <form
      action={acao}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
    >
      <div className="flex items-center gap-2">
        <UserPlus size={16} className="text-[#032B6B]" />
        <h2 className="text-sm font-bold text-[#032B6B]">Novo acesso</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-600">Nome</span>
          <input name="nome" required className={campo} />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-600">E-mail</span>
          <input name="email" type="email" required className={campo} />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-600">Papel</span>
          <select name="papel" defaultValue="corretor" className={campo}>
            <option value="corretor">Corretor</option>
            <option value="gestor">Gestor</option>
          </select>
        </label>
      </div>

      <p className="text-xs text-slate-500">
        Corretor enxerga apenas os leads em que é o responsável. Gestor enxerga
        a carteira inteira da corretora e administra os acessos.
      </p>

      <button type="submit" disabled={pendente} className={botao}>
        {pendente ? "Criando..." : "Criar acesso"}
      </button>

      <Aviso resultado={estado} />
    </form>
  );
}

export function LinhaUsuario({
  id,
  nome,
  email,
  papel,
  ativo,
  ehVoce,
}: {
  id: string;
  nome: string;
  email: string;
  papel: string;
  ativo: boolean;
  ehVoce: boolean;
}) {
  const [estadoEdicao, acaoEditar, editando] = useActionState<
    ResultadoAcao | null,
    FormData
  >(editarUsuario, null);
  const [estadoSenha, acaoSenha, redefinindo] = useActionState<
    ResultadoAcao | null,
    FormData
  >(redefinirSenha, null);

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {nome}
            {ehVoce && (
              <span className="ml-2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                você
              </span>
            )}
          </p>
          <p className="text-xs text-slate-500">{email}</p>
        </div>
        <span
          className={
            ativo
              ? "rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700"
              : "rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500"
          }
        >
          {ativo ? "Ativo" : "Desativado"}
        </span>
      </div>

      <form action={acaoEditar} className="grid gap-3 sm:grid-cols-4">
        <input type="hidden" name="id" value={id} />
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-xs font-semibold text-slate-600">Nome</span>
          <input name="nome" defaultValue={nome} required className={campo} />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-600">Papel</span>
          <select name="papel" defaultValue={papel} className={campo}>
            <option value="corretor">Corretor</option>
            <option value="gestor">Gestor</option>
          </select>
        </label>
        <label className="flex items-end gap-2 pb-2.5">
          <input
            type="checkbox"
            name="ativo"
            defaultChecked={ativo}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span className="text-xs font-semibold text-slate-600">Ativo</span>
        </label>

        <div className="sm:col-span-4">
          <button type="submit" disabled={editando} className={botaoSecundario}>
            {editando ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>

      <form action={acaoSenha}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" disabled={redefinindo} className={botaoSecundario}>
          <KeyRound size={14} />
          {redefinindo ? "Redefinindo..." : "Gerar nova senha"}
        </button>
      </form>

      <Aviso resultado={estadoEdicao} />
      <Aviso resultado={estadoSenha} />
    </div>
  );
}
