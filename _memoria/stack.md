# Stack

> Ferramentas, integrações e serviços ativos nesse projeto.
> O BaseOS lê esse arquivo antes de sugerir soluções técnicas , evita recomendar
> o que já existe ou o que é incompatível com a infraestrutura atual.

## Deploy e hospedagem

- **Site/LPs:** Cloudflare Pages · projeto ativo em `sites/lp-amil-sp/` (o build do `node build.mjs` escreve na raiz da pasta, que é o que sobe). `sites/santa-saude/` é do ciclo anterior e está parado
- **Projeto no Pages:** `lp-amil-sp` (conta `rochadigitalstudio@gmail.com`, id `5526e638...`), com `amilspsaude.com.br` e `www` já ligados. Deploy por upload direto:
  `npx wrangler pages deploy <pasta> --project-name=lp-amil-sp --branch=main`
- **Nunca publicar a pasta do projeto crua.** Ela guarda `cidades.json` (que tem o preço de venda), `PENDENCIAS.md`, `build.mjs` e os `_template*.html`, e o Pages serve tudo que sobe. Em 25/08/2026 esses três estavam públicos respondendo 200. Montar uma pasta só com o site (páginas, `img/`, `css/`, `fonts/`, `robots.txt`, `sitemap.xml`, `llms*.txt`, `_redirects`) e publicar essa
- **Backend/Workers:** Cloudflare Workers (quando necessário para proxy de leads/formulários)
- **Domínio:** `amilspsaude.com.br`, registrado no Registro.br no CNPJ da ABR (28.708.864/0001-81), com a Rocha Digital como contato técnico. R$ 40,00/ano, repassado ao cliente
- **Estrutura de URLs:** subpastas por praça no mesmo domínio, `/`, `/abc/`, `/campinas/`, `/sorocaba/` (gerada e desligada), `/institucional/`, mais as páginas de apoio `/sobre/`, `/operadoras/`, `/para-empresas/`, `/para-voce/`, `/contato/`. Trocar de domínio é uma linha em `sites/lp-amil-sp/cidades.json` mais rebuild e 301
- **Domínios antigos:** `vendasonlinesantacasasaude.com.br` e `vendasonlinetrasmontano.com.br` seguem com a Agência Lidade, fora do nosso escopo
- **DNS:** zona na Cloudflare (conta Rochadigitalstudio, plano free), nameservers `peter.ns.cloudflare.com` e `nucum.ns.cloudflare.com` já apontados no Registro.br. Em propagação desde 25/08/2026, o Registro.br marca a delegação como em transição (janela de 1 a 24h). Nenhum Worker nem projeto de Pages conectado ainda
- **Repositório:** Git local (BaseOS v2.4.0)

## Pagamentos e checkout

- N/A (Contratação via proposta digital da operadora / corretora)

## Email e comunicação

- **WhatsApp Business:** `(13) 98850-9532` (Audrey / ABR Corretora)

## CRM e leads

- **Canal de Entrada:** WhatsApp Business com formulário de pré-qualificação
- **Planilhas:** Google Sheets para controle de cotações e leads gerados

## Anúncios pagos

- **Google Ads:** conta **524-461-9943** (ABR Corretora), acesso concedido à Rocha Digital em 25/08/2026 pelo login `rochadigitalstudio@gmail.com`. Cinco campanhas herdadas do ciclo anterior, **todas pausadas**, com anúncios em revisão (inclui `[ABR] - SAUDE - PESQUISA - CAMPINAS` e `[ABR] - SAUDE - PESQUISA - SOROCABA`). Sem veiculação e sem custo no período
- **Tag de conversão:** `AW-18410292398`, confirmada pela API na própria conta 524-461-9943 (`conversion_tracking_id`). O `AW-11191172944` que constava aqui era de outra conta e foi descartado
- **Ação de conversão:** `Lead WhatsApp - Amil SP`, id 7733846833, tipo clique em página, categoria CONTACT, rótulo `rEggCLHG5OccEK6J28pE`. **No ar nas 10 páginas** desde 25/08/2026, disparando tanto nos formulários da LP quanto em qualquer link de WhatsApp das páginas internas
- **Acesso programático:** API do Google Ads via `google-ads` (Python), credenciais em `A virada/Corretora Saude/google-ads.yaml`, versão de API v25. Serve para auditar reprovação, verba e destino sem depender do painel
- **Meta Ads:** Planejado para fase posterior de retargeting e captação PME
- **Conversão principal:** Clique para cotação no WhatsApp e envio de formulário de contato
- **Padrão de UTM:** `utm_source=google&utm_medium=cpc&utm_campaign={campaign_name}&utm_term={keyword}` (sempre minúsculas)

## Busca e indexação

- **Desempenho:** medido com Lighthouse em 25/08/2026, mobile **97** na home e **98** em `/contato/`. Duas decisões sustentam esse número e não devem ser revertidas sem medir de novo: o gtag carrega na primeira interação (carregamento imediato custa 410ms e 8 requisições externas) e as fontes Sora e Inter são servidas de `/fonts/` com `@font-face` embutido no HTML, não do `fonts.googleapis.com`
- **Google Search Console:** a configurar na propriedade de domínio `amilspsaude.com.br` (verificação por DNS, cobre as subpastas de todas as praças)
- **Sitemap:** `https://amilspsaude.com.br/sitemap.xml`, gerado pelo `build.mjs` a partir das cidades com `ativo: true`
- **Rastreadores de IA:** Liberados no robots.txt

## Analytics e monitoramento

- **Google Analytics 4 (GA4):** a criar. Nada instalado na LP até agora, decidir entre gtag nativo (mais rápido, e a LP vive de PageSpeed) e GTM
- **Google Tag Manager:** Para disparo de eventos de conversão no WhatsApp

## IA e automação

- **IA dentro do CRM:** análise de abordagem do lead pelo **Gemini**, modelo
  `gemini-3.6-flash` (variáveis `GEMINI_API_KEY` e `GEMINI_MODEL` na Vercel).
  Escolhido por medição: `gemini-2.5-pro` e `2.5-flash` foram recusados pela própria
  API ("no longer available to new users"), e os preview 3.1 e 3.7 devolveram 503.
- **Regra que não muda com o fornecedor:** telefone e e-mail **não** são enviados à
  API de IA. Vai o primeiro nome, a etapa, o valor e o histórico escrito pelo corretor.
  E o prompt proíbe inventar preço, carência ou cobertura.

- **BaseOS:** Orquestração de campanhas, redação de anúncios e código web

---

## CRM (aplicacao)

- **Repositorio:** `A virada/CRM ABR` (fora do workspace, conforme regra do BaseOS)
- **Stack:** Next.js 15 (App Router, Server Actions) · React 19 · Tailwind 4 · Drizzle ORM
- **Banco:** Neon Postgres, plano Launch, regiao `aws-sa-east-1` (Sao Paulo). **A regiao nao pode ser trocada depois de criado o projeto**
- **No ar em:** `https://crm-abr.vercel.app` (projeto `crm-abr`, conta Vercel `swipes-dev`), desde 26/08/2026. O `crm.amilspsaude.com.br` fica ativo assim que existir o registro **A `crm` -> `76.76.21.21`** na Cloudflare, em modo **DNS only**, sem proxy. `amilspsaude.com.br/admin-leads` já redireciona para lá
- **Variáveis de produção:** `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `LEAD_CORRETORA_ID=1`, `LEAD_ORIGENS_PERMITIDAS=https://amilspsaude.com.br,https://www.amilspsaude.com.br`. **Sem `INGEST_TOKEN` de propósito:** página estática não guarda segredo, então token no HTML seria segredo publicado. A porta é a lista de origens, mais armadilha e limite por IP
- **Banco:** projeto Neon `amilspsaude` (`winter-moon-51813615`), `aws-sa-east-1`, Postgres 18, 16 tabelas migradas
- **Usuários criados:** `contato@amilspsaude.com.br` (Audrey) e `joseluizrocha7@gmail.com`, os dois gestores da corretora id 1
- **Hospedagem:** Vercel **Pro** (o Hobby proibe uso comercial e nao tem DPA), com `vercel.json` fixando `gru1`
- **Autenticacao:** Better Auth 1.7.1, self-hosted no mesmo Postgres. Sem cadastro publico: usuario entra por `npm run criar-usuario`
- **Autorizacao:** `src/lib/dal.ts`. Toda Server Action chama `exigirSessao()` na primeira linha. Middleware so redireciona
- **Variavel `CRON_SECRET`:** exigida pela rota `/api/cron/expurgo`, agendada em `vercel.json` para as 6h. O `matcher` do middleware precisa excluir `api/cron`, senao o agendamento da Vercel leva 307 para o login e nunca executa
- **Expurgo LGPD roda em simulacao:** lista candidatos e nao apaga nada. Ligar a exclusao de verdade e decisao a ser tomada depois de revisar a politica de retencao, porque remove beneficiarios, documentos e historico sem volta
- **Fuso fixo em `src/lib/datas.ts`:** toda data de tela e formatada em `America/Sao_Paulo`. `toLocaleDateString` sem fuso usa o relogio do servidor, que na Vercel e UTC, e a corretora leria tres horas a mais. Nao aparece no desenvolvimento porque a maquina daqui ja esta em Sao Paulo
- **Criterio por etapa (`src/lib/crm-rules.ts`):** avisa no funil comercial, bloqueia na implantacao. Barrar o card no funil ensina a preencher qualquer valor para destravar a tela; na implantacao o registro e a realidade e o bloqueio protege comissao de estorno
- **Recusa de Server Action vai como valor de retorno, nunca `throw`:** em producao o Next apaga a mensagem da excecao e entrega so um digest, entao a pessoa e barrada sem saber do que
- **Ordem dos cards (`leads.ordem`, migracao 0003):** a corretora arrasta para cima e para baixo e a posicao fica gravada. Nulo primeiro na ordenacao, de proposito: lead recem chegado, e coluna que ninguem organizou, aparecem no topo. Mudar de etapa zera a `ordem`, e reordenar **nao** toca `ultimaMovimentacao`, senao o alerta de card parado seria apagado por quem so organizou a fila
- **Cast `::int` em `case` gerado por `sql`:** o driver do Neon manda todo parametro como texto e o Postgres infere o `case` como text. Sem `(case ... end)::int` a gravacao falha, e nem typecheck nem build acusam
- **Operadoras:** so **Amil** cadastrada, decisao do usuario (ver `decisoes.md`). Catalogo em banco, nada fixo em codigo: a segunda operadora e uma linha na tela Operadoras, sem deploy
- **Filtro de leads vive na URL** (`/leads?atrasados=1`, `?etapa=`, `?busca=`), nao em estado de componente: o link e salvavel e serve de atalho, e o alerta do painel ja aponta para o filtro certo. Valor invalido na URL e ignorado, nunca derruba a tela
- **Excluir lead:** so gestor, e o nome tem que ser digitado igual ao cadastro; as duas travas sao conferidas **no servidor**, porque Server Action e endpoint POST publico. Cascade leva beneficiarios, documentos, eventos, comissoes e o consentimento. Auditoria e gravada antes do delete, com nome e etapa. Quando o dado precisa sumir mas o contrato precisa ficar, o caminho e a anonimizacao em Privacidade
- **`scripts/verificar-guardas.mjs` tinha ponto cego:** procurava a primeira `{` depois do parenteses, entao valor padrao de objeto na assinatura (`fn(x: T = {})`) passava por corpo da funcao e reprovava action correta. Corrigido para fechar a lista de parametros antes
- **Testes:** `npm test` (node --test, sem framework). Import relativo em teste precisa da extensao `.ts` explicita
- **Entrada de lead:** `POST /api/lead`, com origem de campanha e consentimento gravados no mesmo POST
- **Verificacao:** `npm run verificar` falha se alguma action ficar sem guarda

### Formulários do site e prova de consentimento (26/08/2026)

- **Os 7 formulários do site postam em `/api/lead`.** Eram 2 (home e modal da
  home); as 6 páginas institucionais capturavam contato e abriam só o WhatsApp,
  sem gravar nada. O `registrarLead` delas vive num bloco `<script>` único,
  inserido pelo `build.mjs` em cada template, e cada handler chama uma linha
- **O texto do consentimento é lido da página, não escrito no código.** O aviso
  carrega `data-aviso-privacidade`, e o `registrarLead` manda o `innerText` dele
  para o CRM. Mudando a redação do aviso, a prova acompanha sozinha. Mudando o
  atributo, o envio cai no texto padrão e a prova deixa de bater com a tela
- **Página nova no site:** criar `_template_<nome>.html` e registrar em
  `paginasInstitucionais` no `build.mjs`. Ele copia o arquivo inteiro, sem
  substituir marcador nenhum, diferente do `_template.html` das LPs
- **`leads.origem` fica `null` em todo lead vindo do site.** A rota calcula
  `origemDaUtm()` mas só usa o valor no espelho da planilha; o insert não grava
  a coluna. A planilha mostra "Google Ads" e o CRM mostra vazio, e o filtro de
  origem da tela de Leads não encontra esses leads. Correção é uma linha
- **O formulário de PME (`/para-empresas/`) não pede o nome da pessoa**, só o da
  empresa, e é ele que vai como `nome` do lead. A faixa de vidas ("2 a 5 vidas")
  e a mensagem do formulário de contato ficam só no WhatsApp: `/api/lead` não
  aceita campo de texto livre
