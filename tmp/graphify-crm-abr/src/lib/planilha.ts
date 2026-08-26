import "server-only";

/**
 * Espelho do lead na planilha do Google.
 *
 * A corretora trabalha em planilha ha anos e continua olhando para ela. Em vez
 * de brigar com isso, o CRM escreve la. Tres decisoes:
 *
 * 1. **Sai daqui, do servidor, e nao do navegador.** Na operacao antiga a
 *    landing page postava direto no Apps Script, com a URL publicada no
 *    JavaScript da pagina: qualquer pessoa lia e escrevia na planilha da
 *    cliente. Aqui a URL e o segredo ficam em variavel de ambiente.
 *
 * 2. **Escreve depois de gravar no banco**, ja validado e deduplicado. A
 *    planilha herda a limpeza do CRM em vez de receber tudo que chega.
 *
 * 3. **Nunca derruba a captura.** Planilha fora do ar nao pode custar um lead:
 *    falha vira log, nao erro para quem preencheu o formulario.
 *
 * A planilha e mais um lugar com dado pessoal, fora do expurgo automatico do
 * CRM. Espelhar so o que serve para trabalhar o lead, e limpar a planilha
 * junto quando o expurgo rodar.
 */

export type LinhaPlanilha = {
  id: number;
  dataEntrada: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  origem: string | null;
  etapa: string;
  campanha: string | null;
  pagina: string | null;
};

export async function espelharNaPlanilha(linha: LinhaPlanilha): Promise<void> {
  const url = process.env.PLANILHA_WEBHOOK_URL;
  const token = process.env.PLANILHA_WEBHOOK_TOKEN;

  // Sem configuracao, o espelho simplesmente nao existe. Nao e erro.
  if (!url || !token) return;

  try {
    const resposta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...linha }),
      // O Apps Script responde rapido; se travar, o lead ja esta salvo no banco.
      signal: AbortSignal.timeout(8000),
    });

    if (!resposta.ok) {
      console.error(
        "[planilha] recusou o lead",
        linha.id,
        resposta.status,
        (await resposta.text()).slice(0, 200),
      );
    }
  } catch (erro) {
    console.error("[planilha] falhou ao espelhar o lead", linha.id, erro);
  }
}
