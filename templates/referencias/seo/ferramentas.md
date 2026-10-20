# Ferramentas de SEO — o que cada uma prova, e o que não prova

A confusão mais cara em SEO é tratar saída de ferramenta como fato sobre o Google. Ferramenta
oficial mostra o que o Google viu; ferramenta de terceiro mostra estimativa própria. As duas
servem, para coisas diferentes.

## Oficiais do Google — provam o que o Google viu

| Ferramenta | Prova | **Não** prova |
|---|---|---|
| Search Console — Desempenho | consultas, cliques, impressões e posição média reais do site | causa da variação, nem volume de busca do mercado |
| Search Console — Inspeção de URL | se aquela URL está indexada, a canônica escolhida pelo Google e o que o rastreador leu | que a página vai ranquear |
| Search Console — Indexação de páginas | motivo declarado de cada exclusão (noindex, canônica alternativa, erro) | que corrigir o motivo garante indexação |
| Teste de resultados aprimorados | se o dado estruturado está **elegível** ao recurso visual | que o recurso vai aparecer na busca |
| PageSpeed Insights | medição de laboratório mais dado de campo de usuários reais, quando houver amostra | experiência de um usuário específico, nem causa de queda de tráfego |
| Relatório de Core Web Vitals | distribuição de campo por grupo de URLs | desempenho de uma URL isolada sem amostra suficiente |
| Perfil da empresa no Google | o que está publicado na ficha, avaliações e interações registradas | posição no mapa para cada usuário, que varia por localização |

Limiares e números oficiais ficam em `fundamentos-google.md`, cada um com a URL da fonte —
nunca de memória, porque mudam.

## De terceiro — estimativa, útil para hipótese e comparação

Volume de busca, dificuldade de palavra-chave, autoridade de domínio e perfil de backlink de
concorrente são **modelos proprietários**, não dado do Google. Valem para priorizar e para
comparar concorrentes com o mesmo critério. Não valem como prova para cliente, e número de
duas casas decimais sobre estimativa é falsa precisão.

## Instrumentação disponível na máquina do operador

- **`/seo` do BaseOS** — conduz o trabalho em oito etapas, lê a memória do cliente e decide o
  que fazer. É o método.
- **`claude-seo` (AgriciDaniel/claude-seo, MIT)** — 26 skills especializadas de execução:
  auditoria técnica, dados estruturados, sitemap, SEO local, briefing de conteúdo, integração
  com provedor de dados. É a instrumentação.

A divisão é deliberada: o método mora no produto e está em português, lendo o contexto do
negócio; a instrumentação é extensão opcional da máquina e pode ser trocada sem mexer no método.
Ferramenta externa que vire parte do contrato de entrega precisa de versão fixada e registro de
decisão — e, quando entra num workspace, de aprovação na política de ferramentas.

## Ordem de precedência quando as fontes discordam

1. Documentação oficial do Google.
2. Medição no próprio projeto (Search Console, PageSpeed, dado de campo).
3. Estimativa de ferramenta de terceiro.
4. Material de curso, vídeo ou blog — hipótese, nunca regra.
