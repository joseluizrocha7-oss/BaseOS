/**
 * Marca do painel, em um lugar so.
 *
 * Hoje o CRM atende uma corretora e leva a marca dela: quem abre isso todo dia
 * e a equipe da Audrey, e sistema com a marca do proprio negocio tem adesao
 * maior que sistema generico. Se um dia virar produto para outras corretoras,
 * trocar a marca passa a ser variavel de ambiente, nao busca e substituicao no
 * codigo.
 */
export const MARCA = {
  /** Parte em peso normal do logotipo. */
  nome: process.env.NEXT_PUBLIC_MARCA_NOME ?? "ABR",
  /** Parte destacada em cor. */
  nomeDestaque: process.env.NEXT_PUBLIC_MARCA_DESTAQUE ?? "CORRETORA",
  /** Linha fina sob o logotipo. */
  assinatura: process.env.NEXT_PUBLIC_MARCA_ASSINATURA ?? "Seguros e Saúde",
  /** Titulo da aba do navegador. */
  titulo:
    process.env.NEXT_PUBLIC_MARCA_TITULO ?? "ABR Corretora | Painel de Leads",
  descricao:
    process.env.NEXT_PUBLIC_MARCA_DESCRICAO ??
    "Painel de leads, funil de vendas, comissões e renovações da ABR Corretora.",
} as const;
