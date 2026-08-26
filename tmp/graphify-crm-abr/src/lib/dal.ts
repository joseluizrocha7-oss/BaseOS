import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, type SQL } from "drizzle-orm";

import { auth } from "./auth";
import { db } from "@/db";
import { auditoria, leads } from "@/db/schema";

/**
 * Camada de acesso a dados.
 *
 * Server Action e endpoint POST publico: quem tem o id da action consegue
 * invoca-la com qualquer argumento. Middleware nao protege, porque so faz
 * checagem otimista de cookie e porque a action herda o controle de acesso da
 * pagina onde vive: liberou ler a pagina, liberou invocar toda action dela.
 *
 * Por isso a verificacao mora aqui, o mais perto possivel do banco, e toda
 * action e todo Server Component chamam `exigirSessao()` na primeira linha.
 *
 * Regra que nao pode ser quebrada: o `corretorId` do filtro sai SEMPRE da
 * sessao, nunca de argumento recebido pela action. Argumento e entrada hostil
 * por definicao.
 */

export type Papel = "gestor" | "corretor";

export type Usuario = {
  id: string;
  nome: string;
  email: string;
  corretoraId: number;
  papel: Papel;
  ativo: boolean;
};

/**
 * Memoizado por requisicao com o `cache` do React: varias actions e componentes
 * na mesma requisicao consultam a sessao uma vez so.
 */
export const lerSessao = cache(async (): Promise<Usuario | null> => {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao?.user) return null;

  const u = sessao.user as unknown as {
    id: string;
    name: string;
    email: string;
    corretoraId: number | null;
    papel: string | null;
    ativo: boolean | null;
  };

  // Usuario desativado nao entra, mesmo com cookie de sessao valido.
  if (u.ativo === false) return null;
  // Sem corretora nao existe escopo possivel: negar e o unico comportamento
  // seguro. Falhar fechado, nunca aberto.
  if (u.corretoraId == null) return null;

  return {
    id: u.id,
    nome: u.name,
    email: u.email,
    corretoraId: u.corretoraId,
    papel: u.papel === "gestor" ? "gestor" : "corretor",
    ativo: true,
  };
});

/** Uso normal: falha redirecionando para o login. */
export async function exigirSessao(): Promise<Usuario> {
  const usuario = await lerSessao();
  if (!usuario) redirect("/login");
  return usuario;
}

/** Uso em rota de API, onde redirecionar nao faz sentido. */
export async function exigirSessaoApi(): Promise<Usuario | null> {
  return lerSessao();
}

export async function exigirGestor(): Promise<Usuario> {
  const usuario = await exigirSessao();
  if (usuario.papel !== "gestor") {
    throw new Error("Acao permitida apenas ao gestor da corretora.");
  }
  return usuario;
}

/* ------------------------------------------------------------------ *
 * Escopo
 * ------------------------------------------------------------------ */

/**
 * O filtro que toda consulta de lead recebe. Gestor enxerga a corretora
 * inteira; corretor enxerga so a propria carteira.
 *
 * Devolve sempre um SQL, nunca `undefined`: consulta sem filtro e o defeito
 * que vaza carteira entre corretores, e uma funcao que as vezes devolve nada
 * torna esse defeito facil de escrever sem perceber.
 */
export function escopoDeLeads(usuario: Usuario): SQL {
  const daCorretora = eq(leads.corretoraId, usuario.corretoraId);
  if (usuario.papel === "gestor") return daCorretora;
  return and(daCorretora, eq(leads.corretorId, usuario.id))!;
}

/**
 * Confirma que um lead especifico esta dentro do escopo do usuario antes de
 * qualquer escrita. Recebe o id vindo do cliente, que e entrada hostil.
 */
export async function exigirLeadNoEscopo(usuario: Usuario, leadId: number) {
  if (!Number.isInteger(leadId) || leadId <= 0) {
    throw new Error("Lead invalido.");
  }

  const [achado] = await db
    .select({ id: leads.id, corretorId: leads.corretorId })
    .from(leads)
    .where(and(eq(leads.id, leadId), escopoDeLeads(usuario)))
    .limit(1);

  if (!achado) {
    // Mesma mensagem para "nao existe" e "existe mas nao e seu": responder
    // diferente confirmaria a existencia do registro a quem nao pode ve-lo.
    throw new Error("Lead nao encontrado.");
  }

  return achado;
}

/* ------------------------------------------------------------------ *
 * Trilha
 * ------------------------------------------------------------------ */

/**
 * O IP real da requisicao.
 *
 * Na Vercel o valor confiavel esta em x-forwarded-for, que a plataforma
 * sobrescreve e nao repassa de fora, justamente para impedir falsificacao.
 * Atras da Cloudflare o header correto e CF-Connecting-IP, que traz um IP so.
 */
export async function ipDaRequisicao(): Promise<string | null> {
  const h = await headers();
  const cf = h.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return h.get("x-real-ip");
}

/**
 * Registra acesso e alteracao (art. 46).
 *
 * Grava os NOMES dos campos tocados, nunca os valores: copiar o registro
 * inteiro para a auditoria cria uma segunda copia dos dados pessoais, fora do
 * expurgo e fora do controle de acesso, o que piora a exposicao em vez de
 * melhorar. E o erro mais comum nessa implementacao.
 *
 * Nunca derruba a operacao principal: falha de auditoria vira log, nao erro
 * para o usuario.
 */
export async function registrarAuditoria(entrada: {
  usuario: Usuario;
  acao: string;
  tabela: string;
  registroId?: string | number | null;
  camposTocados?: string[];
}) {
  try {
    await db.insert(auditoria).values({
      corretoraId: entrada.usuario.corretoraId,
      autorId: entrada.usuario.id,
      autorEmail: entrada.usuario.email,
      acao: entrada.acao,
      tabela: entrada.tabela,
      registroId:
        entrada.registroId == null ? null : String(entrada.registroId),
      camposTocados: entrada.camposTocados ?? null,
      ip: await ipDaRequisicao(),
    });
  } catch (erro) {
    console.error("[auditoria] falhou ao registrar", entrada.acao, erro);
  }
}
