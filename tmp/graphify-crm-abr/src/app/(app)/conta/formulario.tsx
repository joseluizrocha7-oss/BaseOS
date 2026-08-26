"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";

import {
  alterarPropriaSenha,
  type ResultadoAcao,
} from "@/app/actions/usuarios";

const campo =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]";

const botao =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#032B6B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#04387f] disabled:opacity-60";

export function TrocarSenha() {
  const [estado, acao, pendente] = useActionState<
    ResultadoAcao | null,
    FormData
  >(alterarPropriaSenha, null);

  return (
    <form
      action={acao}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
    >
      <div className="flex items-center gap-2">
        <ShieldCheck size={16} className="text-[#032B6B]" />
        <h2 className="text-sm font-bold text-[#032B6B]">Trocar minha senha</h2>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-slate-600">
          Senha atual
        </span>
        <input
          name="senhaAtual"
          type="password"
          required
          autoComplete="current-password"
          className={campo}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-600">
            Nova senha
          </span>
          <input
            name="novaSenha"
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            placeholder="Mínimo de 12 caracteres"
            className={campo}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-600">
            Repita a nova senha
          </span>
          <input
            name="confirmacao"
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            className={campo}
          />
        </label>
      </div>

      <button type="submit" disabled={pendente} className={botao}>
        {pendente ? "Trocando..." : "Trocar senha"}
      </button>

      {estado && !estado.ok && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.erro}
        </p>
      )}
      {estado && estado.ok && (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {estado.mensagem}
        </p>
      )}
    </form>
  );
}
