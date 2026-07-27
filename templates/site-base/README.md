# Template — Site base

Ponto de partida pra qualquer site institucional ou landing page nova. Vanilla HTML +
CSS, sem build, sem framework, pronto pro Cloudflare Pages. Dark/light mode automático
(`prefers-color-scheme`) com toggle manual persistido em `localStorage`.

## Como usar

1. Copiar essa pasta pra `sites/<nome-do-projeto>/`.
2. Em `style.css`, trocar os valores em `:root` (linhas 9-20) pelos tokens de
   `identidade/design-guide.md` do cliente — cor primária, texto, fundo, fontes.
3. Em `index.html`, substituir todo texto entre `{{chaves}}` pelo conteúdo real
   (headline, benefícios, depoimento, CTA, links de contato).
4. Trocar `.hero-card` por uma imagem/mockup real quando houver, ou manter o
   placeholder com glow como fundo decorativo.

## Estrutura

- `index.html` — hero, benefícios (3 cards), sobre + depoimento, CTA final, footer
- `style.css` — todas as variáveis de marca centralizadas no topo do arquivo

## Antes de publicar

O `<head>` já vem com canonical, Open Graph e dados estruturados preparados — falta preencher.
Os três erros que mais aparecem em auditoria:

1. **Descrição fora de 25-160 caracteres** — abaixo disso o buscador inventa o trecho, acima ele corta
2. **Canonical vazio ou relativo** — precisa ser URL absoluta apontando para a própria página
3. **JSON-LD descrevendo o que não está na página** — motivo de penalização manual

Regras completas e checklist de publicação em [`templates/referencias/seo-tecnico.md`](../referencias/seo-tecnico.md).

Não editar direto aqui — sempre copiar pra dentro de `sites/` antes de customizar,
pra manter esse template limpo e reutilizável pro próximo projeto.
