import { exigirSessao } from "@/lib/dal";

import { TrocarSenha } from "./formulario";

export const dynamic = "force-dynamic";

export default async function ContaPage() {
  const usuario = await exigirSessao();

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
          Minha conta
        </h1>
        <p className="text-sm text-muted-foreground">
          {usuario.nome} · {usuario.email} ·{" "}
          {usuario.papel === "gestor" ? "Gestor" : "Corretor"}
        </p>
      </div>

      <TrocarSenha />

      <p className="text-xs text-slate-500">
        A senha é guardada apenas como hash: nem o sistema nem quem administra
        consegue ler a sua. Esquecendo, o caminho é pedir ao gestor uma nova
        senha de primeiro acesso, não recuperar a antiga. Trocar a senha
        desconecta os outros dispositivos e mantém este.
      </p>
    </div>
  );
}
