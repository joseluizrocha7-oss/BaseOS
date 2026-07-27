# Referência técnica — SEO, GEO e rastreamento

Regras objetivas para as skills consultarem. Diferente da skill `/seo`, que descreve o
*processo*, aqui ficam os *números e as tags* — o que checar linha a linha numa página.

---

## 1. Meta tags

### Título (`<title>`)

- **50 a 60 caracteres.** Acima disso o Google corta com reticências
- Termo principal o mais à esquerda possível
- Marca no fim, separada por `—` ou `|`, e só quando sobrar espaço
- Um `<title>` por página, nunca repetido entre páginas do mesmo site

### Descrição (`<meta name="description">`)

- **Entre 25 e 160 caracteres.** Esse é o intervalo que auditorias cobram
- O que aparece na busca são os primeiros **150-160**; o resto é cortado
- Curta demais (abaixo de 25) faz o buscador inventar o trecho, puxando texto solto da página
- Uma por página, escrita para a página — descrição duplicada em massa é sinal de site automatizado
- Não é fator de posicionamento, mas é o que decide o clique. Escrever como anúncio, não como resumo
- O buscador pode ignorar e mostrar outro trecho se julgar mais relevante à busca. Isso é normal

> Erro mais comum em auditoria: descrição fora da faixa de 25-160. Conferir sempre antes de publicar.

### Robots

```html
<meta name="robots" content="index, follow">
```

Página de agradecimento, resultado de busca interna e área logada levam `noindex, follow`.

---

## 2. Canonical

Diz ao buscador qual é o endereço oficial de um conteúdo. Sem isso, o mesmo texto acessível
por endereços diferentes disputa consigo mesmo.

```html
<link rel="canonical" href="https://exemplo.com.br/pagina/">
```

Regras que evitam a maioria dos problemas:

- **Toda página aponta para si mesma.** Canonical autorreferente é o padrão, não a exceção
- **URL absoluta**, com protocolo e domínio — caminho relativo aqui gera interpretação errada
- **Uma versão só do domínio.** Escolher entre `com.br` e `www.com.br` e redirecionar a outra
- **Barra final coerente.** `/pagina` e `/pagina/` são endereços distintos para o rastreador
- **Parâmetro de campanha não muda o canonical.** `?utm_source=meta` aponta para a URL limpa
- Paginação: cada página aponta para si mesma, não para a primeira
- Nunca apontar canonical para página com `noindex` — o sinal fica contraditório

---

## 3. Dados estruturados (JSON-LD)

Sempre em JSON-LD dentro de `<script type="application/ld+json">`. Os tipos que mais rendem:

| Tipo | Quando usar |
|---|---|
| `LocalBusiness` | Negócio com endereço físico e área de atendimento |
| `Organization` | Marca sem ponto de venda ao público |
| `FAQPage` | Bloco de perguntas frequentes reais da página |
| `Article` | Conteúdo de blog |
| `BreadcrumbList` | Navegação hierárquica |
| `Service` / `Product` | Oferta com preço ou faixa de preço |

O conteúdo marcado precisa **estar visível na página**. Marcar o que o visitante não vê é
motivo de penalização manual.

Validar em `search.google.com/test/rich-results` antes de considerar pronto.

---

## 4. Google Search Console

Sem isso não há SEO mensurável — é a única fonte de dado real de impressão e posição.

**Verificação de propriedade:** preferir a propriedade de **domínio** (registro TXT no DNS),
que cobre `http`, `https`, `www` e subdomínios de uma vez. As alternativas — arquivo HTML,
meta tag, conta de Analytics — cobrem só um prefixo.

**O que acompanhar:**

- *Desempenho*: consultas que já trazem impressão, posição média, taxa de clique.
  Termo com muita impressão e clique baixo indica título ou descrição fracos, não falta de posição
- *Indexação de páginas*: o que ficou de fora e por quê
- *Sitemaps*: enviar `sitemap.xml` e conferir se o número de páginas lidas bate com o esperado
- *Core Web Vitals* e *Usabilidade em dispositivos móveis*

**Sitemap e robots:**

```
# robots.txt
User-agent: *
Allow: /
Sitemap: https://exemplo.com.br/sitemap.xml
```

Dados chegam com 2-3 dias de atraso — não avaliar campanha de conteúdo antes disso.

---

## 5. Bing e outros buscadores

Bing costuma ser ignorado e responde por parte relevante do tráfego em alguns nichos —
e alimenta o Copilot, o que o torna porta de entrada para resposta de IA.

- **Bing Webmaster Tools** importa a configuração direto do Search Console; leva minutos
- **IndexNow** avisa o buscador na hora em que a página muda, em vez de esperar rastreamento.
  Suportado por Bing, Yandex e Seznam. O Google **não** participa do protocolo
- Implementação: publicar um arquivo de chave na raiz e disparar uma requisição a cada
  publicação ou alteração relevante

---

## 6. Presença em respostas de IA

Área nova e sem consenso fechado — o que segue são práticas defensáveis, não garantia de
resultado. Tratar como aposta de baixo custo, não como canal previsível.

### Deixar o conteúdo legível para o modelo

- Responder a pergunta nas **primeiras linhas** da seção, antes do contexto.
  Modelo de linguagem extrai trecho curto e direto, não parágrafo de aquecimento
- Estrutura de pergunta e resposta com cabeçalho real (`<h2>` com a pergunta)
- Dado concreto, com número e data. Afirmação genérica não é citada
- Conteúdo no HTML servido, não montado por JavaScript no cliente — parte dos rastreadores
  de IA não executa script

### Controle de acesso dos rastreadores

Decisão de negócio antes de técnica: **bloquear preserva o conteúdo, permitir aumenta a chance
de ser citado.** Para cliente que quer aparecer em IA, permitir é o caminho.

| Rastreador | Quem opera |
|---|---|
| `GPTBot` | OpenAI, treinamento |
| `OAI-SearchBot` | OpenAI, busca do ChatGPT |
| `ClaudeBot` | Anthropic |
| `Google-Extended` | Google, uso em IA (separado do Googlebot) |
| `PerplexityBot` | Perplexity |
| `CCBot` | Common Crawl, alimenta vários modelos |

```
# permitir citação em IA
User-agent: GPTBot
Allow: /
```

> `Google-Extended` controla apenas o uso em produtos de IA. Bloqueá-lo **não** tira o site
> da busca comum do Google.

### `llms.txt`

Proposta de arquivo na raiz que resume o site em markdown para consumo por modelos.
**É padrão emergente, ainda sem adoção confirmada pelos grandes fornecedores.** Custa pouco
publicar e não atrapalha, mas não deve ser vendido ao cliente como canal garantido.

### Medição

Não existe painel. O método possível é perguntar diretamente às ferramentas
(ChatGPT, Gemini, Perplexity, Copilot) pelos termos principais, a cada 30 dias, e registrar
se a marca aparece e em que contexto. Anotar em `seo/08-geo-otimizacao-ia.md`.

---

## 7. Rastreamento para tráfego pago

Campanha sem conversão configurada não otimiza — o algoritmo precisa do sinal de retorno.

### Marcação de origem (UTM)

```
?utm_source=google&utm_medium=cpc&utm_campaign=institucional-julho&utm_content=rsa-a
```

- `source` = de onde veio (google, meta, instagram)
- `medium` = tipo (cpc, organic, email, social)
- `campaign` = nome que você reconhece no relatório três meses depois
- Padronizar em minúsculas, sempre. `Google` e `google` viram duas linhas no relatório
- Não usar UTM em link interno do próprio site: isso reinicia a sessão e apaga a origem real

### Conversão

- Definir o que conta como conversão **antes** de subir campanha: envio de formulário,
  clique no WhatsApp, ligação, compra
- Marcar uma conversão principal e as demais como secundárias — otimizar para várias ao mesmo
  tempo dilui o aprendizado
- Conferir se o disparo acontece de fato antes de investir verba
- Prazo de atribuição afeta o número: a mesma campanha parece pior em janela de 1 dia e melhor
  em 30. Comparar sempre a mesma janela

### O que checar antes de ativar

1. Conversão registrando de verdade (teste real, ponta a ponta)
2. Página de destino carregando rápido no celular
3. Correspondência entre o texto do anúncio e o título da página — divergência derruba
   qualidade e encarece o clique
4. Formulário funcionando e mensagem chegando onde alguém lê
5. Página de destino com `noindex` quando for exclusiva de campanha

---

## 8. Checklist rápido de publicação

Antes de qualquer página ir ao ar:

- [ ] `<title>` entre 50 e 60 caracteres, único no site
- [ ] `<meta description>` entre 25 e 160 caracteres, escrita para essa página
- [ ] `rel="canonical"` autorreferente, absoluto
- [ ] Um único `<h1>`, com o termo principal
- [ ] Imagens com `alt` descritivo e formato moderno
- [ ] JSON-LD válido, referente ao que está visível
- [ ] `robots.txt` liberando a página e apontando o sitemap
- [ ] Página no sitemap, sitemap enviado ao Search Console
- [ ] Mesma configuração replicada no Bing Webmaster Tools
- [ ] Open Graph preenchido, para o link não ficar sem preview ao ser compartilhado
