/**
 * Telefone brasileiro: guardado so com digitos, exibido formatado.
 *
 * O banco guarda `11987654321` porque e o que serve para deduplicar: o mesmo
 * contato chega escrito de cinco jeitos diferentes. Quem le a tela precisa do
 * outro formato, e ninguem consegue ditar um numero olhando para uma sequencia
 * de onze digitos colados.
 */

/** `11987654321` vira `(11) 98765-4321`. Numero fora do padrao volta como veio. */
export function formatarTelefone(bruto: string | null | undefined): string {
  const d = (bruto ?? "").replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  // Com o 55 na frente, tira e formata o resto.
  if (d.length === 13 && d.startsWith("55")) return formatarTelefone(d.slice(2));
  if (d.length === 12 && d.startsWith("55")) return formatarTelefone(d.slice(2));
  return bruto ?? "";
}

/**
 * Numero pronto para o WhatsApp: com codigo do pais e sem pontuacao.
 *
 * Devolve null quando o numero nao tem cara de telefone brasileiro. A planilha
 * importada tem pelo menos um registro com doze digitos, digitado errado na
 * origem, e abrir uma conversa para um numero invalido faz o corretor achar
 * que o sistema quebrou.
 */
export function numeroWhatsApp(bruto: string | null | undefined): string | null {
  const d = (bruto ?? "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) return "55" + d;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return d;
  return null;
}

export function linkWhatsApp(
  bruto: string | null | undefined,
  mensagem?: string,
): string | null {
  const numero = numeroWhatsApp(bruto);
  if (!numero) return null;
  const texto = mensagem ? "?text=" + encodeURIComponent(mensagem) : "";
  return `https://wa.me/${numero}${texto}`;
}

/**
 * Mensagem pre-escrita por etapa do funil.
 *
 * Deixar em branco parece neutro e nao e: o corretor abre a conversa, trava na
 * primeira frase e adia. O texto certo para o momento e o que faz o follow-up
 * acontecer, e a etapa ja diz qual e esse momento.
 *
 * Todas curtas de proposito: mensagem longa de WhatsApp tem menos resposta, e
 * o link so preenche o campo, entao da para editar antes de enviar.
 *
 * Nenhuma promete preco, carencia ou cobertura. Isso sai de tabela da
 * operadora, nao de texto pronto.
 */
const MENSAGENS: Record<string, (primeiro: string) => string | null> = {
  novo: (n) =>
    `Olá ${n}, tudo bem? Aqui é da ABR Corretora. Recebi seu contato sobre plano de saúde e já posso montar sua cotação. Me confirma, por favor: quantas pessoas entram no plano e a idade de cada uma?`,

  contato_feito: (n) =>
    `Oi ${n}, tudo bem? Para fechar a cotação certa preciso de duas informações: em qual cidade vocês usam o plano com mais frequência, e se a contratação seria por CNPJ ou como pessoa física.`,

  qualificado: (n) =>
    `${n}, já estou montando as opções para você. Uma pergunta rápida antes de enviar: o que pesa mais na sua escolha, o valor da mensalidade ou ter um hospital específico na rede?`,

  // A etapa onde a carteira inteira costuma travar. O texto cobra sem cobrar.
  cotacao_enviada: (n) =>
    `Oi ${n}, tudo bem? Passando para saber se conseguiu ver a cotação que enviei. Se ficou alguma dúvida sobre rede credenciada ou carência, me chama que eu explico.`,

  negociacao: (n) =>
    `${n}, para eu seguir com a proposta preciso confirmar duas coisas: qual plano você escolheu e a partir de qual data quer que comece a valer.`,

  fechado_ganho: (n) =>
    `${n}, obrigada pela confiança. Para dar entrada na proposta, me envie por aqui os documentos: RG ou CNH e CPF de cada pessoa, comprovante de endereço e, no caso de CNPJ, o cartão da empresa.`,

  documentacao: (n) =>
    `Oi ${n}, tudo bem? Falta pouco para dar entrada. Ainda preciso dos documentos que combinamos, pode me enviar por aqui mesmo.`,

  dps_assinatura: (n) =>
    `${n}, o próximo passo é a assinatura da proposta e da declaração de saúde. Te envio o link e fico acompanhando para você não travar em nenhuma etapa.`,

  em_analise: (n) =>
    `Oi ${n}, tudo bem? Sua proposta está em análise na operadora. Assim que sair a resposta eu te aviso por aqui.`,

  pendencia: (n) =>
    `${n}, a operadora pediu um complemento na sua proposta. Me chama que eu te explico exatamente o que falta, é rápido de resolver.`,

  aguardando_vigencia: (n) =>
    `Boa notícia ${n}, sua proposta foi aprovada. Já já te passo a data de início e as orientações de uso do plano.`,

  vigente: (n) =>
    `Oi ${n}, tudo bem? Passando para saber se está conseguindo usar o plano sem dificuldade. Qualquer dúvida com carteirinha, rede ou boleto, é só me chamar.`,

  // Quem disse não não recebe texto pronto: reabrir conversa é decisão do
  // corretor, e mensagem automatica para lead perdido soa como cobranca.
  perdido: () => null,
};

/**
 * Mensagem pronta para a etapa em que o lead esta. Etapa sem texto definido
 * abre o WhatsApp em branco, e nao com a saudacao de primeiro contato: mandar
 * "recebi seu contato" para quem ja recebeu proposta queima a conversa.
 */
export function mensagemPorEtapa(
  etapa: string,
  nome: string,
): string | undefined {
  const primeiro = nome.trim().split(/\s+/)[0];
  const monta = MENSAGENS[etapa];
  return monta ? (monta(primeiro) ?? undefined) : undefined;
}
