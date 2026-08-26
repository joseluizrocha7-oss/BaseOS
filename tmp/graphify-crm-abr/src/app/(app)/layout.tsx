import { ReactNode } from "react";

import Sidebar from "@/components/Sidebar";
import { exigirSessao } from "@/lib/dal";

/**
 * O layout tambem passa pela DAL. Sem isso, uma pagina nova criada dentro de
 * (app) subiria sem verificacao e ninguem notaria: o middleware so redireciona
 * quem nao tem cookie, e cookie nao prova sessao valida.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const usuario = await exigirSessao();

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background md:flex-row">
      <Sidebar
        companyName="ABR Corretora"
        usuario={{
          nome: usuario.nome,
          email: usuario.email,
          papel: usuario.papel,
        }}
      />
      {/*
        `min-w-0` e o que permite o filho rolar na horizontal: sem ele, um item
        flex nunca encolhe abaixo do proprio conteudo, e o quadro do funil, que
        e mais largo que a tela, empurra o layout em vez de rolar.
      */}
      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
