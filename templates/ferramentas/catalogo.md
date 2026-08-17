# Catálogo de ferramentas

O que já está disponível pras skills deste workspace. Consultar antes de propor solução nova —
metade das ideias de automação já tem ferramenta aqui.

Marcações: **nativo** = já vem no assistente · **local** = roda na máquina, sem conta ·
**conta** = exige cadastro e credencial no `.env`

---

## Renderizar imagem a partir de HTML

**Playwright** · local

Base dos carrosséis, propostas em imagem e qualquer peça visual gerada por código.

```bash
npx playwright install chromium
npx playwright screenshot --viewport-size=1080,1350 --full-page "file:///caminho/peca.html" saida.png
```

Dimensões usadas com frequência: feed do Instagram `1080x1350`, story `1080x1920`,
apresentação `1920x1080`.

---

## Colocar página no ar

**Cloudflare Pages** · conta (plano gratuito atende)

Publica uma pasta com HTML e devolve URL pública. É o destino padrão de tudo que vive em `sites/`.
Credenciais: `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.

---

## Publicar em rede social

**Meta Graph API** · conta (perfil Business + app na Meta)

Publica carrossel e imagem única no Instagram e no Facebook.
Credenciais: `META_PAGE_ACCESS_TOKEN`, `META_PAGE_ID`, `META_IG_USER_ID`.
Usada por `scripts/postar-instagram.js` e `scripts/postar-facebook.js`.

---

## Ler conteúdo da internet

**WebFetch** · nativo — recupera o conteúdo de uma URL como texto.

**WebSearch** · nativo — pesquisa e traz resultados.

**Jina Reader** · local — devolve markdown limpo de páginas pesadas.
Basta acessar `https://r.jina.ai/<URL>` via WebFetch. Vale a pena em artigo longo ou
página cheia de script.

---

## Criar imagem por IA

**Gemini** · conta (Google AI Studio, faixa gratuita) — `GEMINI_API_KEY`

**DALL·E** · conta (OpenAI, pago) — `OPENAI_API_KEY`, chamada direta à API de imagens

> Imagem gerada por IA raramente combina com identidade de marca definida.
> Conferir `identidade/design-guide.md` antes de usar em peça de cliente.

---

## Integrações via MCP

Conferir o que já está ligado: `claude mcp list`

| Serviço | Serve pra | Instalação |
|---|---|---|
| Notion | Briefings, bases e tarefas | `claude mcp add notion -- npx -y @notionhq/notion-mcp-server` |
| Gmail | Ler e escrever email | `claude mcp add gmail -- npx -y @gongrzhe/server-gmail-autoauth-mcp` |
| Google Agenda | Compromissos e disponibilidade | `claude mcp add google-calendar -- npx -y @gongrzhe/server-google-calendar-autoauth-mcp` |
| n8n | Disparar automações | `claude mcp add n8n -- npx -y n8n-mcp` |
| Canva | Acessar e gerar peças | `claude mcp add canva -- npx -y @canva/canva-mcp-server` |
| Supabase | Banco e autenticação | quando a skill precisar persistir dado |
| Telegram | Aviso automático via bot | notificação interna ou pro cliente |

---

## Transcrever vídeo

**yt-dlp** · local — extrai legenda e transcrição do YouTube.

```bash
winget install yt-dlp.yt-dlp   # Windows
brew install yt-dlp            # macOS
```

Útil pra transformar vídeo de referência em texto antes de virar conteúdo.

---

## Registrando uma ferramenta nova

Ao adicionar algo aqui, seguir o mesmo formato:

```markdown
**Nome** · nativo | local | conta

<o que resolve, em uma linha>
<comando ou variável de ambiente necessária>
<em que tipo de skill faz sentido>
```
