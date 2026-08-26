"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, LogIn, Loader2 } from "lucide-react";
import { signIn } from "@/lib/auth-client";

function Formulario() {
  const router = useRouter();
  const params = useSearchParams();
  const destino = params.get("de") || "/pipeline";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);

    const { error } = await signIn.email({ email, password: senha });

    if (error) {
      // Mensagem unica de proposito: dizer "esse e-mail nao existe" entrega a
      // quem tenta adivinhar quais enderecos estao cadastrados.
      setErro("E-mail ou senha incorretos.");
      setEnviando(false);
      return;
    }

    router.push(destino);
    router.refresh();
  }

  return (
    <form onSubmit={entrar} className="space-y-5">
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="text-sm font-semibold text-slate-700"
        >
          E-mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#032B6B] focus:ring-4 focus:ring-[#032B6B]/10"
          placeholder="voce@abrcorretora.com.br"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="senha"
          className="text-sm font-semibold text-slate-700"
        >
          Senha
        </label>
        <input
          id="senha"
          type="password"
          autoComplete="current-password"
          required
          minLength={12}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#032B6B] focus:ring-4 focus:ring-[#032B6B]/10"
          placeholder="Mínimo de 12 caracteres"
        />
      </div>

      {erro && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {erro}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#032B6B] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#04357f] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {enviando ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <LogIn size={16} />
        )}
        {enviando ? "Entrando" : "Entrar"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#032B6B]">
            <ShieldCheck size={22} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            CRM ABR Corretora
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Acesso restrito à equipe da corretora
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <Suspense
            fallback={
              <div className="py-8 text-center text-sm text-slate-400">
                Carregando
              </div>
            }
          >
            <Formulario />
          </Suspense>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
          Este sistema registra quem acessa cada cadastro. Os dados aqui são
          pessoais e, em parte, sensíveis: não compartilhe seu acesso.
        </p>
      </div>
    </main>
  );
}
