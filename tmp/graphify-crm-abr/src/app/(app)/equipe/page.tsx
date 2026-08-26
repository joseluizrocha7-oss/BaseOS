import { redirect } from "next/navigation";

import { listarUsuarios } from "@/app/actions/usuarios";
import { exigirSessao } from "@/lib/dal";

import { LinhaUsuario, NovoUsuario } from "./formularios";

export const dynamic = "force-dynamic";

export default async function EquipePage() {
  /**
   * Corretor nao administra acesso. Aqui devolve para a propria carteira em
   * vez de tela de erro: a acao continua lancando excecao no servidor, entao a
   * porta segue fechada mesmo para quem chamar a action por fora da interface.
   */
  const gestor = await exigirSessao();
  if (gestor.papel !== "gestor") redirect("/leads");

  const usuarios = await listarUsuarios();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
          Equipe
        </h1>
        <p className="text-sm text-muted-foreground">
          Quem tem acesso ao painel. Não existe cadastro público: todo acesso
          nasce aqui, com senha gerada pelo sistema e trocada por quem recebe.
        </p>
      </div>

      <NovoUsuario />

      <div className="space-y-3">
        {usuarios.map((u) => (
          <LinhaUsuario
            key={u.id}
            id={u.id}
            nome={u.nome}
            email={u.email}
            papel={u.papel ?? "corretor"}
            ativo={u.ativo ?? true}
            ehVoce={u.id === gestor.id}
          />
        ))}
      </div>

      <p className="text-xs text-slate-500">
        Desativar alguém encerra na hora as sessões abertas daquela pessoa, e o
        mesmo vale para gerar nova senha. Toda ação desta página fica registrada
        na trilha de auditoria com autor, horário e IP.
      </p>
    </div>
  );
}
