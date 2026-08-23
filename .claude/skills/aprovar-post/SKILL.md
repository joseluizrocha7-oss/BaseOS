---
name: aprovar-post
description: >
  Leva um conteúdo já produzido do rascunho ao ar — publica o artigo no site, sobe as imagens,
  aguarda o deploy e posta o carrossel no Instagram e no Facebook. Dispare com
  "/aprovar-post <slug>", "pode publicar aquele post", "sobe o conteúdo do tema X".
---

# /aprovar-post — Do rascunho ao ar

Última etapa do fluxo de conteúdo. Assume que `/publicar-tema` já produziu artigo,
carrossel e legendas. Aqui só se publica.

## Antes de rodar pela primeira vez

Arquivo `.env` na raiz contendo:

| Variável | O que é |
|---|---|
| `META_PAGE_ACCESS_TOKEN` | Token de longa duração da Página do Facebook |
| `META_PAGE_ID` | Identificador da Página |
| `META_IG_USER_ID` | Identificador da conta Instagram Business |
| `SITE_URL` | Endereço público do site, ex.: `https://cliente.com.br` |

Também são necessários: deploy automático ligado ao branch principal do repositório
(Cloudflare Pages, Netlify ou Vercel) e os scripts `scripts/postar-instagram.js` e
`scripts/postar-facebook.js` presentes.

Faltando qualquer item, interromper e dizer exatamente o que falta. Não tentar publicar parcialmente.

## Uso

```
/aprovar-post <slug>
```

Sem slug, listar os artigos em rascunho e perguntar qual.

---

## Workflow

**1. Reunir as peças.** Localizar o artigo, a pasta do carrossel, os PNGs renderizados e os
arquivos de legenda. Peça ausente encerra a execução com relatório do que não foi encontrado.

**2. Pedir confirmação.** Publicação é irreversível na prática — uma vez no Instagram, apagar
deixa rastro. Mostrar título, quantidade de slides, começo da legenda e a URL que o artigo terá.
Perguntar se pode publicar esse conteúdo nos canais listados. A resposta precisa ser explícita
e acontecer nesta conversa. Autorizações genéricas dadas antes, como “pode seguir com as
melhorias”, não contam como aprovação de publicação.

**3. Tirar do rascunho.** No frontmatter do artigo, `draft: true` passa a `draft: false`.

**4. Posicionar as imagens.** Copiar os slides de `<carrossel>/instagram/slide-*.png` para a
pasta pública do site, sob `img/posts/<slug>/`.

**5. Enviar pro repositório.**

```bash
git add <artigo> <pasta-de-imagens>
git commit -m "publica: <título>"
git push origin main
```

**6. Esperar o site atualizar.** Consultar a URL do artigo e a do primeiro slide até ambas
responderem 200, com limite de 5 minutos. A Meta precisa baixar as imagens do site — publicar
antes do deploy concluir resulta em post quebrado.

**7. Publicar no Instagram.**

```bash
node --env-file=.env scripts/postar-instagram.js <pasta-do-carrossel>
```

**8. Publicar no Facebook.**

```bash
node --env-file=.env scripts/postar-facebook.js <pasta-do-carrossel>
```

**9. LinkedIn.** Ainda manual: exibir o conteúdo de `legenda-linkedin.md` para o usuário postar.

**10. Fechar.**

```
Publicado: <título>
  Site       <URL>
  Instagram  <URL>
  Facebook   <URL>
  LinkedIn   manual — texto já exibido acima
```

---

## Regras

- Nada irreversível sem confirmação explícita nesta sessão
- A confirmação precisa nomear ou responder à prévia do conteúdo e dos canais; autorização genérica não vale
- Pré-requisito ausente interrompe tudo — publicação pela metade é pior que nenhuma
- Push falhou: reverter `draft` para `true` antes de encerrar, deixando o estado consistente
- Deploy não concluído dentro do prazo: parar antes de chamar a Meta e explicar o que houve
- Erro retornado pela Meta deve ser repassado na íntegra, sem interpretação otimista
