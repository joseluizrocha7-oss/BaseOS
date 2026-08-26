import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  serial,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

// Tabelas de autenticacao (geradas pelo Better Auth). Reexportadas aqui para
// que o adapter e as consultas do CRM enxerguem um schema so.
export { user, session, account, verification } from "./auth-schema";
import { user } from "./auth-schema";

// Vocabulario do funil mora em lib/funil.ts, que nao importa Drizzle e por
// isso pode ser usado tambem pelo kanban, que roda no navegador.
import type { Etapa, Origem, Modalidade, MotivoPerda } from "@/lib/funil";
export { ETAPAS, ETAPAS_FUNIL, ETAPAS_IMPLANTACAO, MODALIDADES, MOTIVOS_PERDA, ORIGENS } from "@/lib/funil";
export type { Etapa, Modalidade, MotivoPerda, Origem } from "@/lib/funil";

/* ------------------------------------------------------------------ *
 * Tenancy
 * ------------------------------------------------------------------ */

/**
 * A corretora dona dos dados. Hoje ha uma linha so, a ABR. A coluna existe
 * desde o inicio porque acrescentar isolamento depois significa migrar base
 * viva com dado sensivel e reescrever toda regra de acesso.
 */
export const corretoras = pgTable("corretoras", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  razaoSocial: text("razao_social"),
  cnpj: text("cnpj"),
  susep: text("susep"),
  // Versao vigente da politica de privacidade, carimbada no consentimento.
  versaoPolitica: text("versao_politica").notNull().default("1.0"),
  // Dias que um lead sem contrato sobrevive antes do expurgo (LGPD, art. 15 e 16).
  retencaoLeadDias: integer("retencao_lead_dias").notNull().default(365),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: timestamp("criado_em").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ *
 * Catalogo
 * ------------------------------------------------------------------ */

export const operadoras = pgTable("operadoras", {
  id: serial("id").primaryKey(),
  corretoraId: integer("corretora_id")
    .notNull()
    .references(() => corretoras.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  regiao: text("regiao"),
  // Faixa PME nao e categoria da ANS: cada operadora define a sua, e o limiar
  // de 30 vidas (isencao de carencia) e o argumento comercial mais forte.
  pmeVidasMin: integer("pme_vidas_min"),
  pmeVidasMax: integer("pme_vidas_max"),
  // Regra de comissionamento copiada do contrato de corretagem, nao de blog.
  regraComissao: text("regra_comissao"),
  janelaEstornoMeses: integer("janela_estorno_meses"),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: timestamp("criado_em").notNull().defaultNow(),
});

export const tabelasPreco = pgTable("tabelas_preco", {
  id: serial("id").primaryKey(),
  corretoraId: integer("corretora_id")
    .notNull()
    .references(() => corretoras.id, { onDelete: "cascade" }),
  operadoraId: integer("operadora_id").references(() => operadoras.id, {
    onDelete: "cascade",
  }),
  nome: text("nome").notNull(),
  modalidade: text("modalidade").$type<Modalidade>(),
  pdfUrl: text("pdf_url"),
  vigenciaInicio: timestamp("vigencia_inicio"),
  // Cotar com tabela vencida vira retrabalho e quebra de confianca.
  validaAte: timestamp("valida_ate"),
  observacoes: text("observacoes"),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: timestamp("criado_em").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ *
 * Funil
 * ------------------------------------------------------------------ */

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    corretoraId: integer("corretora_id")
      .notNull()
      .references(() => corretoras.id, { onDelete: "cascade" }),
    /**
     * Dono do card. E a chave do isolamento: corretor enxerga so a propria
     * carteira, gestor enxerga a corretora inteira. O filtro sai da sessao,
     * nunca de argumento recebido pela Server Action.
     */
    corretorId: text("corretor_id").references(() => user.id, {
      onDelete: "set null",
    }),

    // --- Contato ---
    nome: text("nome").notNull(),
    // Chave de deduplicacao: o mesmo contato volta por campanhas diferentes.
    telefone: text("telefone"),
    email: text("email"),
    cidade: text("cidade"),
    cep: text("cep"),

    // --- Origem, gravada pelo servidor antes de qualquer digitacao ---
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    gclid: text("gclid"),
    paginaEntrada: text("pagina_entrada"),
    canal: text("canal"),
    /**
     * Origem no vocabulario da corretora, com a mesma lista da planilha dela.
     * Convive com a UTM de proposito: a UTM responde quanto custou o lead, e
     * esta coluna responde de onde ele veio numa conversa de reuniao.
     */
    origem: text("origem").$type<Origem>(),

    // --- Qualificacao ---
    modalidade: text("modalidade").$type<Modalidade>(),
    vidas: integer("vidas"),
    orcamentoPretendido: numeric("orcamento_pretendido", {
      precision: 10,
      scale: 2,
    }),
    // PME: a RN ANS 557/2022 art. 9 exige do empresario individual regularidade
    // cadastral por no minimo 6 meses. Reprova negocio recem aberto, e a
    // reprovacao so aparece semanas depois se ninguem conferir aqui.
    cnpj: text("cnpj"),
    razaoSocial: text("razao_social"),
    cnpjSituacao: text("cnpj_situacao"),
    cnpjAbertura: timestamp("cnpj_abertura"),
    cnpjCnae: text("cnpj_cnae"),
    // Adesao: elegibilidade por entidade de classe.
    profissao: text("profissao"),
    entidadeClasse: text("entidade_classe"),

    // --- Plano anterior: decide entre reducao de carencia e portabilidade ---
    planoAnteriorOperadora: text("plano_anterior_operadora"),
    planoAnteriorInicio: timestamp("plano_anterior_inicio"),
    planoAnteriorCanceladoEm: timestamp("plano_anterior_cancelado_em"),
    // "reducao" e liberalidade da operadora; "portabilidade" e direito do
    // beneficiario (RN ANS 438/2018) e exige documentos diferentes.
    estrategiaCarencia: text("estrategia_carencia").$type<
      "reducao" | "portabilidade" | "carencia_integral"
    >(),

    // --- Cotacao ---
    operadoraId: integer("operadora_id").references(() => operadoras.id, {
      onDelete: "set null",
    }),
    planoCotado: text("plano_cotado"),
    acomodacao: text("acomodacao"),
    coparticipacao: boolean("coparticipacao"),
    cotacaoEnviadaEm: timestamp("cotacao_enviada_em"),
    /**
     * Quando falamos com essa pessoa pela ultima vez. Diferente de
     * `ultimaMovimentacao`, que e quando o card andou: lead pode ser movido
     * sem ninguem ter falado com ele, e o corretor precisa saber o segundo,
     * nao o primeiro.
     */
    ultimoContato: timestamp("ultimo_contato"),
    proximoFollowUp: timestamp("proximo_follow_up"),

    // --- Proposta e analise ---
    numeroProposta: text("numero_proposta"),
    protocoloOperadora: text("protocolo_operadora"),
    transmitidaEm: timestamp("transmitida_em"),
    // Texto da exigencia devolvida pela operadora e o prazo que ela deu.
    pendenciaTexto: text("pendencia_texto"),
    pendenciaPrazo: timestamp("pendencia_prazo"),

    /**
     * Declaracao Pessoal de Saude: guardamos o FLAG e a data, nunca o conteudo.
     * O conteudo clinico e preenchido e assinado no sistema da operadora ou da
     * administradora. Nenhuma norma da ANS cria dever de guarda desses dados
     * pelo corretor, entao guardar e passivo puro sem contrapartida.
     */
    dpsAssinadaEm: timestamp("dps_assinada_em"),
    temCpt: boolean("tem_cpt"),

    // --- Vigencia e receita ---
    vigenciaPrevista: timestamp("vigencia_prevista"),
    vigenciaInicio: timestamp("vigencia_inicio"),
    mensalidade: numeric("mensalidade", { precision: 10, scale: 2 }),
    diaVencimento: integer("dia_vencimento"),
    primeiraMensalidadePagaEm: timestamp("primeira_mensalidade_paga_em"),
    // Contrato so produz efeito de verdade a partir daqui.
    fimJanelaEstorno: timestamp("fim_janela_estorno"),
    dataAniversario: timestamp("data_aniversario"),

    // --- Estado do funil ---
    etapa: text("etapa").$type<Etapa>().notNull().default("novo"),
    // Alimenta o alerta de card parado, que e o que impede o funil de virar
    // cemiterio de lead.
    ultimaMovimentacao: timestamp("ultima_movimentacao").notNull().defaultNow(),
    motivoPerda: text("motivo_perda").$type<MotivoPerda>(),
    perdidoEm: timestamp("perdido_em"),

    observacoes: text("observacoes"),

    // --- LGPD ---
    /**
     * Qual hipotese legal sustenta este registro agora. Dado de contato que
     * chegou por formulario de cotacao se apoia no art. 7, V. A partir do
     * momento em que entra informacao que revele saude, o rol taxativo do
     * art. 11 assume, e ele NAO reproduz "execucao de contrato".
     */
    baseLegal: text("base_legal")
      .$type<"art7_V" | "art11_I" | "art11_II_a" | "art11_II_d">()
      .notNull()
      .default("art7_V"),
    /**
     * Prazo de descarte calculado pela finalidade. Guardar lead frio
     * indefinidamente porque um dia pode converter nao e finalidade legitima.
     */
    expiraEm: timestamp("expira_em"),
    anonimizadoEm: timestamp("anonimizado_em"),

    criadoEm: timestamp("criado_em").notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em").notNull().defaultNow(),
  },
  (t) => [
    index("leads_corretora_idx").on(t.corretoraId),
    index("leads_corretor_idx").on(t.corretorId),
    index("leads_etapa_idx").on(t.corretoraId, t.etapa),
    index("leads_telefone_idx").on(t.corretoraId, t.telefone),
    index("leads_expira_idx").on(t.expiraEm),
  ],
);

/**
 * Idade de cada vida e composicao familiar. Coletadas para calculo de preco,
 * ja permitem inferir condicao de saude, entao o art. 11, par. 1 alcanca a
 * tabela inteira: ela e sensivel mesmo sem nenhum campo clinico.
 */
export const beneficiarios = pgTable(
  "beneficiarios",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    nome: text("nome"),
    dataNascimento: timestamp("data_nascimento"),
    parentesco: text("parentesco"),
    // Celetista, socio ou dependente: define qual comprovante de vinculo vale.
    vinculo: text("vinculo"),
    criadoEm: timestamp("criado_em").notNull().defaultNow(),
  },
  (t) => [index("beneficiarios_lead_idx").on(t.leadId)],
);

export const leadEventos = pgTable(
  "lead_eventos",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    autorId: text("autor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    tipo: text("tipo").$type<
      "nota" | "tarefa" | "contato" | "mudanca_etapa" | "sistema"
    >(),
    descricao: text("descricao"),
    venceEm: timestamp("vence_em"),
    concluidoEm: timestamp("concluido_em"),
    criadoEm: timestamp("criado_em").notNull().defaultNow(),
  },
  (t) => [index("lead_eventos_lead_idx").on(t.leadId)],
);

/**
 * Checklist de documento: status e validade, nunca o arquivo. Documento com
 * conteudo clinico nao entra no painel.
 */
export const documentos = pgTable(
  "documentos",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    beneficiarioId: integer("beneficiario_id").references(
      () => beneficiarios.id,
      { onDelete: "cascade" },
    ),
    tipo: text("tipo").notNull(),
    status: text("status")
      .$type<"pendente" | "recebido" | "aprovado" | "recusado">()
      .notNull()
      .default("pendente"),
    // Cartao CNPJ vence em 90 dias; recibo de plano anterior tem prazo proprio.
    validoAte: timestamp("valido_ate"),
    recebidoEm: timestamp("recebido_em"),
    observacao: text("observacao"),
  },
  (t) => [index("documentos_lead_idx").on(t.leadId)],
);

export const comissoes = pgTable(
  "comissoes",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    descricao: text("descricao"),
    parcela: integer("parcela"),
    valorEsperado: numeric("valor_esperado", { precision: 10, scale: 2 }),
    dataEsperada: timestamp("data_esperada"),
    valorPago: numeric("valor_pago", { precision: 10, scale: 2 }),
    dataPagamento: timestamp("data_pagamento"),
    status: text("status")
      .$type<"pendente" | "pago" | "estornado" | "cancelado">()
      .notNull()
      .default("pendente"),
    estornadoEm: timestamp("estornado_em"),
    criadoEm: timestamp("criado_em").notNull().defaultNow(),
  },
  (t) => [index("comissoes_lead_idx").on(t.leadId)],
);

/* ------------------------------------------------------------------ *
 * LGPD como estrutura, nao como politica no papel
 * ------------------------------------------------------------------ */

/**
 * Prova do consentimento. Somente insercao, nunca UPDATE: o art. 8, par. 2
 * poe o onus da prova no controlador, e o par. 4 anula autorizacao generica,
 * entao o que vale e o texto exato exibido e a versao da politica no momento
 * do aceite, nao a redacao atual do site.
 */
export const consentimentos = pgTable(
  "consentimentos",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id").references(() => leads.id, {
      onDelete: "cascade",
    }),
    finalidade: text("finalidade").notNull(),
    textoExibido: text("texto_exibido").notNull(),
    versaoPolitica: text("versao_politica").notNull(),
    aceito: boolean("aceito").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    origem: text("origem"),
    // Revogacao e direito exercivel a qualquer momento (art. 18, IX). Nao
    // apagamos a linha original: gravamos a revogacao ao lado dela.
    revogadoEm: timestamp("revogado_em"),
    criadoEm: timestamp("criado_em").notNull().defaultNow(),
  },
  (t) => [index("consentimentos_lead_idx").on(t.leadId)],
);

/**
 * Trilha de acesso e alteracao (art. 46). Guarda os campos tocados, nunca o
 * registro inteiro: copiar o registro completo cria uma segunda copia integral
 * dos dados pessoais, fora do expurgo, o que piora a exposicao em vez de
 * melhorar.
 *
 * Precisa responder a pergunta que so importa num incidente: quem acessou o
 * que, em qual janela, e quantos titulares foram afetados.
 */
export const auditoria = pgTable(
  "auditoria",
  {
    id: serial("id").primaryKey(),
    corretoraId: integer("corretora_id"),
    autorId: text("autor_id"),
    autorEmail: text("autor_email"),
    acao: text("acao").notNull(),
    tabela: text("tabela").notNull(),
    registroId: text("registro_id"),
    camposTocados: jsonb("campos_tocados").$type<string[]>(),
    ip: text("ip"),
    criadoEm: timestamp("criado_em").notNull().defaultNow(),
  },
  (t) => [
    index("auditoria_criado_idx").on(t.criadoEm),
    index("auditoria_registro_idx").on(t.tabela, t.registroId),
  ],
);

/**
 * Pedido do titular (art. 18). Eliminacao nao acontece no clique: entra aqui,
 * e a mesma rotina de expurgo executa. A solicitacao e o log da execucao nunca
 * sao apagados, porque sao a prova de cumprimento e o art. 16, I autoriza a
 * conservacao.
 */
export const solicitacoesTitular = pgTable("solicitacoes_titular", {
  id: serial("id").primaryKey(),
  corretoraId: integer("corretora_id").notNull(),
  leadId: integer("lead_id"),
  titularEmail: text("titular_email"),
  titularTelefone: text("titular_telefone"),
  tipo: text("tipo")
    .$type<
      "acesso" | "eliminacao" | "portabilidade" | "correcao" | "revogacao"
    >()
    .notNull(),
  status: text("status")
    .$type<"aberta" | "em_andamento" | "concluida" | "recusada">()
    .notNull()
    .default("aberta"),
  prazo: timestamp("prazo"),
  observacao: text("observacao"),
  abertaEm: timestamp("aberta_em").notNull().defaultNow(),
  concluidaEm: timestamp("concluida_em"),
});
