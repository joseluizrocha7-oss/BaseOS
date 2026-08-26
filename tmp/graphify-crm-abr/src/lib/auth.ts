import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";

/**
 * Autenticacao do CRM.
 *
 * Better Auth e nao Auth.js: o v5 do Auth.js segue em beta e o proprio projeto
 * passou a fazer parte do Better Auth, com orientacao de comecar projeto novo
 * aqui. Roda no mesmo Postgres do CRM, entao a fonte da verdade dos usuarios
 * nao se parte em dois lugares.
 *
 * Nao ha cadastro publico: quem cria corretor e a Rocha Digital, por script.
 * Corretora que capta lead nao abre porta de registro aberta na internet.
 */
/**
 * A instancia publica tem cadastro desligado. O script `criar-usuario` precisa
 * do mesmo Better Auth com o cadastro ligado, senao ninguem nunca entra: a API
 * de cadastro e a unica forma de gerar o hash de senha do jeito que o login
 * espera. Por isso a configuracao virou fabrica, com um unico parametro.
 *
 * Quem atende a internet e `auth`, sempre com `disableSignUp: true`. A versao
 * permissiva so existe dentro de um script rodado no terminal da Rocha Digital.
 */
export function criarAuth({ permitirCadastro = false } = {}) {
  /**
   * `corretoraId`, `papel` e `ativo` nunca podem chegar do navegador: seria o
   * usuario escolhendo a propria corretora e o proprio papel. Por isso ficam
   * com `input: false` na instancia publica. O script de criacao roda no
   * servidor e precisa preencher os tres, entao so ali eles aceitam entrada.
   */
  const entradaInterna = permitirCadastro;

  return betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),

  emailAndPassword: {
    enabled: true,
    // Cadastro fechado. Usuario novo entra por `npm run criar-usuario`.
    disableSignUp: !permitirCadastro,
    minPasswordLength: 12,
  },

  user: {
    additionalFields: {
      /**
       * A corretora dona do registro. Existe desde o primeiro dia mesmo com
       * uma unica corretora na base: acrescentar essa coluna depois significa
       * migrar base viva com dado sensivel e reescrever toda regra de acesso.
       */
      corretoraId: {
        type: "number",
        required: true,
        input: entradaInterna,
      },
      /**
       * "gestor" enxerga a carteira inteira da corretora.
       * "corretor" enxerga apenas os leads em que e o responsavel.
       */
      papel: {
        type: "string",
        required: true,
        defaultValue: "corretor",
        input: entradaInterna,
      },
      ativo: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: entradaInterna,
      },
    },
  },

  session: {
    // Turno de trabalho. Sessao de CRM com dado sensivel nao fica aberta por
    // semanas num navegador compartilhado.
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 60,
  },

  advanced: {
    cookiePrefix: "crm-abr",
  },
  });
}

export const auth = criarAuth();

export type Sessao = typeof auth.$Infer.Session;
