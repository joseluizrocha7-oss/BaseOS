import "server-only";

/**
 * Senha inicial gerada pelo sistema.
 *
 * Ninguem escolhe senha para outra pessoa: quem cria o acesso gera uma
 * aleatoria, entrega uma vez e a pessoa troca no primeiro uso. Assim a senha
 * definitiva nunca passa por WhatsApp, papel ou pela cabeca de quem cadastrou.
 */
const ALFABETO =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";

export function senhaAleatoria(tamanho = 20): string {
  const bytes = new Uint32Array(tamanho);
  crypto.getRandomValues(bytes);
  let saida = "";
  for (let i = 0; i < tamanho; i++) {
    saida += ALFABETO[bytes[i] % ALFABETO.length];
  }
  return saida;
}

/** Minimo exigido pelo Better Auth nesta instalacao. */
export const SENHA_MINIMA = 12;
