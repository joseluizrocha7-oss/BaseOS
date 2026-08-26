/**
 * Cria a corretora e o primeiro usuario.
 *
 * Nao existe tela de cadastro no CRM de proposito: quem cria corretor e a
 * Rocha Digital, por aqui. Corretora que capta lead nao deixa porta de
 * registro aberta na internet.
 *
 *   npx tsx scripts/criar-usuario.ts "Audrey B. da Silva" audrey@... gestor
 */
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { eq } from "drizzle-orm";
import { criarAuth } from "../src/lib/auth";
import { db } from "../src/db";
import { account, corretoras, user } from "../src/db/schema";

const SENHA_MINIMA = 12;

function senhaAleatoria(): string {
  const alfabeto =
    "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*";
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join("");
}

async function main() {
  const [nome, email, papelBruto] = process.argv.slice(2);

  if (!nome || !email) {
    console.error(
      'Uso: npx tsx scripts/criar-usuario.ts "Nome Completo" email@dominio gestor|corretor',
    );
    process.exit(1);
  }

  const papel = papelBruto === "gestor" ? "gestor" : "corretor";

  // A corretora precisa existir antes do usuario: sem corretoraId a DAL nega
  // a sessao, de proposito (falha fechada).
  let [corretora] = await db.select().from(corretoras).limit(1);

  if (!corretora) {
    [corretora] = await db
      .insert(corretoras)
      .values({
        nome: "ABR Corretora",
        razaoSocial: "AUDREY B. DA SILVA CORRETORA DE SEGUROS E CIA LTDA",
        cnpj: "28.708.864/0001-81",
        susep: "232146144",
        versaoPolitica: "1.0",
        retencaoLeadDias: 365,
      })
      .returning();
    console.log(`Corretora criada: ${corretora.nome} (id ${corretora.id})`);
  }

  const senha = senhaAleatoria();
  if (senha.length < SENHA_MINIMA) throw new Error("senha curta demais");

  /**
   * O cadastro nao e transacional: se ele falhar depois de gravar a linha em
   * `user` e antes de gravar a senha em `account`, sobra um usuario orfao que
   * bloqueia toda nova tentativa com "User already exists". Quem vai bater
   * nisso e o operador, as duas da manha, criando o acesso de um corretor.
   * Entao o orfao e removido antes de tentar de novo.
   */
  const [orfao] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email));

  if (orfao) {
    const contas = await db.select().from(account).where(eq(account.userId, orfao.id));
    if (contas.length === 0) {
      await db.delete(user).where(eq(user.id, orfao.id));
      console.log(`Removido cadastro incompleto anterior de ${email}.`);
    }
  }

  // Instancia com cadastro liberado, exclusiva deste script.
  const authCadastro = criarAuth({ permitirCadastro: true });

  const criado = await authCadastro.api.signUpEmail({
    body: {
      name: nome,
      email,
      password: senha,
      corretoraId: corretora.id,
      papel,
      ativo: true,
    },
  });

  if (!criado?.user?.id) throw new Error("Better Auth nao devolveu o usuario.");

  // corretoraId e papel nao sao aceitos no cadastro (input: false), entao a
  // atribuicao acontece aqui, no servidor, depois de criar.
  await db
    .update(user)
    .set({ corretoraId: corretora.id, papel, ativo: true })
    .where(eq(user.id, criado.user.id));

  console.log("");
  console.log("Usuario criado.");
  console.log(`  Nome:      ${nome}`);
  console.log(`  E-mail:    ${email}`);
  console.log(`  Papel:     ${papel}`);
  console.log(`  Corretora: ${corretora.nome} (id ${corretora.id})`);
  console.log("");
  console.log(`  SENHA:     ${senha}`);
  console.log("");
  console.log("Anote agora: ela nao e exibida de novo e nao fica em lugar");
  console.log("nenhum em texto claro. Peca para trocar no primeiro acesso.");
  process.exit(0);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
