"use server";

import { z } from "zod";
import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { exigirGestor, exigirSessao, registrarAuditoria } from "@/lib/dal";
import { SENHA_MINIMA, senhaAleatoria } from "@/lib/senhas";

/**
 * Gestao de acesso da equipe.
 *
 * Tres regras valem para todas as acoes deste arquivo:
 *
 * 1. O `corretoraId` sai SEMPRE da sessao. Recebido por argumento, um gestor
 *    conseguiria administrar usuario de outra corretora.
 * 2. Ninguem se rebaixa nem se desativa. Sem isso o unico gestor tira o
 *    proprio acesso e a corretora fica sem quem administre, sem volta pela
 *    interface.
 * 3. Redefinir senha ou desativar derruba as sessoes daquela pessoa. Senha
 *    nova com sessao antiga viva nao revoga acesso nenhum, que e justamente o
 *    ponto de trocar a senha.
 */

export type ResultadoAcao =
  | { ok: true; mensagem: string; senha?: string; email?: string }
  | { ok: false; erro: string };

type ContextoAuth = {
  password: { hash: (senha: string) => Promise<string> };
  internalAdapter: {
    createUser: (dados: Record<string, unknown>) => Promise<{ id: string }>;
    createAccount: (dados: Record<string, unknown>) => Promise<unknown>;
    updatePassword: (userId: string, hash: string) => Promise<unknown>;
    deleteUserSessions: (userId: string) => Promise<unknown>;
  };
};

async function contexto(): Promise<ContextoAuth> {
  return (await (auth as unknown as { $context: Promise<ContextoAuth> })
    .$context) as ContextoAuth;
}

export async function listarUsuarios() {
  const usuario = await exigirGestor();

  return db
    .select({
      id: user.id,
      nome: user.name,
      email: user.email,
      papel: user.papel,
      ativo: user.ativo,
      criadoEm: user.createdAt,
    })
    .from(user)
    .where(eq(user.corretoraId, usuario.corretoraId))
    .orderBy(asc(user.name));
}

const novoUsuarioSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome completo."),
  email: z.string().trim().toLowerCase().email("E-mail invalido."),
  papel: z.enum(["gestor", "corretor"]),
});

export async function criarUsuario(
  _anterior: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  try {
    const gestor = await exigirGestor();

    const dados = novoUsuarioSchema.parse({
      nome: formData.get("nome"),
      email: formData.get("email"),
      papel: formData.get("papel") ?? "corretor",
    });

    const [jaExiste] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, dados.email))
      .limit(1);

    if (jaExiste) {
      return { ok: false, erro: "Ja existe um usuario com esse e-mail." };
    }

    const senha = senhaAleatoria();
    const ctx = await contexto();

    /**
     * Criado pelo adaptador interno, e nao pela API de cadastro: a API de
     * cadastro abre sessao para o usuario recem-criado, o que trocaria a
     * sessao do gestor pela do novo corretor no meio da propria acao.
     */
    const criado = await ctx.internalAdapter.createUser({
      name: dados.nome,
      email: dados.email,
      emailVerified: false,
      corretoraId: gestor.corretoraId,
      papel: dados.papel,
      ativo: true,
    });

    await ctx.internalAdapter.createAccount({
      userId: criado.id,
      providerId: "credential",
      accountId: criado.id,
      password: await ctx.password.hash(senha),
    });

    await registrarAuditoria({
      usuario: gestor,
      acao: "usuario.criar",
      tabela: "user",
      registroId: criado.id,
      camposTocados: ["name", "email", "papel", "ativo", "password"],
    });

    revalidatePath("/equipe");
    return {
      ok: true,
      mensagem:
        "Usuario criado. Entregue a senha e peca a troca no primeiro acesso.",
      senha,
      email: dados.email,
    };
  } catch (erro) {
    return { ok: false, erro: mensagemDeErro(erro) };
  }
}

const edicaoSchema = z.object({
  id: z.string().min(1),
  nome: z.string().trim().min(2, "Informe o nome completo."),
  papel: z.enum(["gestor", "corretor"]),
  ativo: z.boolean(),
});

export async function editarUsuario(
  _anterior: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  try {
    const gestor = await exigirGestor();

    const dados = edicaoSchema.parse({
      id: formData.get("id"),
      nome: formData.get("nome"),
      papel: formData.get("papel"),
      ativo: formData.get("ativo") === "on" || formData.get("ativo") === "true",
    });

    if (dados.id === gestor.id && (dados.papel !== "gestor" || !dados.ativo)) {
      return {
        ok: false,
        erro: "Voce nao pode rebaixar nem desativar o proprio acesso.",
      };
    }

    const alvo = await usuarioDaCorretora(dados.id, gestor.corretoraId);
    if (!alvo) return { ok: false, erro: "Usuario nao encontrado." };

    await db
      .update(user)
      .set({ name: dados.nome, papel: dados.papel, ativo: dados.ativo })
      .where(eq(user.id, dados.id));

    if (!dados.ativo) {
      const ctx = await contexto();
      await ctx.internalAdapter.deleteUserSessions(dados.id);
    }

    await registrarAuditoria({
      usuario: gestor,
      acao: dados.ativo ? "usuario.editar" : "usuario.desativar",
      tabela: "user",
      registroId: dados.id,
      camposTocados: ["name", "papel", "ativo"],
    });

    revalidatePath("/equipe");
    return { ok: true, mensagem: "Alteracoes salvas." };
  } catch (erro) {
    return { ok: false, erro: mensagemDeErro(erro) };
  }
}

export async function redefinirSenha(
  _anterior: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  try {
    const gestor = await exigirGestor();
    const id = String(formData.get("id") ?? "");

    const alvo = await usuarioDaCorretora(id, gestor.corretoraId);
    if (!alvo) return { ok: false, erro: "Usuario nao encontrado." };

    const senha = senhaAleatoria();
    const ctx = await contexto();
    await ctx.internalAdapter.updatePassword(
      id,
      await ctx.password.hash(senha),
    );
    await ctx.internalAdapter.deleteUserSessions(id);

    await registrarAuditoria({
      usuario: gestor,
      acao: "usuario.redefinir_senha",
      tabela: "account",
      registroId: id,
      camposTocados: ["password"],
    });

    revalidatePath("/equipe");
    return {
      ok: true,
      mensagem:
        "Senha redefinida. As sessoes abertas dessa pessoa foram encerradas.",
      senha,
      email: alvo.email,
    };
  } catch (erro) {
    return { ok: false, erro: mensagemDeErro(erro) };
  }
}

const trocaSchema = z
  .object({
    senhaAtual: z.string().min(1, "Informe a senha atual."),
    novaSenha: z
      .string()
      .min(
        SENHA_MINIMA,
        "A nova senha precisa de ao menos " + SENHA_MINIMA + " caracteres.",
      ),
    confirmacao: z.string(),
  })
  .refine((d) => d.novaSenha === d.confirmacao, {
    message: "A confirmacao nao confere com a nova senha.",
    path: ["confirmacao"],
  })
  .refine((d) => d.novaSenha !== d.senhaAtual, {
    message: "A nova senha precisa ser diferente da atual.",
    path: ["novaSenha"],
  });

export async function alterarPropriaSenha(
  _anterior: ResultadoAcao | null,
  formData: FormData,
): Promise<ResultadoAcao> {
  try {
    const usuario = await exigirSessao();

    const dados = trocaSchema.parse({
      senhaAtual: formData.get("senhaAtual"),
      novaSenha: formData.get("novaSenha"),
      confirmacao: formData.get("confirmacao"),
    });

    /**
     * Passa pela API do Better Auth de proposito: e ela que confere a senha
     * atual antes de trocar. Trocar sem conferir transforma uma sessao roubada
     * em tomada definitiva da conta.
     *
     * `revokeOtherSessions` derruba os outros dispositivos e mantem este.
     */
    await auth.api.changePassword({
      body: {
        currentPassword: dados.senhaAtual,
        newPassword: dados.novaSenha,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });

    await registrarAuditoria({
      usuario,
      acao: "usuario.trocar_propria_senha",
      tabela: "account",
      registroId: usuario.id,
      camposTocados: ["password"],
    });

    return {
      ok: true,
      mensagem:
        "Senha alterada. Os outros dispositivos conectados foram desconectados.",
    };
  } catch (erro) {
    return { ok: false, erro: mensagemDeErro(erro) };
  }
}

async function usuarioDaCorretora(id: string, corretoraId: number) {
  const [achado] = await db
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(and(eq(user.id, id), eq(user.corretoraId, corretoraId)))
    .limit(1);
  return achado ?? null;
}

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof z.ZodError) {
    return erro.issues[0]?.message ?? "Dados invalidos.";
  }
  if (erro instanceof Error) {
    // A mensagem do Better Auth para senha errada vem em ingles.
    if (/invalid password/i.test(erro.message)) return "Senha atual incorreta.";
    return erro.message;
  }
  return "Nao foi possivel concluir a operacao.";
}
