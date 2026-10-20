# Base de referência de SEO

Material de produto: vale para qualquer projeto e **não cita cliente, projeto nem pessoa**.
A aplicação por cliente vive na pasta `seo/` do workspace dele, nunca aqui.

## O que tem aqui

| Arquivo | O que é | Como se mantém |
|---|---|---|
| `fundamentos-google.md` | o que a documentação oficial do Google afirma, com a URL de cada regra | revisto quando o Search Central publica mudança |
| `alegacoes-seo.md` | afirmações de mercado conferidas uma a uma contra fonte primária | cresce a cada afirmação nova trazida de vídeo, curso ou conversa |
| `ferramentas.md` | o que cada ferramenta oficial comprova e o que ela não comprova | revisto quando uma ferramenta muda |

## A regra que faz esta base valer algo

Afirmação sem fonte primária não entra como regra. Entra como **hipótese**, na lista de
*a comprovar* do `alegacoes-seo.md`, e fica lá até alguém achar a documentação que confirma
ou contradiz. É o mesmo princípio de `_memoria/alegacoes.md`: o que não tem prova não é dito
ao cliente como se tivesse.

Isso existe porque conteúdo de SEO é o campo com mais regra inventada por repetição. Vídeo,
curso e post de agência servem para **levantar hipótese**, não para fechar regra — inclusive
porque o Google muda e o material não é atualizado.

## Fontes primárias aceitas

- `developers.google.com/search` — documentação, políticas de spam, dados estruturados
- `developers.google.com/search/blog` e `/search/updates` — anúncio oficial, com data
- `developers.google.com/speed` — critérios do PageSpeed Insights
- Search Quality Rater Guidelines, em `guidelines.raterhub.com` — qualidade e E-E-A-T. O PDF
  "overview" hospedado em `services.google.com` está desatualizado; não usar
- `web.dev` e `developer.chrome.com` — Core Web Vitals e limiares
- `support.google.com/webmasters` — Ajuda do Search Console: é a única fonte oficial sobre o
  que cada relatório prova e o que ele não prova
- `support.google.com/business` — perfil da empresa no Google

Blog de agência e ferramenta paga (Moz, Ahrefs, Semrush e afins) são fonte **secundária**:
servem para hipótese e para benchmark de mercado, nunca como regra.

## Como usar nos projetos

1. `/seo` do BaseOS conduz o trabalho em 8 etapas e lê a memória do cliente.
2. Esta base responde "qual é a regra e onde está escrito".
3. A instrumentação (auditoria técnica, schema, sitemap, dados de volume) fica nas skills
   especializadas instaladas na máquina do operador — ver `ferramentas.md`.

Ordem de precedência quando houver conflito: documentação oficial do Google > medição no
projeto (Search Console, PageSpeed) > material de terceiro.
