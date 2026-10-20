---
name: carrossel
description: >
  Produz peças visuais para redes sociais na identidade da marca — carrossel de texto,
  carrossel com foto ou imagem única — entregando HTML, PNGs em 1080x1350 e a legenda.
  Dispare com "/carrossel", "faz um post disso", "quero um carrossel sobre X",
  "cria uma arte pro instagram".
---

# /carrossel — Peças visuais para redes sociais

Recebe um assunto e devolve arte pronta para publicar, no padrão visual do cliente,
com a legenda junto.

## Lê antes

`identidade/design-guide.md` decide a aparência — sem ele a peça sai genérica.
`_memoria/empresa.md` e `_memoria/preferencias.md` decidem o que é dito e como.
`_memoria/alegacoes.md` decide o que pode ser afirmado: só entra no texto o que está em
*Comprovadas*; esbarrando em algo de *A comprovar* (ou fora do arquivo), pedir a prova ao
usuário em vez de parafrasear ou suavizar.
Renderização depende do Playwright (ver `templates/ferramentas/catalogo.md`).

**Destino:** `conteudo/<formato>-<assunto>-<AAAA-MM-DD>/`

## Delegação

Aprovado o texto (passo 2) e, havendo imagem, a cena (passo 3), a montagem e a renderização
do passo 4 podem ir pro agente `produtor` — ele lê o design-guide e esta skill sozinho,
monta o HTML, roda o render e devolve capa e fechamento pra aprovação antes da sequência
inteira. Texto e aprovações nunca se delegam. Sem o agente, executar inline.

---

## Formatos

| Formato | Serve para | Aparência |
|---|---|---|
| Carrossel de texto | Explicação, lista, passo a passo, mito × verdade | Tipografia protagonista, sem foto, cores alternando |
| Carrossel com foto | Conteúdo aspiracional, marca pessoal, antes e depois | Foto na capa e ao fundo dos slides internos |
| Peça única | Frase forte, número, depoimento, aviso | Composição única, sem sequência |

Todos em 1080x1350. Formato vertical de 1080x1920 só quando o pedido for explicitamente
para story ou Reels.

Não estando claro qual formato o assunto pede, perguntar antes de escrever qualquer coisa.

---

## Direção visual

A escolha sai do `design-guide.md`, não do gosto do momento. Duas famílias cobrem a maioria
dos casos:

### Editorial

Para marca pessoal, profissional liberal, saúde, bem-estar, consultoria, estética —
qualquer negócio em que confiança pesa mais que velocidade.

Serifada nos títulos com sans leve no corpo. Playfair Display com Lato atende bem:

```html
<link href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,300;0,400;0,700&family=Playfair+Display:ital,wght@0,400;0,600;1,400;1,600&display=swap" rel="stylesheet">
```

Base de cores, sempre substituindo pelo que estiver no guia da marca:

```css
:root {
  --bg:     #fafaf7;  /* off-white quente */
  --bg-alt: #f1f0e6;  /* alternativo */
  --dark:   #1a2622;  /* fundo do slide de virada */
  --accent: #c5a028;  /* destaque — trocar pela cor da marca */
  --muted:  #5a7060;  /* texto de apoio */
}
```

Elementos que dão unidade à sequência:

- Filete curto de 52×2px na cor de destaque, entre a categoria e o título
- Categoria em caixa alta, peso alto, espaçamento entre letras generoso
- Indicador de posição na sequência, com o ativo alongado
- Numeral gigante em marca d'água nos slides internos, opacidade próxima de 0,07
- Arroba ou site do cliente repetido discretamente em todos os slides

Sequência de seis que funciona bem:

| # | Papel | Composição |
|---|---|---|
| 1 | Capa | Divisão vertical: imagem de um lado, categoria + título + convite ao deslize do outro |
| 2-4 | Desenvolvimento | Fundo fotográfico suave, numeral em marca d'água, subtítulo e texto |
| 5 | Virada | Fundo escuro, frase de maior peso, identificação da marca |
| 6 | Chamada | Foto ocupando tudo, degradê para escuro no rodapé, botão e contato |

Uma palavra em itálico na cor de destaque dentro de um dos títulos cria o ponto de tensão
que segura a leitura:

```html
<h2>Por que isso parece <em>simples</em> e nunca é?</h2>
```

### Contemporânea

Para tecnologia, serviço urbano, varejo, negócio que se comunica por agilidade.

Sans única em vários pesos — Inter resolve. Título de capa entre 90 e 100px com peso máximo
e entrelinha fechada; subtítulos entre 60 e 72px; corpo entre 20 e 24px; categoria pequena
em caixa alta com muito espaçamento.

Fundos escuros por volta de `#0E1116`, claros por volta de `#FAFAF7`, e a cor da marca
como terceiro tom.

Composições que se alternam: capa com título dominante, divisão meio a meio entre foto e
texto, numeral como elemento gráfico, citação com aspas em marca d'água, e o fechamento na
cor de destaque.

**Regra de ritmo:** nenhum slide repete o fundo do anterior. Sequência monótona não é lida
até o fim.

---

## Workflow

### 1. Definir

Ler o guia visual e escolher a família. Ler a memória do cliente. Identificar o formato.
Confirmar o assunto se ele não veio claro no pedido.

### 2. Escrever antes de desenhar

- Capa: no máximo 8 palavras. Oferecer três opções ao usuário
- Slides internos: uma ideia por slide, frase que soe falada, não escrita
- Fechamento: o que fazer agora e como chegar até o cliente

**Parar aqui.** Mostrar todo o texto e esperar aprovação. Desenhar antes de aprovar o texto
significa refazer a arte inteira depois.

### 3. Imagens, quando houver

Descrever a cena em inglês, no formato:

```
Professional <tipo> photography of <assunto>, <detalhe>, <ambiente>,
<luz> lighting, shallow depth of field, editorial quality
```

Apresentar o resultado antes de montar a peça.

### 4. Montar e renderizar

Gerar `carrossel.html` com cada slide num `<div class="slide">` e todo o CSS embutido —
o arquivo tem que abrir sozinho, sem dependência externa além das fontes.

Ao lado, `render.js`:

```javascript
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1080, height: 1350 });

  await page.goto('file://' + path.resolve(__dirname, 'carrossel.html'), {
    waitUntil: 'networkidle',
  });

  const destino = path.join(__dirname, 'instagram');
  if (!fs.existsSync(destino)) fs.mkdirSync(destino);

  const slides = await page.$$('.slide');
  for (let i = 0; i < slides.length; i++) {
    const numero = String(i + 1).padStart(2, '0');
    await slides[i].screenshot({ path: path.join(destino, `slide-${numero}.png`) });
    console.log('gerado: slide-' + numero + '.png');
  }

  await browser.close();
})();
```

Mostrar capa e fechamento para aprovação antes de renderizar a sequência inteira.

### 5. Organizar a entrega

```
conteudo/<formato>-<assunto>-<data>/
   texto.md
   carrossel.html
   render.js
   legenda.md
   instagram/slide-01.png ...
```

### 6. Desdobrar

Ao final, oferecer: *"Esse assunto rende um artigo. Quer que eu monte com o `/publicar-tema`?"*

---

## Regras

- Guia visual lido antes de qualquer decisão de cor, fonte ou composição
- Texto aprovado antes da arte, sempre
- Legenda faz parte da entrega — peça sem legenda não está pronta
- Layout não se repete entre slides vizinhos
- Imagem gerada por IA passa por aprovação e nunca retrata rosto identificável
- Prompt de imagem em inglês, resultado conferido antes de entrar na peça
- Contraste conferido: texto sobre foto precisa de camada escura por baixo
