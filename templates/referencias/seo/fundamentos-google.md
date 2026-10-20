# Fundamentos de SEO do Google: o que a documentação oficial afirma

> **Fonte primária.** Tudo aqui vem de documentação oficial do Google, consultada em **19/10/2026**.
> Cada regra termina com a URL de onde saiu. Afirmação sem URL não entra; dúvida entre duas versões vai para a seção 4.
> Texto parafraseado, sem transcrição. Material de produto: não cita cliente, projeto nem pessoa.

**Escopo das fontes.** Search Central (`developers.google.com/search`, inclusive o blog com data), Search Quality Rater
Guidelines (PDF oficial, versão de 11/09/2025), `web.dev`, `developer.chrome.com` e `support.google.com/business`.
Duas exceções, ambas documentação oficial do Google fora dessa lista literal: a Ajuda do Search Console
(`support.google.com/webmasters`) e a documentação do PageSpeed Insights (`developers.google.com/speed`). Entram na
seção 5 e em poucas linhas das seções 3 e 4. Política estrita de domínios: tratar essas linhas como "sem fonte no escopo".

**Sobre datas.** A documentação muda. Onde a página informa data de atualização, ela aparece entre parênteses. Páginas da
Ajuda do Search Console e do Perfil da Empresa não exibem data: valem pela consulta de 19/10/2026.

---

## 2. O que o Google afirma

### 2.1 Conteúdo e qualidade

- Os sistemas do Google buscam premiar conteúdo útil e confiável, feito para pessoas, e não para manipular ranking (https://developers.google.com/search/docs/fundamentals/creating-helpful-content, atualizada em 05/10/2026).
- Escrever para bater uma contagem de palavras que se acredita preferida pelo Google é tratado como sinal de conteúdo feito para buscador; o Google diz não ter contagem preferida (https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- A autoavaliação sugerida é "Quem, Como e Por quê": quem criou, como foi produzido (inclusive automação ou IA) e por que existe (https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- E-E-A-T (experiência, especialização, autoridade, confiança) não é fator de ranqueamento específico; o Google diz usar um conjunto de sinais que identificam bom E-E-A-T (https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Confiança é o elemento mais importante do E-E-A-T; os demais contribuem para ela, e a página não precisa demonstrar todos (https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Temas de saúde, finanças, segurança e bem-estar social (YMYL) recebem mais peso desses sinais (https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Nas diretrizes dos avaliadores, a confiança é o membro central do E-E-A-T: página não confiável tem E-E-A-T baixo mesmo que o autor pareça experiente (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 3.4, p. 26-27).
- O avaliador forma o juízo de E-E-A-T por três vias: o que o site diz de si (página Sobre), o que terceiros independentes dizem dele e o que está visível na própria página (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 3.4, p. 27).
- Conflito de interesse reduz a confiança: "avaliação" escrita pelo fabricante ou por influenciador pago vale menos que a de quem usou o produto (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 3.4, p. 26-27).
- YMYL são temas que podem afetar saúde, estabilidade financeira, segurança ou bem-estar da sociedade; as categorias são Saúde ou Segurança, Segurança Financeira, Governo/Cívica/Sociedade e Outros (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 2.3, p. 11).
- A maioria dos temas não é YMYL, e a classificação é um espectro (claramente YMYL, talvez, improvável), não um interruptor (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 2.3, p. 11-12).
- Em tema YMYL, relato de experiência própria pode ter E-E-A-T alto se for seguro e coerente com o consenso de especialistas; orientação técnica (tratamento, investimento, regra eleitoral) deve vir de especialista (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 3.4.1, p. 28).
- Nenhuma nota individual de avaliador muda a posição de uma página; as notas servem para medir e melhorar os sistemas de busca (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 0.1, p. 6).
- A escala de qualidade de página vai de Lowest a Highest; Lowest é obrigatória quando a página tem propósito danoso ou enganoso, ou existe para beneficiar o dono sem tentar beneficiar o visitante (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 4.0, p. 29).
- Conteúdo em escala, sem originalidade nem edição, recebe Lowest independentemente do método de criação, inclusive IA generativa (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 4.6.5, p. 42).
- Copiar, parafrasear ou republicar quase todo o conteúdo principal com pouco esforço e nenhum valor agregado também é Lowest; usar IA, por si só, não define o nível de esforço (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 4.6.6, p. 42-43).
- IA generativa é permitida; gerar muitas páginas sem valor para o usuário pode violar a política de abuso de conteúdo em escala (https://developers.google.com/search/docs/fundamentals/using-gen-ai-content, atualizada em 01/10/2026).
- Todo texto gerado por IA deve ser revisado antes de publicar, inclusive title, meta description, dados estruturados e texto alternativo (https://developers.google.com/search/docs/fundamentals/using-gen-ai-content).
- Informar como o conteúdo foi produzido é recomendado quando o leitor razoavelmente se perguntaria isso; autor ou credencial fictícia, inclusive com foto gerada por IA, é enganoso (https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Data de publicação e de atualização devem aparecer na página e, quando marcadas, coincidir com os dados estruturados (`datePublished`, `dateModified`); a data deve descrever a página, não um evento citado nela (https://developers.google.com/search/docs/appearance/publication-dates, atualizada em 10/12/2025).
- O sistema de frescor favorece conteúdo recente só nas consultas em que isso faz sentido (https://developers.google.com/search/docs/appearance/ranking-systems-guide, atualizada em 10/12/2025).
- O sistema de conteúdo útil virou parte dos sistemas centrais em março de 2024; o ranqueamento atua sobretudo por página, mas sinais do site inteiro também contam (https://developers.google.com/search/docs/appearance/ranking-systems-guide).
- Core updates são mudanças amplas que ocorrem algumas vezes por ano e não miram sites específicos (https://developers.google.com/search/docs/appearance/core-updates, atualizada em 10/12/2025).
- Após uma queda, esperar o fim do lançamento e ao menos uma semana antes de analisar o Search Console; queda pequena não pede ação drástica; não há correção pontual (https://developers.google.com/search/docs/appearance/core-updates).
- A recuperação pode levar meses e, às vezes, só ocorre na atualização central seguinte; não há garantia (https://developers.google.com/search/docs/appearance/core-updates).

### 2.2 Rastreamento e indexação

- O Search Essentials reúne três pilares: requisitos técnicos, políticas de spam e boas práticas; cumprir todos não garante rastreamento, indexação nem exibição (https://developers.google.com/search/docs/essentials, atualizada em 10/12/2025).
- Requisitos técnicos mínimos: Googlebot não bloqueado, página que responde HTTP 200 e conteúdo indexável (formato suportado, sem violar spam) (https://developers.google.com/search/docs/essentials/technical, atualizada em 18/12/2025).
- O robots.txt orienta o rastreamento; não remove página do Google, e URL bloqueada pode aparecer nos resultados sem descrição (https://developers.google.com/search/docs/crawling-indexing/robots/intro).
- Para manter uma página fora do Google, usar `noindex` (meta ou cabeçalho), senha no servidor ou remoção (https://developers.google.com/search/docs/crawling-indexing/robots/intro).
- O Google não aceita `noindex` dentro do robots.txt (https://developers.google.com/search/docs/crawling-indexing/block-indexing).
- Para o `noindex` valer, a página não pode estar bloqueada no robots.txt, senão o Googlebot nunca lê a diretiva (https://developers.google.com/search/docs/crawling-indexing/block-indexing).
- Depois de `noindex`, a página pode seguir nos resultados até o próximo rastreamento, que pode levar meses em páginas menos importantes (https://developers.google.com/search/docs/crawling-indexing/block-indexing).
- O robots.txt fica na raiz do host e vale só para o host, protocolo e porta em que está; aceita `user-agent`, `allow`, `disallow` e `sitemap`; `crawl-delay` não é suportado (https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt, atualizada em 31/08/2026).
- Entre regras conflitantes, vale a de caminho mais longo; em empate, a menos restritiva (https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt).
- robots.txt com 4xx (exceto 429) equivale a arquivo ausente; com 5xx, o rastreamento pausa e o Google usa a última cópia válida em cache por até 30 dias (https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt).
- Bloquear CSS, JS e imagens só é seguro se a página continuar compreensível sem eles (https://developers.google.com/search/docs/crawling-indexing/robots/intro).
- Diretivas de robots válidas: `noindex`, `nofollow`, `none`, `nosnippet`, `max-snippet`, `max-image-preview`, `max-video-preview`, `notranslate`, `noimageindex`, `unavailable_after`, `indexifembedded`; `noarchive`, `nocache` e `nositelinkssearchbox` são ignoradas (https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag, atualizada em 24/03/2026).
- Com diretivas em conflito, prevalece a mais restritiva; `X-Robots-Tag` é o caminho para PDF, imagem e demais arquivos não HTML (https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
- O sitemap ajuda na descoberta de URLs e não garante rastreamento nem indexação (https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview, atualizada em 10/12/2025).
- Sitemap pode ser dispensável em site pequeno (cerca de 500 páginas ou menos de interesse para a busca) e bem interligado (https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview).
- Formatos aceitos: XML, RSS 2.0, Atom 1.0, mRSS e texto simples; UTF-8; URLs absolutas (https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap, atualizada em 08/07/2026).
- `lastmod` é usado se for consistentemente verdadeiro e refletir mudança relevante; `priority` e `changefreq` são ignorados (https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
- O endpoint de ping de sitemap foi desativado; o envio é pelo Search Console, pela API ou pela linha `Sitemap:` no robots.txt (https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping, 26/06/2023).
- Redirecionamento 301 ou 308 e `rel="canonical"` são sinais fortes de canonicalização; o sitemap é sinal fraco (https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls, atualizada em 10/07/2026).
- Canônica correta: URL absoluta, autorreferente na página canônica, sem sinais contraditórios e sem usar robots.txt ou `noindex` para escolher a versão (https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Duplicação interna não gera ação manual; copiar conteúdo de terceiros é tratado de outra forma (https://developers.google.com/search/docs/fundamentals/seo-starter-guide, atualizada em 10/12/2025).
- Códigos 301 e 308 são permanentes e o destino vira a URL exibida; 302, 303 e 307 são temporários e mantêm a origem (https://developers.google.com/search/docs/crawling-indexing/301-redirects, atualizada em 14/04/2026).
- Redirecionamento por JavaScript pode não ser visto se a renderização falhar; preferir redirecionamento no servidor (https://developers.google.com/search/docs/crawling-indexing/301-redirects).
- Erros 4xx tiram a URL do índice com o tempo; 404 e 410 recebem o mesmo tratamento; 429 conta como erro de servidor; soft 404 é resposta 2xx com conteúdo de erro (https://developers.google.com/search/docs/crawling-indexing/http-network-errors, atualizada em 04/02/2026).
- Link rastreável é `<a href>` com URL resolvível; `onclick` sem `href`, `<span href>` e `routerLink` não são confiáveis (https://developers.google.com/search/docs/crawling-indexing/links-crawlable, atualizada em 10/12/2025).
- Âncora deve ser descritiva e específica; toda página importante precisa receber ao menos um link interno de outra página do site (https://developers.google.com/search/docs/crawling-indexing/links-crawlable).
- Em imagem usada como link, o `alt` faz papel de âncora (https://developers.google.com/search/docs/crawling-indexing/links-crawlable).
- Links de saída pagos levam `rel="sponsored"` (ou `nofollow`); conteúdo de usuário leva `ugc` (https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links, atualizada em 10/12/2025).
- O Google processa JavaScript em três fases (rastrear, renderizar, indexar) com Chromium atualizado; página bloqueada no robots.txt não tem o JS renderizado (https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics, atualizada em 04/03/2026).
- Em SPA, usar History API e links reais, não fragmento `#`; canônica no HTML ou, se por JS, idêntica à do HTML (https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
- SSR e pré-renderização seguem recomendados; `noindex` no HTML original pode impedir a renderização, então não depender de JS para removê-lo (https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
- O Google não usa `rel="prev"` e `rel="next"`; cada página paginada precisa de URL própria e link `<a href>`, e não deve apontar a canônica para a primeira página (https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading, atualizada em 10/12/2025).
- "Carregar mais" e rolagem infinita só expõem URLs que existam em `href`; o Google não clica em botão (https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading).
- URLs: separar palavras com hífen, padronizar minúsculas, remover parâmetros que não mudam o conteúdo (https://developers.google.com/search/docs/crawling-indexing/url-structure, atualizada em 10/12/2025).
- O Googlebot lê só os primeiros 2 MB de cada arquivo suportado (cada JS e CSS conta à parte); o excedente é ignorado (https://developers.google.com/search/docs/crawling-indexing/googlebot, atualizada em 03/02/2026).
- O guia de orçamento de rastreamento é para sites com mais de 1 milhão de páginas (mudança semanal) ou mais de 10 mil (mudança diária); site pequeno mantém sitemap atualizado e acompanha a indexação (https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget, atualizada em 22/07/2026).
- Pedir rastreamento (Inspeção de URL ou sitemap) leva de dias a semanas; repetir o pedido não acelera e não garante indexação (https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl, atualizada em 10/12/2025).

### 2.3 Estrutura, snippets e dados estruturados

- O title link é montado a partir de várias fontes (`<title>`, título visível, `<h1>`, `og:title`, âncoras) e o Google pode reescrevê-lo; não há limite oficial de caracteres, só truncamento por largura (https://developers.google.com/search/docs/appearance/title-link, atualizada em 10/12/2025).
- Cada página deve ter `<title>` próprio; repetir palavra-chave no título é tratado como keyword stuffing (https://developers.google.com/search/docs/appearance/title-link).
- O snippet é gerado do conteúdo da página; a meta description é usada só quando descreve a página melhor que o texto; não há limite oficial de caracteres (https://developers.google.com/search/docs/appearance/snippet, atualizada em 20/04/2026).
- Controles de snippet: `nosnippet`, `max-snippet` e o atributo `data-nosnippet` (https://developers.google.com/search/docs/appearance/snippet).
- O Google não usa a meta tag `keywords`; texto alternativo de imagem deve ser curto e descrever a relação da imagem com a página (https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
- JSON-LD é o formato recomendado; Microdata e RDFa também são aceitos (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data, atualizada em 10/12/2025).
- Dados estruturados habilitam resultado aprimorado, mas não garantem exibição; a página não os apresenta como fator de ranqueamento (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).
- Marcar só o que o usuário vê na página; poucas propriedades completas e corretas valem mais que muitas incompletas (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).
- Marcação enganosa, irrelevante ou de conteúdo invisível pode gerar ação manual que remove a elegibilidade a resultados aprimorados, sem alterar o ranqueamento da busca web (https://developers.google.com/search/docs/appearance/structured-data/sd-policies, atualizada em 10/07/2026).
- Tipos da galeria atual, com resultado aprimorado: Article, Breadcrumb, Course list, Discussion forum, Education Q&A, Employer aggregate rating, Event, Image metadata, Job posting, Local business, Math solver, Movie, Organization, Product, Profile page, Q&A, Recipe, Review snippet, Software app, Vacation rental, Video (https://developers.google.com/search/docs/appearance/structured-data/search-gallery, atualizada em 16/10/2026).
- Na mesma galeria, Carousel é restrito (combinado com Recipe, Course list, Restaurant ou Movie), Speakable e Paywalled content são restritos a notícias, e Dataset vale só para o Dataset Search (https://developers.google.com/search/docs/appearance/structured-data/search-gallery).
- Review snippet: `LocalBusiness` ou `Organization` que controla as próprias avaliações não é elegível a estrelas; a avaliação marcada precisa estar visível na página (https://developers.google.com/search/docs/appearance/structured-data/review-snippet, atualizada em 08/09/2026).
- Local business: `name` e `address` são obrigatórios (https://developers.google.com/search/docs/appearance/structured-data/local-business, atualizada em 08/09/2026).
- HowTo: limitado ao desktop em 08/08/2023 e descontinuado em setembro de 2023; FAQ: restrito a sites governamentais e de saúde desde agosto de 2023 (https://developers.google.com/search/blog/2023/08/howto-faq-changes).
- FAQ: o aviso de descontinuação informa que o resultado deixou de aparecer em 07/05/2026 e a documentação foi removida em 15/06/2026 (https://developers.google.com/search/updates).
- Em 12/06/2025 o Google anunciou o fim de sete tipos (Book Actions, Course Info, Claim Review, Estimated Salary, Learning Video, Special Announcement, Vehicle Listing), sem efeito no ranqueamento (https://developers.google.com/search/blog/2025/06/simplifying-search-results).
- Em 05/11/2025 o Google anunciou nova rodada de simplificação com remoção gradual a partir de janeiro de 2026, sem nomear os recursos no texto do post (https://developers.google.com/search/blog/2025/11/update-on-our-efforts).
- Em 06/01/2026 saiu a documentação de "practice problem", que não aparece mais nos resultados (https://developers.google.com/search/updates).

### 2.4 Desempenho (Core Web Vitals)

- Os Core Web Vitals são LCP (carregamento), INP (responsividade) e CLS (estabilidade visual); o INP substituiu o FID em 12/03/2024 (https://web.dev/articles/vitals, atualizada em 31/10/2024; https://web.dev/blog/inp-cwv-march-12).
- A avaliação usa o percentil 75 dos carregamentos reais, separado entre mobile e desktop (https://web.dev/articles/vitals).
- Limiares de LCP, INP e CLS: ver tabela da seção 3 (https://web.dev/articles/lcp; https://web.dev/articles/inp; https://web.dev/articles/cls).
- O Google recomenda bons Core Web Vitals por estarem alinhados ao que os sistemas centrais buscam premiar; a página não informa o peso frente à relevância do conteúdo (https://developers.google.com/search/docs/appearance/core-web-vitals, atualizada em 10/12/2025).
- Não existe um sinal único de experiência de página; os Core Web Vitals são o aspecto que a página diz ser usado pelos sistemas de ranqueamento, e nota alta não garante topo (https://developers.google.com/search/docs/appearance/page-experience, atualizada em 22/09/2026).
- HTTPS, uso em celular e intersticiais intrusivos aparecem como itens de autoavaliação, não como elevação direta de posição (https://developers.google.com/search/docs/appearance/page-experience).
- Dados de campo decidem onde agir; dados de laboratório servem para depurar e testar antes de publicar (https://web.dev/articles/lab-and-field-data-differences, atualizada em 18/07/2022).

### 2.5 Mobile

- O Google indexa e ranqueia pela versão mobile, rastreada com o agente de smartphone (https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing, atualizada em 10/12/2025).
- Design responsivo é a configuração recomendada, por ser a mais simples de manter (https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing).
- A versão mobile deve ter o mesmo conteúdo principal, títulos, metadados, dados estruturados e texto alternativo da versão desktop (https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing).
- Não bloquear no robots.txt os recursos que a versão mobile usa, e manter as mesmas regras de robots nas duas versões (https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing).
- Conteúdo principal que só carrega após interação (rolar, clicar, digitar) não é carregado pelo Google (https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing).
- Os últimos sites rastreados como desktop migraram para o smartphone após 05/07/2024; conteúdo totalmente inacessível em celular deixa de ser indexável (https://developers.google.com/search/blog/2024/06/mobile-indexing-vlast-final-final.doc, 03/06/2024).
- O Teste de Compatibilidade com Dispositivos Móveis e o relatório de usabilidade móvel foram desativados em 01/12/2023 (https://developers.google.com/search/blog/2016/05/a-new-mobile-friendly-testing-tool); o Google indica o Lighthouse para checar uso em celular (https://developers.google.com/search/docs/fundamentals/get-on-google, atualizada em 10/12/2025).

### 2.6 Internacional (hreflang)

- `hreflang` indica versões de idioma ou região da mesma página; os três métodos (tag `<link>`, cabeçalho HTTP, sitemap) são equivalentes e misturar não traz ganho (https://developers.google.com/search/docs/specialty/international/localized-versions, atualizada em 21/09/2026).
- Cada versão lista a si mesma e todas as outras; a anotação precisa ser bidirecional ou pode ser ignorada; URLs totalmente qualificadas (https://developers.google.com/search/docs/specialty/international/localized-versions).
- Idioma em ISO 639-1, região em ISO 3166-1 alpha-2; região sozinha não é válida; `x-default` cobre usuários sem correspondência (https://developers.google.com/search/docs/specialty/international/localized-versions).
- O Google não usa `hreflang` nem o atributo `lang` do HTML para detectar o idioma da página (https://developers.google.com/search/docs/specialty/international/localized-versions).
- Página com só o menu traduzido e conteúdo principal no mesmo idioma pode ser tratada como duplicada (https://developers.google.com/search/docs/specialty/international/localized-versions).
- Estruturas de URL: ccTLD (sinal claro de país, caro), subdomínio e subdiretório (simples de manter); parâmetro de URL é "não recomendado" (https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites, atualizada em 10/12/2025).
- Evitar redirecionar automaticamente por idioma ou localização presumida; oferecer links para as outras versões (https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).
- Metatags de localização como `geo.position` são ignoradas; o IP do servidor é um sinal, mas CDN pode mascará-lo (https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).

### 2.7 Local (Perfil da Empresa no Google)

- O ranking local combina relevância, distância e proeminência; não há como pedir nem pagar por posição melhor (https://support.google.com/business/answer/7091).
- Proeminência considera, entre outros, a quantidade de sites que apontam para o negócio e o número e a nota das avaliações (https://support.google.com/business/answer/7091).
- Elegível: negócio com local físico que recebe clientes, ou prestador que atende no endereço do cliente; escritório virtual não é elegível (https://support.google.com/business/answer/3038177).
- O nome deve ser o real, como na fachada e na papelaria; sem slogan, serviço, horário, telefone, URL ou referência de localização; nome com excesso pode levar à suspensão (https://support.google.com/business/answer/3038177).
- Endereço físico real e preciso; caixa postal não vale; um perfil por localização (https://support.google.com/business/answer/3038177).
- Sem fachada com placa, o perfil usa área de atendimento e oculta o endereço; como regra geral, a área não passa de cerca de 2 horas de deslocamento da base (https://support.google.com/business/answer/3038177).
- Categorias: o menor número possível, as mais específicas, descrevendo o que o negócio é e não uma lista de serviços (https://support.google.com/business/answer/3038177).
- A verificação oferece só os métodos que o Google liberar para aquele perfil (telefone ou SMS, e-mail, vídeo, cartão postal); a análise leva até 5 dias úteis (https://support.google.com/business/answer/7107242).
- No cartão postal, o código de 5 dígitos costuma chegar em até 14 dias e vale por 30; não editar nome, endereço ou categoria enquanto espera (https://support.google.com/business/answer/7107242).
- Pedir avaliação é permitido (link ou QR code); oferecer desconto ou brinde em troca de avaliação é proibido (https://support.google.com/business/answer/3474122).
- Responder avaliações é recomendado, de forma específica e sem expor dado privado do cliente (https://support.google.com/business/answer/3474122).
- Negócio local deve reivindicar o Perfil da Empresa (https://developers.google.com/search/docs/fundamentals/get-on-google).

### 2.8 Spam (violações explícitas)

As políticas abaixo são do documento https://developers.google.com/search/docs/essentials/spam-policies (reputação de site atualizada em 28/08/2026, segundo o registro de mudanças).

- Cloaking: mostrar conteúdo diferente a buscador e a usuário para manipular ranking (https://developers.google.com/search/docs/essentials/spam-policies).
- Páginas-porta (doorway): páginas feitas para ranquear consultas parecidas e levar a um intermediário pouco útil (https://developers.google.com/search/docs/essentials/spam-policies).
- Abuso de domínio expirado: reaproveitar domínio vencido com conteúdo de pouco valor para herdar ranking (https://developers.google.com/search/docs/essentials/spam-policies).
- Conteúdo invadido (hacked): material inserido sem permissão por falha de segurança (https://developers.google.com/search/docs/essentials/spam-policies).
- Texto e links ocultos do visitante; abas, sliders e tooltips não são violação (https://developers.google.com/search/docs/essentials/spam-policies).
- Keyword stuffing: repetição artificial de termos, números ou listas de cidades fora de contexto (https://developers.google.com/search/docs/essentials/spam-policies).
- Spam de links: comprar ou vender link para ranking, troca excessiva, links automatizados; link pago é aceitável se qualificado (https://developers.google.com/search/docs/essentials/spam-policies).
- Tráfego gerado por máquina: consultas automatizadas ao Google sem permissão (https://developers.google.com/search/docs/essentials/spam-policies).
- Práticas maliciosas: malware, software indesejado e, desde 13/04/2026 com seção própria, sequestro do botão voltar (https://developers.google.com/search/updates).
- Funcionalidade enganosa: prometer uma função que o site não entrega (https://developers.google.com/search/docs/essentials/spam-policies).
- Abuso de conteúdo em escala: muitas páginas de pouco valor, qualquer que seja o método, inclusive IA (https://developers.google.com/search/docs/essentials/spam-policies).
- Scraping: republicar conteúdo alheio com pouca ou nenhuma agregação, mesmo com pequenas alterações (https://developers.google.com/search/docs/essentials/spam-policies).
- Redirecionamento enganoso: levar usuário e buscador a destinos diferentes (https://developers.google.com/search/docs/essentials/spam-policies).
- Abuso de reputação de site: publicar conteúdo de terceiros em site de boa reputação principalmente para aproveitar seus sinais (https://developers.google.com/search/docs/essentials/spam-policies).
- Afiliação rasa: página de afiliado com descrição copiada do lojista e nada de próprio (https://developers.google.com/search/docs/essentials/spam-policies).
- Spam de usuário: spam inserido por visitantes em comentários, fóruns e uploads (https://developers.google.com/search/docs/essentials/spam-policies).
- A detecção combina sistemas automatizados e revisão humana, que pode resultar em ação manual notificada no Search Console, com pedido de reconsideração (https://developers.google.com/search/docs/essentials/spam-policies).
- Desde 14/04/2026, denúncias de spam podem embasar ação manual; em 15/05/2026 a página esclareceu que as políticas valem também para respostas de IA generativa (https://developers.google.com/search/updates).

### 2.9 Recursos de IA do Google (AI Overviews e AI Mode)

- Para aparecer, a página precisa estar indexada e elegível a snippet; não há requisito técnico adicional nem marcação especial (https://developers.google.com/search/docs/appearance/ai-features, atualizada em 10/12/2025).
- `llms.txt`, "chunking", reescrita específica para IA e schema.org dedicado não são necessários; dados estruturados seguem úteis para resultados aprimorados (https://developers.google.com/search/docs/fundamentals/ai-optimization-guide, atualizada em 10/07/2026).
- Controles do publicador: `nosnippet`, `data-nosnippet`, `max-snippet` e `noindex`; `Google-Extended` limita o uso em treino e fundamentação de outros sistemas de IA (https://developers.google.com/search/docs/appearance/ai-features).
- O tráfego dessas superfícies entra no relatório de desempenho do Search Console, no tipo de pesquisa Web (https://developers.google.com/search/docs/appearance/ai-features).

---

## 3. Números e limiares (só valores com fonte oficial)

| Item | Valor | Fonte |
|---|---|---|
| LCP | bom até 2,5 s; ruim acima de 4,0 s | https://web.dev/articles/lcp |
| INP | bom até 200 ms; ruim acima de 500 ms | https://web.dev/articles/inp |
| CLS | bom até 0,1; ruim acima de 0,25 | https://web.dev/articles/cls |
| Percentil de avaliação dos Core Web Vitals | 75, mobile e desktop separados | https://web.dev/articles/vitals |
| Janela de dados de campo (PSI, CrUX, Search Console) | 28 dias | https://web.dev/articles/vitals-tools |
| Aprovação no PSI | três métricas no "bom" no p75; sem dados de INP suficientes, vale LCP e CLS | https://developers.google.com/speed/docs/insights/v5/about |
| URLs por sitemap | 50.000 | https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap |
| Tamanho de sitemap | 50 MB descompactado | https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap |
| Sitemaps por arquivo de índice | 50.000 | https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps |
| Índices de sitemap por site no Search Console | 500 | https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps |
| Site em que sitemap pode ser dispensável | cerca de 500 páginas de interesse ou menos | https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview |
| Tamanho do robots.txt processado | 500 KiB | https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt |
| Cache do robots.txt | geralmente até 24 h | https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt |
| robots.txt com 5xx | pausa de 12 h; cópia em cache por até 30 dias | https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt |
| Redirecionamentos seguidos no robots.txt | até 5 | https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt |
| Redirecionamentos seguidos pelos rastreadores em geral | até 10, por padrão | https://developers.google.com/search/docs/crawling-indexing/http-network-errors |
| Tamanho lido pelo Googlebot por arquivo suportado | 2 MB (PDF: 64 MB) | https://developers.google.com/search/docs/crawling-indexing/googlebot |
| Limite de caracteres de title e de meta description | não há limite oficial | https://developers.google.com/search/docs/appearance/title-link e https://developers.google.com/search/docs/appearance/snippet |
| Prazo para uma mudança de SEO aparecer | de horas a vários meses; aguardar algumas semanas antes de avaliar | https://developers.google.com/search/docs/fundamentals/seo-starter-guide |
| Prazo de recrawl pedido | dias a semanas | https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl |
| Efeito de `noindex` em página pouco importante | pode levar meses | https://developers.google.com/search/docs/crawling-indexing/block-indexing |
| Análise após core update | esperar ao menos 1 semana depois do fim do lançamento | https://developers.google.com/search/docs/appearance/core-updates |
| Frequência de core updates | algumas vezes por ano | https://developers.google.com/search/docs/appearance/core-updates |
| Guia de orçamento de rastreamento | acima de 1 milhão de páginas (semanal) ou 10 mil (diária) | https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget |
| Janela de desempenho no Search Console | filtro de 16 meses | https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops |
| Linhas exportáveis do desempenho | interface: 1.000; API: 50.000 por dia, por site e por tipo de pesquisa | https://developers.google.com/search/blog/2022/10/performance-data-deep-dive |
| Exemplos listados no relatório de indexação | até 1.000 | https://support.google.com/webmasters/answer/7440203 |
| Remoção temporária de URL | cerca de 6 meses | https://developers.google.com/search/docs/monitor-debug/search-console-start |
| `geo` e `priceRange` em LocalBusiness | `geo` com 5 casas decimais ou mais; `priceRange` com menos de 100 caracteres | https://developers.google.com/search/docs/appearance/structured-data/local-business |
| Cartão postal do Perfil da Empresa | chega em até 14 dias; código de 5 dígitos vale 30 dias | https://support.google.com/business/answer/7107242 |
| Revisão da verificação do Perfil da Empresa | até 5 dias úteis | https://support.google.com/business/answer/7107242 |
| Área de atendimento (regra geral) | cerca de 2 horas de deslocamento da base | https://support.google.com/business/answer/3038177 |
| INP vira Core Web Vital | 12/03/2024 | https://web.dev/blog/inp-cwv-march-12 |
| Fim da exibição do resultado de FAQ | 07/05/2026 | https://developers.google.com/search/updates |
| Migração dos últimos sites para mobile-first | após 05/07/2024 | https://developers.google.com/search/blog/2024/06/mobile-indexing-vlast-final-final.doc |
| Versão das diretrizes dos avaliadores consultada | 11/09/2025 | https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf |

---

## 4. Mitos e afirmações sem fonte oficial

### 4.1 Circula como regra e a documentação diz outra coisa

- **Número mágico de palavras.** O Google afirma não ter contagem preferida e diz que o tamanho não determina o ranking (https://developers.google.com/search/docs/fundamentals/creating-helpful-content; https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
- **Densidade ideal de palavra-chave.** A documentação não fixa percentual nenhum; define keyword stuffing como repetição artificial e a trata como violação de spam (https://developers.google.com/search/docs/essentials/spam-policies).
- **Prazo fixo de resultado (30, 60, 90 dias).** O guia diz que mudança pode valer em horas ou levar vários meses, e manda esperar semanas antes de avaliar (https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
- **Meta keywords ajudam.** O Google Search não usa a meta tag `keywords` (https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
- **Title de 60 e meta description de 155 caracteres.** Não há limite oficial; o corte depende da largura do dispositivo (https://developers.google.com/search/docs/appearance/title-link; https://developers.google.com/search/docs/appearance/snippet).
- **Meta description é fator de ranqueamento.** A página a trata como fonte possível do snippet, e o Google pode ignorá-la e montar o trecho do conteúdo (https://developers.google.com/search/docs/appearance/snippet).
- **E-E-A-T é uma nota que se otimiza.** O Google diz que não é fator de ranqueamento específico e que confiança é o elemento central (https://developers.google.com/search/docs/fundamentals/creating-helpful-content; https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 3.4).
- **Avaliadores de qualidade rebaixam o seu site.** As diretrizes dizem que nenhuma nota individual move uma página (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 0.1, p. 6).
- **Conteúdo duplicado gera penalidade.** O guia diz que repetir a mesma página em várias URLs não gera ação manual, embora seja ineficiente; copiar conteúdo alheio é outro caso (https://developers.google.com/search/docs/fundamentals/seo-starter-guide). Post de 2008 no mesmo sentido (https://developers.google.com/search/blog/2008/09/demystifying-duplicate-content-penalty).
- **Ordem e número de H1 a H6 afetam o ranking.** O guia diz que a hierarquia ajuda leitores de tela e que não importa para a Pesquisa (https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
- **Subdomínio vs. subpasta, TLD e palavra-chave no domínio.** O guia diz que o Google não prefere estrutura, que TLD só pesa em segmentação por país e que palavra no domínio ou na URL tem pouco efeito (https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
- **Bloquear no robots.txt tira a página do Google.** O robots.txt controla rastreamento; a URL pode ser indexada sem descrição (https://developers.google.com/search/docs/crawling-indexing/robots/intro).
- **`noindex` no robots.txt funciona.** Não é aceito; e `noindex` não é lido em página bloqueada (https://developers.google.com/search/docs/crawling-indexing/block-indexing).
- **Sitemap garante indexação; `priority` e `changefreq` orientam o Google.** Não garante, e os dois elementos são ignorados (https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview; https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping).
- **Pedir indexação várias vezes acelera.** Pedidos repetidos não aceleram e há cota diária (https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).
- **`rel="prev"` e `rel="next"` ligam páginas paginadas.** O Google não os usa (https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading).
- **`hreflang` ou `lang` definem o idioma para o Google.** O Google detecta o idioma por conta própria e não usa nenhum dos dois para isso (https://developers.google.com/search/docs/specialty/international/localized-versions).
- **Marcação FAQ ou HowTo ocupa espaço na página de resultados.** HowTo foi descontinuado em 2023; FAQ deixou de aparecer em 07/05/2026 (https://developers.google.com/search/blog/2023/08/howto-faq-changes; https://developers.google.com/search/updates).
- **Dados estruturados melhoram o ranking.** A documentação apresenta-os como elegibilidade a resultado aprimorado, sem garantia de exibição (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).
- **Conteúdo de IA é penalizado por ser de IA.** O Google permite IA; o problema é volume sem valor e abuso em escala (https://developers.google.com/search/docs/fundamentals/using-gen-ai-content; https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf, seção 4.6.6, p. 43).
- **Para AI Overviews é preciso `llms.txt`, "chunking" ou schema especial.** O Google diz que não e que a Pesquisa não usa `llms.txt` (https://developers.google.com/search/docs/fundamentals/ai-optimization-guide; https://developers.google.com/search/docs/appearance/ai-features).
- **Core Web Vitals decidem tudo (ou não valem nada).** Não há sinal único de experiência; os três são o aspecto que a página diz ser usado, e nota alta não garante topo (https://developers.google.com/search/docs/appearance/page-experience).
- **Conteúdo em abas ou acordeões é texto oculto e vira spam.** A política de spam diz que abas, sliders e tooltips não são violação (https://developers.google.com/search/docs/essentials/spam-policies).
- **Dá para pagar por posição no mapa local.** O Google afirma que não há como pedir nem pagar por ranking local melhor (https://support.google.com/business/answer/7091).
- **Palavra-chave e serviços no nome do perfil melhoram a posição.** As diretrizes pedem o nome real e dizem que informação desnecessária no nome pode causar suspensão (https://support.google.com/business/answer/3038177).
- **Desconto ou brinde por avaliação é prática comum e tolerada.** O Google a classifica como proibida (https://support.google.com/business/answer/3474122).

### 4.2 Sem fonte oficial localizada (não tratar como regra)

- **Taxa de rejeição, tempo na página e CTR como fatores de ranqueamento.** A lista de sistemas de ranqueamento ativos não os inclui (https://developers.google.com/search/docs/appearance/ranking-systems-guide). Ausência numa lista não prova inexistência; fica como hipótese.
- **Domain Authority, Domain Rating e similares.** São métricas de terceiros; o guia de IA manda desconfiar de ferramenta que alega usar métrica interna do Google e não cita nenhum índice por nome (https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- **Frequência ideal de publicação.** Nenhuma página consultada define; só o sistema de frescor, restrito a consultas que pedem recência (https://developers.google.com/search/docs/appearance/ranking-systems-guide).
- **Marcação de autor como atalho de E-E-A-T.** A documentação descreve dados estruturados como habilitadores de resultado aprimorado; não os liga a E-E-A-T (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).
- **Postagens, fotos e perguntas no Perfil como fator de ranking local.** A página lista só relevância, distância e proeminência e não detalha esses itens (https://support.google.com/business/answer/7091).
- **Tamanho ideal de página ou de "bloco" para IA.** O guia de IA diz que não existe tamanho ideal de página (https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

### 4.3 Dúvidas registradas

- `rel="canonical"`: a página fala em sinais e não declara obrigatoriedade; tratar como sinal forte, sem chamar de ordem (https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Dynamic rendering: a página de JavaScript só o cita como alternativa de contorno; não confirmei status de descontinuação (https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
- Peso dos Core Web Vitals frente à relevância do conteúdo: a documentação não informa (https://developers.google.com/search/docs/appearance/core-web-vitals).
- Datas do FAQ: o aviso de 08/05/2026 informa fim da exibição em 07/05/2026, um dia antes da própria publicação; vale a data que o texto informa, com essa ressalva (https://developers.google.com/search/updates).
- Meta robots fora do `<head>`: o registro de mudanças de 24/03/2026 traz uma nota sobre o tema e diz que o comportamento não mudou; não consegui confirmar o texto exato (https://developers.google.com/search/updates; https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
- Janela de 16 meses do desempenho: a página de depuração a cita como filtro disponível, e a de ajuda do relatório não informa retenção; tratar como valor do filtro, não como política de retenção (https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops; https://support.google.com/webmasters/answer/7576553).
- Limite do Googlebot: a página de 03/02/2026 informa 2 MB; Googlebot Image e Video podem ter limites próprios, descritos em outra página que não li (https://developers.google.com/search/docs/crawling-indexing/googlebot).
- Redirecionamentos seguidos: 5 no robots.txt e 10 por padrão nos rastreadores; contextos diferentes, não é contradição (https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt; https://developers.google.com/search/docs/crawling-indexing/http-network-errors).
- Fim do mobile-first: houve conclusão anunciada em 2023 e uma etapa final em 2024; a página de mobile-first não traz data de conclusão (https://developers.google.com/search/blog/2024/06/mobile-indexing-vlast-final-final.doc; https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing).
- Diretrizes dos avaliadores: existe um PDF "overview" em `services.google.com/fh/files/misc/hsw-sqrg.pdf` com metadado de 2023; foi descartado em favor da versão de 11/09/2025 (https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf).
- Schema Markup Validator e `hreflang` com IP ou cookies: a página de dados estruturados lida não menciona o validador, e a de hreflang não trata de IP ou cookies; não entram como regra (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data; https://developers.google.com/search/docs/specialty/international/localized-versions).
- Não há ferramenta oficial de validação de `hreflang` nas páginas lidas; a conferência de reciprocidade fica manual (https://developers.google.com/search/docs/specialty/international/localized-versions).

---

## 5. Como verificar na prática

Cada ferramenta responde uma pergunta. Usar uma ferramenta para provar o que ela não mede é o erro mais comum.
Linhas marcadas "(inferência)" derivam do escopo descrito na documentação, sem frase oficial equivalente.

| Quero provar | Ferramenta oficial | O que comprova | O que NÃO comprova |
|---|---|---|---|
| Uma URL está indexada e como o Google a vê | Inspeção de URL (https://support.google.com/webmasters/answer/9012289) | Versão indexada, canônica escolhida, HTML recebido e sitemaps que citam a URL | Que a página aparece nos resultados; o teste ao vivo não prova que será indexada, não checa duplicidade, qualidade, ação manual nem remoções |
| Cobertura de indexação do site | Relatório de indexação de páginas (https://support.google.com/webmasters/answer/7440203) | Quantas URLs estão indexadas e o motivo de cada exclusão | Que URL fora do índice seja erro (muita exclusão é normal); lista de exemplos limitada a 1.000; não busca URL específica |
| Cliques, impressões, CTR e posição | Relatório de desempenho (https://support.google.com/webmasters/answer/7576553) | Tráfego vindo da Pesquisa Google, por consulta, página, país e dispositivo | Totais exatos por soma de linhas: gráfico e tabela agregam de formas diferentes, e consulta anonimizada sai das tabelas mas entra no total do gráfico (https://developers.google.com/search/blog/2022/10/performance-data-deep-dive) |
| Dados estruturados válidos | Teste de Resultados Aprimorados (https://support.google.com/webmasters/answer/7445569) | Que o código é lido, com erros e avisos, e prévia em alguns casos | Que o resultado vai aparecer; a prévia não é promessa (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data) |
| Dados estruturados em produção | Relatórios de resultados aprimorados no Search Console (https://developers.google.com/search/docs/monitor-debug/search-console-start) | Quais marcações o Google leu no site e quais têm erro | Ganho de posição ou de exibição (inferência: a documentação os descreve como monitoramento de validade) |
| Core Web Vitals reais | Relatório de Core Web Vitals (https://support.google.com/webmasters/answer/9205520) | Experiência de campo (CrUX, 28 dias) por grupo de URLs, mobile e desktop | Cobertura total: só URLs indexadas, sem dados com pouco tráfego, sem corte por país e sem teste de URL exata |
| Core Web Vitals de uma URL ou origem | PageSpeed Insights (https://web.dev/articles/vitals-tools) | Campo (CrUX) e laboratório (Lighthouse) lado a lado | Campo depende de volume suficiente no CrUX; a nota de laboratório não substitui o campo |
| Depurar desempenho antes de publicar | Lighthouse e DevTools (https://web.dev/articles/vitals-tools) | Causas e oportunidades em ambiente controlado | INP: o Lighthouse não o mede (usa TBT); laboratório difere do campo (https://web.dev/articles/lab-and-field-data-differences) |
| Dados de usuários reais fora do Search Console | CrUX (https://developer.chrome.com/docs/crux) | Métricas de campo agregadas de usuários elegíveis do Chrome | Todos os visitantes e todas as páginas: nem toda origem está no conjunto |
| Sitemap recebido | Relatório de sitemaps (https://developers.google.com/search/docs/monitor-debug/search-console-start) | Que o arquivo foi enviado e lido | Que as URLs listadas serão rastreadas ou indexadas (https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview) |
| robots.txt, `noindex` e canônica agindo | Inspeção de URL e status do relatório de indexação (links acima) | O que o Googlebot recebeu e qual canônica escolheu | Efeito imediato; `noindex` só vale após novo rastreamento, que pode levar meses (https://developers.google.com/search/docs/crawling-indexing/block-indexing) |
| Ação manual, segurança | Relatórios de ações manuais e de problemas de segurança (https://developers.google.com/search/docs/monitor-debug/search-console-start) | Se há ação manual ou invasão registrada | Queda algorítmica: a página de depuração a trata como causa separada (inferência) (https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops) |
| Core update afetou o site | Painel de status de ranqueamento e Search Console (https://developers.google.com/search/docs/appearance/core-updates) | Janela do lançamento e a variação de cliques e posição depois dela | Causa da queda: não há correção pontual e sazonalidade também derruba tráfego (https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops) |
| Uso em celular | Lighthouse e Inspeção de URL (https://developers.google.com/search/docs/fundamentals/get-on-google) | Problemas de usabilidade em celular; HTML renderizado pelo agente smartphone (inferência) | O teste e o relatório dedicados foram aposentados em 01/12/2023 (https://developers.google.com/search/blog/2016/05/a-new-mobile-friendly-testing-tool) |
| Indexação, a olho nu | Operador `site:` (https://developers.google.com/search/docs/fundamentals/get-on-google) | Sinal rápido de que o domínio aparece | Lista completa: o próprio Google avisa que o operador pode não mostrar todas as URLs |
| Perfil da empresa verificado e conforme | Verificação e diretrizes de representação (https://support.google.com/business/answer/7107242; https://support.google.com/business/answer/3038177) | Que o Google reconhece o responsável pelo perfil e as regras de nome, endereço e categoria | Posição no mapa: ela combina relevância, distância e proeminência e não se compra (https://support.google.com/business/answer/7091) |

**Regra de leitura.** Search Console informa o que o Google rastreou, indexou e exibiu. Nenhuma ferramenta oficial informa
por que uma página ocupa certa posição nem prevê quando uma mudança vai valer; para isso a documentação só dá faixas
(horas a meses) e a orientação de esperar semanas antes de avaliar (https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
