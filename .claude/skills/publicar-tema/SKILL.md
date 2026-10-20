---
name: publicar-tema
description: >
  A partir de um tema, produz o pacote completo de conteúdo: artigo para o blog, carrossel
  resumindo o artigo e legendas para Instagram, Facebook e LinkedIn — tudo referenciando o
  mesmo material. Dispare com "/publicar-tema", "cria o conteúdo sobre X",
  "transforma esse tema em post", "quero o pacote completo desse assunto".
---

# /publicar-tema — Pacote de conteúdo a partir de um tema

Um tema entra, quatro peças saem, todas apontando entre si. O artigo é o centro;
o resto existe pra levar tráfego até ele.

## Lê antes

`_memoria/empresa.md` e `_memoria/preferencias.md` (o que dizer e como dizer),
`_memoria/alegacoes.md` (o que pode ser afirmado: só o que está em *Comprovadas*; algo de
*A comprovar* ou ausente do arquivo, pedir a prova ao usuário em vez de parafrasear),
`identidade/design-guide.md` (visual do carrossel) e, quando existir,
`seo/05-estrategia-conteudo.md` — de onde os temas costumam sair.

## Delegação

No passo 2, sem material de SEO, o levantamento vai pro agente `pesquisador` — volta a
síntese (termo principal, o que os concorrentes publicaram, onde ficou a lacuna), não as
buscas. No passo 3, fechados tema, termo e ângulo, a redação do artigo pode ir pro agente
`produtor` — ele lê memória e esta skill sozinho, grava o rascunho, e a revisão volta pra
cá. O carrossel do passo 4 segue o fluxo do `/carrossel`, que tem delegação própria.
Sem agentes disponíveis, executar tudo inline.

---

## Workflow

### 1. Definir o tema

Tema informado pelo usuário: seguir com ele. Caso contrário, listar os temas pendentes da
estratégia de SEO e pedir para escolher.

### 2. Reunir insumo

Recuperar o que a pesquisa de SEO já levantou: termo principal, termos secundários,
o que os concorrentes publicaram e onde ficou a lacuna. Sem material de SEO disponível,
pesquisar o suficiente pra não escrever no vácuo.

### 3. Escrever o artigo

Endereço: `slug` curto em kebab-case, sem palavra vazia.

```yaml
---
title: "<título que carrega o termo principal sem soar forçado>"
description: "<150-160 caracteres, com termo e promessa concreta>"
publishedAt: <AAAA-MM-DD>
author: "<empresa>"
keywords:
  - <termo principal>
  - <variação>
draft: true
---
```

Entre 800 e 1500 palavras, nesta progressão:

1. Abertura no problema real de quem busca esse termo
2. Desenvolvimento do conceito — o que é, por que importa
3. Parte aplicada — como fazer, o que observar, onde erram
4. Aprofundamento técnico, quando o assunto pedir
5. Onde o negócio entra nessa história
6. Chamada para ação com caminho concreto de contato

O campo `draft` nasce sempre `true`. Publicar é decisão humana, feita pelo `/aprovar-post`.

### 4. Derivar o carrossel

Acionar a skill `/carrossel` no formato de texto puro, sem perguntar de novo o que já foi definido:

- Primeiro slide: o título do artigo
- Slides intermediários: um argumento por slide, extraídos do artigo
- Último slide: convite para ler o artigo completo, com endereço

### 5. Escrever as legendas

**`legenda.md`** — Instagram e Facebook. Primeira linha precisa segurar quem está rolando o feed.
Dois ou três parágrafos de desenvolvimento, chamada para o carrossel e para o artigo, e de 10 a 15
hashtags ao final.

**`legenda-linkedin.md`** — registro mais analítico, sem emoji decorativo, entre três e cinco
parágrafos, no máximo três hashtags, encerrando no link do artigo.

### 6. Entregar

```
Artigo    <caminho>  (rascunho)
Carrossel <pasta>    (HTML + PNGs)
Legendas  legenda.md · legenda-linkedin.md

Para publicar: revisar o artigo e rodar /aprovar-post <slug>
```

---

## Regras

- O artigo é a peça-mãe: carrossel e legenda derivam dele, nunca o contrário
- Toda peça aponta para as outras — conteúdo solto não gera tráfego
- Nada sai do rascunho automaticamente
- Escrever na língua de quem busca o termo, não na língua do setor
- Termo principal aparece no título, na abertura e em pelo menos um subtítulo — sem repetição forçada
- Sem dado que sustente uma afirmação, reformular em vez de inventar número
