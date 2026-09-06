# Referência técnica — Segurança de lançamento de aplicação

Checklist objetivo do que conferir **antes de colocar uma aplicação no ar** — SaaS, ERP,
automação ou site com backend. Diferente do `npm run seguranca`, que protege o workspace
(segredos e permissões do harness), aqui o alvo é a aplicação entregue ao cliente.

Como usar: a spec do projeto (seção "Segurança de lançamento" do blueprint) e o checklist
do `/release` apontam para cá. Item que não se aplica ao projeto vira ~~riscado~~ com o
motivo — nunca marcado por conveniência. Só o item 20 tem gate automatizado
(`engenharia:verify`); o resto é conferência humana, e é por isso que está escrito como
instrução de conferência, não como princípio.

---

## Segredos e chaves

### 1. Esconder API keys

- Chave de serviço vive em variável de ambiente do servidor, nunca em código nem no bundle
  do front. O que o navegador recebe, o mundo recebe
- `.env` no `.gitignore` e `.env.example` com placeholders no repositório

**Conferir:** buscar prefixos de chave (`sk-`, `AKIA`, `AIza`, `ghp_`…) no build final do
front (`dist/`, `.next/static/`), não só no código-fonte.

### 2. Limpar secrets do git

- Segredo que já foi commitado **está vazado**, mesmo que apagado depois — histórico é
  público para quem tem o clone. Reescrever histórico não desfaz o vazamento
- A resposta certa é **rotacionar a chave** no provedor, depois limpar

**Conferir:** `git log -p -S "sk-"` (e demais prefixos) no repositório da aplicação.
Encontrou: rotacionar primeiro, perguntar depois.

### 3. Chave pública no cliente, chave de serviço no servidor

- Em BaaS (Supabase, Firebase), o front usa somente a chave anônima/publishable; a
  `service_role`/admin key nunca sai do servidor
- A chave anônima só é segura **com o item 4 ativo** — sem RLS, ela é uma chave mestra

**Conferir:** buscar `service_role` e equivalentes no código do front e no bundle.

## Banco de dados

### 4. Ativar RLS (row-level security)

- Toda tabela acessível pelo SDK do cliente tem RLS ativa e política escrita — tabela sem
  política nega tudo por padrão, e é assim que nasce
- Política de leitura e de escrita são decisões separadas

**Conferir:** com a chave anônima e sem login, tentar `select` em cada tabela. Vir linha
de outro usuário reprova o lançamento.

### 5. Criptografia de dados

- Trânsito: TLS em tudo (ver item 19). Repouso: campo sensível (documento, saúde,
  financeiro) criptografado ou tokenizado; senha é caso do item 10
- Dado de cartão não se armazena — fica no provedor de pagamento (Stripe, Mercado Pago)

**Conferir:** olhar o dump do banco: dado sensível legível em texto plano reprova.

### 13. Queries parametrizadas

- SQL nunca se monta concatenando entrada do usuário — sempre prepared statement,
  placeholder ou ORM
- Vale também para filtro "inofensivo": ordenação e nome de coluna vindos do cliente
  entram por allowlist, não por interpolação

**Conferir:** buscar interpolação em query (`${`, `+` e f-string dentro de string SQL).
Teste rápido: enviar `'` num campo de busca — erro 500 de sintaxe SQL é sintoma.

## Autenticação e autorização

### 6. Autenticação no servidor

- Toda verificação de login acontece no servidor. Esconder botão ou rota no front é
  cosmética, não segurança
- Token expira; sessão é invalidável no logout e na troca de senha

**Conferir:** repetir uma requisição autenticada sem o token (curl). Resposta diferente
de 401/403 reprova.

### 7. Restringir acessos (IDOR)

- Autorização é **por recurso**, não só por rota: o usuário A não lê o registro do usuário
  B trocando o id na URL
- Id sequencial na URL convida à enumeração — preferir UUID, mas UUID não substitui a
  checagem no servidor

**Conferir:** logado como A, requisitar um recurso de B pelo id direto. Qualquer coisa
diferente de 403/404 reprova.

### 8. Bloquear mass assignment

- Escrita aceita **allowlist de campos**, nunca o objeto do request inteiro
  (`Object.assign(user, req.body)` é a assinatura do problema)
- Campo de privilégio (`role`, `plano`, `saldo`, `aprovado`) só muda por fluxo próprio

**Conferir:** no cadastro ou edição de perfil, enviar um campo a mais
(`"role": "admin"`). Persistiu, reprovou.

### 9. Proteger cookies

- Cookie de sessão: `HttpOnly` (JS não lê), `Secure` (só HTTPS), `SameSite=Lax` ou
  `Strict`
- Token de sessão em `localStorage` fica exposto a qualquer XSS — se há cookie httpOnly
  disponível, é ele

**Conferir:** DevTools → Application → Cookies: as três flags marcadas no cookie de
sessão.

### 10. Hash nas senhas

- Senha se armazena com bcrypt, scrypt ou argon2 — algoritmo **lento e com salt**.
  MD5, SHA-1 e SHA-256 puros não servem: são rápidos demais
- Senha nunca aparece em log, URL ou resposta de API. "Esqueci a senha" gera reset por
  token, nunca reenvia a senha (se dá pra reenviar, não está hasheada)

**Conferir:** olhar uma linha da tabela de usuários: o campo deve começar com `$2b$`
(bcrypt) ou `$argon2`. Usando provedor de auth (Supabase Auth, Clerk…), item ~~riscado~~
com esse motivo.

## Abuso e entrada de dados

### 11. Rate limit

- Limite por IP e por conta nos endpoints de login, cadastro, reset de senha e em
  qualquer rota cara (relatório, IA, envio de email)
- Estourou o limite: `429`, com backoff — não fila silenciosa

**Conferir:** 30 tentativas de login em loop (curl). Nunca receber 429 reprova.

### 12. Bot protection

- Formulário público (cadastro, contato, comentário) leva desafio invisível — Turnstile
  ou equivalente — e honeypot é complemento barato
- Verificação do desafio acontece **no servidor** (siteverify), não só no widget

**Conferir:** submeter o formulário por curl, sem passar pelo widget. Aceitou, reprovou.

### 14. Validação dos inputs

- Todo payload passa por schema no servidor (zod, joi, valibot…): tipo, tamanho, formato,
  e **rejeição de campo desconhecido** (o que também fecha o item 8)
- Validação do front é usabilidade; a do servidor é a que conta

**Conferir:** enviar payload com tipo errado e campo a mais em cada endpoint de escrita.
Esperado: 400 com mensagem controlada, nunca 500.

### 16. Restringir uploads

- Limitar tipo (por conteúdo/magic bytes, não só extensão) e tamanho; renomear o arquivo
  ao salvar (nome vindo do usuário não vira caminho)
- Armazenar fora da raiz pública — object storage (R2, S3) — e servir com
  `Content-Disposition` correto; upload nunca é executável

**Conferir:** subir um `.html` renomeado para `.png` e um arquivo acima do limite.
Qualquer um aceito e servido inline reprova.

## Saída e exposição

### 15. Não vazar conteúdo interno

- Erro em produção responde mensagem genérica — stack trace, query SQL e caminho de
  arquivo ficam no log do servidor, nunca na resposta
- Mensagem de login não diferencia "email não existe" de "senha errada"; endpoints não
  expõem lista de usuários ou emails sem necessidade

**Conferir:** forçar um erro 500 e um login inválido em produção; ler o corpo das
respostas procurando stack, SQL ou enumeração.

### 17. Trim nas respostas de API

- API devolve os campos que a tela usa — nunca o objeto do banco inteiro serializado
  (`SELECT *` → JSON é como hash de senha e token param no navegador)
- Todo endpoint tem um shape de resposta explícito (DTO, `select` com colunas nomeadas)

**Conferir:** abrir as respostas das rotas principais no DevTools e procurar campo que a
interface não usa — especialmente `password`, `hash`, `token`, custo interno.

## Transporte e infraestrutura

### 18. Security headers

- Mínimo: `Content-Security-Policy` (nem que comece só com `frame-ancestors 'none'`),
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
  e HSTS (item 19)
- No Cloudflare Pages, headers entram por arquivo `_headers` na raiz publicada

**Conferir:** `curl -I https://dominio` e conferir os quatro. Zero header de segurança
reprova.

### 19. Forçar HTTPS

- Todo HTTP redireciona para HTTPS (301) e `Strict-Transport-Security` com `max-age`
  de pelo menos 6 meses; sem conteúdo misto (recurso http:// em página https://)
- Cloudflare Pages entrega TLS por padrão — conferir mesmo assim o redirect e o HSTS em
  domínio customizado

**Conferir:** `curl -I http://dominio` (esperar 301 para https) e console do navegador
sem aviso de mixed content.

### 20. Scan de dependências

- `npm audit --audit-level=high` roda **automaticamente** no `engenharia:verify` quando o
  projeto tem dependências e lockfile — vermelho bloqueia a entrega. Stack não-Node
  declara o equivalente em `projects[].commands.audit` no `baseos.config.json`
- Lockfile commitado sempre; dependência nova se instala pelo nome exato (typosquatting
  vive de erro de digitação) e se avalia antes: manutenção, downloads, o que puxa junto

**Conferir:** `npm run engenharia:verify` verde com o gate `audit` presente na saída.
Gate ausente em projeto com dependências significa lockfile faltando — resolver isso
primeiro.

---

## Fora do escopo desta referência

Segurança do **workspace** (segredos do harness, permissões de agente, memória em
quarentena) é papel do `npm run seguranca` e das regras em `CLAUDE.md`. Backup e
restauração testada são cobrados pelo checklist do `/release`. LGPD e retenção de dados
são decisão de negócio — registrar em spec e `adrs/`, não aqui.
