/**
 * Vocabulario do funil.
 *
 * Mora fora do `schema.ts` de proposito: o kanban e um componente de cliente,
 * e importar o schema la arrastaria o Drizzle inteiro para o bundle do
 * navegador. Aqui e dado puro.
 */

/**
 * O funil que aparece no quadro e o mesmo que a corretora ja usa na planilha
 * dela: sete colunas, com os nomes que ela fala com o cliente. Vocabulario
 * diferente do que a pessoa usa todo dia e o jeito mais rapido de um CRM ser
 * abandonado e a planilha continuar sendo a verdade.
 */
export const ETAPAS_FUNIL = [
  "novo",
  "contato_feito",
  "qualificado",
  "cotacao_enviada",
  "negociacao",
  "fechado_ganho",
  "perdido",
] as const;

/**
 * O que a planilha nao enxerga, e por isso o CRM existe: em plano de saude a
 * venda nao termina na assinatura. Ela termina na vigencia e na primeira
 * mensalidade compensada, que e ate onde a comissao pode ser estornada. Essas
 * etapas vivem numa segunda visao, "Implantacao", que comeca depois de
 * Fechado Ganho, em vez de somar onze colunas na tela de quem esta acostumada
 * com sete.
 */
export const ETAPAS_IMPLANTACAO = [
  "documentacao",
  "dps_assinatura",
  "em_analise",
  "pendencia",
  "aguardando_vigencia",
  "vigente",
] as const;

export const ETAPAS = [...ETAPAS_FUNIL, ...ETAPAS_IMPLANTACAO] as const;

export type Etapa = (typeof ETAPAS)[number];
export type EtapaFunil = (typeof ETAPAS_FUNIL)[number];
export type EtapaImplantacao = (typeof ETAPAS_IMPLANTACAO)[number];

/**
 * Origem do lead, com as mesmas opcoes da planilha. A UTM e o gclid continuam
 * gravados em campo proprio: sao eles que respondem custo por lead, e a lista
 * aqui e o que a corretora usa para falar de onde veio.
 */
export const ORIGENS = [
  "Instagram",
  "Facebook Ads",
  "Google Ads",
  "Indicacao",
  "Site",
  "WhatsApp",
  "Outro",
] as const;

export type Origem = (typeof ORIGENS)[number];

export const ORIGEM_LABEL: Record<Origem, string> = {
  Instagram: "Instagram",
  "Facebook Ads": "Facebook Ads",
  "Google Ads": "Google Ads",
  Indicacao: "Indicação",
  Site: "Site",
  WhatsApp: "WhatsApp",
  Outro: "Outro",
};

export const MODALIDADES = [
  "PME",
  "Adesao",
  "Individual",
  "Odontologico",
  "Senior",
] as const;

export type Modalidade = (typeof MODALIDADES)[number];

export const MOTIVOS_PERDA = [
  "sem_contato",
  "preco",
  "rede_credenciada",
  "carencia",
  "fechou_com_concorrente",
  "nao_elegivel",
  "recusado_pela_operadora",
  "desistiu",
  "primeira_mensalidade_nao_paga",
  "outro",
] as const;

export type MotivoPerda = (typeof MOTIVOS_PERDA)[number];

/**
 * Cada coluna carrega o criterio objetivo de saida. O texto aparece no painel
 * porque funil sem criterio vira opiniao: o card fica onde o corretor acha que
 * deve ficar, e a leitura do quadro para de significar alguma coisa.
 */
export const COLUNAS: Record<
  Etapa,
  { titulo: string; criterio: string; tom: string }
> = {
  novo: {
    titulo: "Novo Lead",
    criterio:
      "Sai quando o lead responde. Sem resposta em 3 tentativas por canais diferentes, vai para Perdido com motivo.",
    tom: "text-slate-600",
  },
  contato_feito: {
    titulo: "Contato Feito",
    criterio:
      "Houve conversa, nao so envio de mensagem. Sai quando idade, numero de vidas e cidade estiverem no card.",
    tom: "text-slate-600",
  },
  qualificado: {
    titulo: "Qualificado",
    criterio:
      "Idade de cada vida, número de vidas, cidade e orçamento no card. PME: CNPJ conferido na Receita, e empresário individual precisa de 6 meses de regularidade.",
    tom: "text-sky-700",
  },
  cotacao_enviada: {
    titulo: "Proposta Enviada",
    criterio:
      "Comparativo por escrito com preço por vida, rede credenciada, acomodação, coparticipação, carência e validade da tabela.",
    tom: "text-sky-700",
  },
  negociacao: {
    titulo: "Negociação",
    criterio:
      "Cliente escolheu plano e data de vigência. Havendo plano anterior, ficou decidido entre redução de carência e portabilidade.",
    tom: "text-indigo-700",
  },
  fechado_ganho: {
    titulo: "Fechado Ganho",
    criterio:
      "Cliente aceitou por escrito. A venda ainda nao esta garantida: daqui em diante o acompanhamento continua na visao de Implantacao, ate a vigencia e a primeira mensalidade.",
    tom: "text-emerald-700",
  },
  documentacao: {
    titulo: "Documentação",
    criterio:
      "Checklist completo e legível, nada vencido. Cartão CNPJ com no máximo 90 dias.",
    tom: "text-indigo-700",
  },
  dps_assinatura: {
    titulo: "DPS e assinatura",
    criterio:
      "Declaração de saúde assinada por todos e proposta assinada. O conteúdo clínico fica na operadora, aqui só a data.",
    tom: "text-violet-700",
  },
  em_analise: {
    titulo: "Em análise",
    criterio:
      "Protocolo da operadora gravado no card. Prazo típico de até 10 dias úteis após documentação completa.",
    tom: "text-amber-700",
  },
  pendencia: {
    titulo: "Pendência da operadora",
    criterio:
      "Coluna de resgate, não de espera. SLA de 48 horas: o relógio da vigência está correndo.",
    tom: "text-orange-700",
  },
  aguardando_vigencia: {
    titulo: "Aguardando vigência",
    criterio:
      "Coluna de calendário. Na portabilidade, o cliente tem 5 dias para cancelar o plano de origem contados do início da vigência do destino.",
    tom: "text-emerald-700",
  },
  vigente: {
    titulo: "Vigente e pago",
    criterio:
      "Primeira mensalidade compensada. Só aqui existe receita previsível: antes disso a venda é promessa.",
    tom: "text-emerald-700",
  },
  perdido: {
    titulo: "Fechado Perdido",
    criterio: "Sempre com motivo em lista fechada.",
    tom: "text-slate-500",
  },
};

export const MOTIVO_LABEL: Record<MotivoPerda, string> = {
  sem_contato: "Não respondeu",
  preco: "Preço",
  rede_credenciada: "Rede credenciada",
  carencia: "Carência",
  fechou_com_concorrente: "Fechou com concorrente",
  nao_elegivel: "Não elegível",
  recusado_pela_operadora: "Recusado pela operadora",
  desistiu: "Desistiu",
  primeira_mensalidade_nao_paga: "Não pagou a primeira mensalidade",
  outro: "Outro",
};

export const MODALIDADE_LABEL: Record<Modalidade, string> = {
  PME: "PME",
  Adesao: "Adesão",
  Individual: "Individual",
  Odontologico: "Odontológico",
  Senior: "Sênior",
};

/**
 * Card parado. O numero muda por coluna porque o relogio de cada etapa e
 * diferente: lead novo esfria em horas, proposta em analise leva dias por
 * natureza, e pendencia tem prazo dado pela operadora.
 */
export const DIAS_ATE_ALERTA: Partial<Record<Etapa, number>> = {
  novo: 1,
  qualificado: 3,
  cotacao_enviada: 3,
  negociacao: 15,
  documentacao: 7,
  dps_assinatura: 3,
  em_analise: 10,
  pendencia: 2,
  aguardando_vigencia: 45,
};

export function diasParados(desde: Date | string | null | undefined): number {
  if (!desde) return 0;
  const quando = new Date(desde).getTime();
  if (Number.isNaN(quando)) return 0;
  return Math.floor((Date.now() - quando) / (1000 * 60 * 60 * 24));
}

export function estaParado(etapa: Etapa, desde: Date | string | null): boolean {
  const limite = DIAS_ATE_ALERTA[etapa];
  if (limite === undefined) return false;
  return diasParados(desde) > limite;
}
