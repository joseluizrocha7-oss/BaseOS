# BaseOS — Sistema Operacional de IA (White Label)

**Sistema operacional universal de projetos com IA — engenharia, marketing ou qualquer combinação.**

BaseOS transforma uma pasta em um cérebro digital dedicado ao que você quer realizar. Jogo, SaaS,
CRM, site, campanha, pesquisa e automação são exemplos, não limites. Cada instalação acumula
memória, histórico e contexto próprio.

100% **White Label**, compatível com múltiplos agentes (**Claude Code, Gemini CLI, Antigravity, Cursor e Codex**). Setup em menos de 10 minutos.

A V5 começa por uma única ação no agente: `/instalar`. O operador pode ser guiado nos pré-requisitos;
stack e ferramentas do projeto só são propostas depois da descoberta.

---

## ⚡ Por que usar o BaseOS?

- **Cérebro Único por Projeto:** Não reexplique objetivo, usuários, restrições ou decisões a cada conversa.
- **Estrutura Pronta para Produção:** Pastas organizadas para sites/LPs, campanhas pagas, SEO, posts, relatórios e reuniões.
- **Gates de Engenharia Executáveis:** Projetos locais podem declarar ou detectar lint, typecheck, testes, build e E2E, com evidência em JSON.
- **Multi-Agente & Agênte-Agnóstico:** Funciona nativamente com [AGENTS.md](AGENTS.md) e [CLAUDE.md](CLAUDE.md).
- **Práticas do Criador do Claude Code:** Incorpora verificação automática de entregas, planejamento obrigatório (spec-first) e foco na qualidade máxima ("slow is fast").
- **White Label Total:** a cópia nasce sem conta, remoto, domínio, autoria ou documento interno do modelo.

---

## 🚀 Como Funciona

```
Copiar pasta → renomear → abrir no agente → /instalar → descobrir → construir
```

Tudo que você produz fica registrado: reuniões, relatórios, campanhas, SEO, conteúdo, sites. A IA lê esse histórico antes de responder.

Para aplicações, o padrão é manter o código no mesmo workspace, em `apps/<nome>/`, e declarar
o projeto em `baseos.config.json`. O BaseOS detecta scripts Node e roda os gates sem usar shell:

```bash
npm run engenharia:doctor
npm run engenharia:verify
```

`doctor` só inspeciona. `verify` executa os gates e grava a evidência local em
`saidas/evidencias/`.

### Verificação pelo risco: trilha rápida ou completa

A bateria inteira em toda mudança atrasa a entrega. O `verify` aceita a trilha:

```bash
npm run engenharia:verify                         # completa: o comportamento de sempre
npm run engenharia:verify -- --trilha completa    # completa, por pedido
npm run engenharia:verify -- --trilha rapida      # só o que o projeto declara em verificacao.rapida
npm run engenharia:verify -- --trilha frente      # só a área de uma frente: verificacao.frente
npm run engenharia:verify -- --trilha auto        # olha os arquivos mudados e escolhe
npm run engenharia:verify -- --trilha auto --base origin/main
```

- **Rápida** (~15 min): tela, texto, layout e ajuste que não mexe em banco, autenticação, pagamento,
  integração externa (ERP, API), IA nem mensagem a terceiros. Roda antes de publicar na homologação.
  A bateria inteira roda depois de publicar, sem segurar.
- **Completa**: todo o resto, antes de publicar. **Produção é sempre a completa.**
- **Frente**: quem executa uma frente do `/paralelizar` testa só a área dela. A bateria inteira roda
  uma vez por rodada, na junção, por quem orquestra. No máximo 3 frentes em paralelo por máquina, cada
  uma com banco de teste próprio.
- **Auto**: junta os arquivos mudados (commits desde a base, árvore de trabalho e arquivos novos). Se
  algum casar com um caminho de risco, roda a completa; senão, a rápida. A saída diz a trilha e o
  arquivo que decidiu. A base é o upstream da branch, ou `origin/main`, ou `main`; `--base` troca.
- **Na dúvida, completa**: sem `verificacao.rapida` no projeto, sem Git, sem base ou sem arquivo
  mudado, o `auto` usa a completa. Sem `--trilha`, nada muda para quem já usa o BaseOS.
- A evidência grava a trilha de cada projeto. `--check-evidence` recusa a da rápida e a da frente:
  elas não provam release.

Cada projeto declara as trilhas no `baseos.config.json`. Comando é vetor de argumentos, sem shell; o
`npm` é resolvido no Windows, mas `npx` não: use `node` com o script (exemplo):

```json
{
  "id": "app", "type": "software", "root": "apps/app",
  "validation": { "profile": "frontend" },
  "verificacao": {
    "rapida": {
      "lint": ["npm", "run", "lint"],
      "typecheck": ["npm", "run", "typecheck"],
      "test:relacionados": ["node", "node_modules/vitest/vitest.mjs", "run", "--changed", "origin/main"],
      "build": ["npm", "run", "build"],
      "e2e": ["npm", "run", "e2e", "--", "--grep", "@principal"]
    },
    "frente": {
      "lint": ["npm", "run", "lint"],
      "typecheck": ["npm", "run", "typecheck"],
      "test:relacionados": ["node", "node_modules/vitest/vitest.mjs", "run", "--changed", "origin/main"],
      "build": ["npm", "run", "build"]
    },
    "completa": { "e2e": ["npm", "run", "e2e"] },
    "caminhosDeRisco": ["src/pedidos/**"]
  }
}
```

- `rapida` e `frente` rodam **só** o que declaram, todos obrigatórios. `completa` troca ou acrescenta
  comandos sobre os portões de hoje (detectados mais `commands`); sem ela, vale o que já valia.
- `audit` é automático e não se declara aqui.
- `caminhosDeRisco` soma aos padrões (globs `*`, `**`, `?`, `{a,b}`; sem barra, vale em qualquer
  profundidade). Padrões: migrações, `schema.prisma` e SQL; `auth` e pagamento; `api`, `erp`,
  integrações e webhooks; IA, WhatsApp e e-mail; `.env.example`; `package.json` e lockfiles;
  `wrangler.toml`, `vercel.json`, workers, Dockerfile e workflows. A lista está em
  `CAMINHOS_DE_RISCO_PADRAO` (`scripts/lib/engineering.js`).
- O `--doctor` valida o bloco e lista as trilhas declaradas.

### Portão automático da frente (hook `Stop`)

No Claude Code, o template liga um hook `Stop` em `.claude/settings.json`. Quando o agente principal
tenta encerrar, o hook roda a trilha `frente` do projeto (`verificacao.frente`: typecheck, testes
ligados aos arquivos mudados, lint e build, do jeito que o projeto declarar). Se algum gate falhar, o
hook sai com **código 2** e devolve o gate, o comando e o fim da saída: o agente continua e corrige.

- **Sem `verificacao.frente` no `baseos.config.json`, o hook não faz nada.** Também não roda sem
  arquivo mudado no projeto, sem a capability `engineering`, sem Git ou com evento ilegível. É hook
  de conveniência e falha aberta (ADR 0006): só falha real de gate bloqueia.
- Mantenha `verificacao.frente` leve. Ela roda a cada tentativa de encerrar em que o código mudou.
- O hook guarda, por sessão, o estado do código mudado. Código igual ao da última rodada verde não
  roda de novo. Falha repetida com código igual, depois de o agente já ter continuado uma vez, libera
  o encerramento com um aviso: sem laço.
- **Limites do Claude Code** (hooks reference, versão 2.1.325): depois de 8 bloqueios seguidos o
  Claude Code encerra o turno sozinho (a conta zera a cada chamada de ferramenta;
  `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` muda o limite). O `Stop` não roda quando o usuário interrompe,
  e erro de API dispara `StopFailure`. Subagente dispara `SubagentStop`, que **não** está ligado:
  subagentes de uma onda dividem a árvore de trabalho, e o portão de um barraria pelo código ainda
  não pronto do outro. Subagente roda `--trilha frente` à mão.
- O `timeout` do hook é 900 s; o de cada gate vem de `execution.timeoutMs` do projeto.

**Como desligar** (do mais estreito ao mais largo):

1. Uma sessão: `BASEOS_PORTAO_FRENTE=0 claude` (valem `0`, `off`, `false`, `nao`).
2. Uma máquina ou um clone, sem mexer em arquivo versionado: `.claude/settings.local.json` com
   `{"env": {"BASEOS_PORTAO_FRENTE": "0"}}`.
3. Um projeto: apague `verificacao.frente` do `baseos.config.json`.
4. Todos os hooks: `{"disableAllHooks": true}` em `.claude/settings.local.json`. Isso desliga também
   as travas de quarentena e de publicação, e o `npm run seguranca` avisa enquanto estiver assim.

Não apague a entrada `Stop` do `.claude/settings.json`: o `sincronizar` recoloca o hook do produto.

### Comece pelo problema, não pelo tipo nem pela stack

O BaseOS aceita descrição livre e traz blueprints opcionais para site, landing page, SaaS, ERP e
automação. Eles criam o
briefing, o contexto local, a spec e o registro no manifesto sem escolher framework, banco ou deploy
antes de entender o problema:

```bash
npm run projeto -- listar
npm run projeto -- criar --tipo saas --nome meu-produto --objetivo "Resolver um problema mensurável"
npm run projeto -- criar --nome meu-jogo --natureza "Jogo cooperativo" --objetivo "Publicar uma demo jogável"
```

Depois da spec, decisões caras viram ADR e a implementação declara gates executáveis. Assim, o
mesmo método atende desde uma página simples até um sistema com módulos e auditoria sem fingir que
todos precisam da mesma arquitetura.

### Governança do harness

Três comandos nativos mantêm o sistema legível e seguro, sem instalar dependência externa:

```bash
npm run seguranca                 # permissões, segredos, hooks e sinais de injeção
npm run contexto                  # contexto base estimado por assistente
npm run memoria -- listar         # aprendizados em quarentena
```

Um aprendizado inferido entra com `npm run memoria -- propor ...` e só vira memória autoritativa
depois de `npm run memoria -- aprovar <id>`. Rejeições continuam registradas para auditoria. A
fronteira do `propor` recusa padrão de segredo e texto acima de 12.000 caracteres; o scanner é
somente leitura, varre também `_memoria/` e nunca imprime o valor completo de um segredo encontrado.

No Claude Code, duas regras deixam de depender só de instrução (ADR 0006): um hook recusa escrita
direta em `_memoria/pendentes.md` e outro pede confirmação para qualquer forma de chamar
`scripts/postar-*.js`. Os dois falham fechado: se não conseguem ler o evento, recusam ou perguntam.
Para desligar de propósito, `{"disableAllHooks": true}` em `.claude/settings.local.json` — o
`npm run seguranca` avisa enquanto estiver assim. Codex e Gemini seguem só com a regra em prosa.

O `npm run verificar` também confere a sintaxe de todo JavaScript em `scripts/` com `node --check`,
e o `npm run engenharia:verify` roda o mesmo gate `syntax` em projeto com JavaScript — sem instalar
linter.

Para memória **episódica** de sessão (o que aconteceu dentro das conversas, entre harnesses e
máquinas), existe integração opcional com o ai-memory via MCP — receita e limites em
[templates/referencias/memoria-episodica.md](templates/referencias/memoria-episodica.md).

### Segurança no auto mode

O BaseOS não altera `~/.claude/settings.json` durante a instalação. Regras globais afetariam todos
os projetos da máquina, não apenas o cliente atual. As ações externas usam duas barreiras locais:
aprovação explícita do conteúdo e dos canais na conversa e `permissions.ask` para o comando de
publicação. Regras pessoais ou corporativas de `autoMode` são uma configuração opcional do operador.

O `rm -rf` saiu do `deny` na 7.0.0: o `deny` vence o modo sem confirmação e travava limpeza
legítima (`node_modules`, `dist`, pasta temporária) em sessão sem ninguém no teclado. No lugar,
o hook `proteger-apagar` (`PreToolUse`, Bash e PowerShell) nega só o apagar recursivo que não tem
volta: raiz do disco, pasta pessoal e as de 1º nível dela, raiz de repositório e `.git`.

### Mods do Claude Code

A pasta `mods/` traz 6 mods (plugins de hooks do Claude Code), listados no marketplace
`.claude-plugin/marketplace.json`. São opcionais e não entram sozinhos: cada operador instala os
que quiser, uma vez por máquina.

| Mod | O que faz |
|---|---|
| `guarda-lgpd` | Nega, sem pergunta, gravar CPF válido, celular ou e-mail real em teste, seed, exemplo, pasta publicada ou exportação |
| `guarda-acento` | Nega texto com acento por heredoc, `printf`, `echo >`, `tee` ou `sed -i` no Git Bash, e `Set-Content` sem `-Encoding utf8` |
| `blast-radius` | Pede confirmação antes de comando destrutivo (SQL, git, deploy), com a lista dos alvos. Não pergunta antes de apagar arquivo: fora do BaseOS, sem o `proteger-apagar`, nada segura apagar. Para ter a pergunta, ligue `ASK_FILE_REMOVAL` em `mods/blast-radius/hooks/detect.ts` |
| `frentes` | Várias sessões na mesma pasta: a que chega depois entra num worktree com `.env`, dependências e porta próprios. Limita a 3 frentes. `/frentes juntar` e `/frentes fechar` |
| `faixa-producao` | Faixa vermelha quando um comando atinge produção, com a situação da prova de homologação do commit. Não bloqueia |
| `reflect` | Detecta correção do operador e oferece transformar em regra de `_memoria/`, gravada só depois da confirmação |

Instalação, na pasta do template:

```
claude plugin marketplace add .
claude plugin install guarda-lgpd@baseos-mods
claude plugin install guarda-acento@baseos-mods
```

Repita o `install` para cada mod. Com acesso ao repositório do template no GitHub, troque o `.`
por `<dono>/<repositório>`. Depois de atualizar o template, rode `claude plugin update`.

Se a máquina já tem um mod de mesmo nome por outro marketplace, instale só um dos dois: os hooks
rodariam 2 vezes. Testes de cada mod: `claude plugin test mods/<mod>`.

---

## 💻 Instalação & Setup

### Pré-requisitos

- [Node.js LTS](https://nodejs.org) + npm — rodam os scripts do núcleo; não definem a stack do projeto
- [Git](https://git-scm.com/downloads) — cria o histórico local limpo da nova cópia
- Um assistente de IA: [Claude Code](https://claude.com/claude-code), Gemini CLI, Antigravity, Cursor ou Codex
- `gh` (GitHub CLI) — opcional, encurta o `/salvar` para a nuvem

Python e pip não são requisitos do núcleo. Instale-os somente quando uma aplicação Python realmente
fizer parte do workspace; o `/instalar` verifica as ferramentas conforme as capabilities escolhidas.

### Criando um workspace para qualquer projeto

1. **Copie a pasta do BaseOS e renomeie** — cada projeto é uma cópia independente:
   ```bash
   Copy-Item -Recurse <pasta-baseos> <nome-do-projeto>
   ```

2. **Abra a pasta no Claude Code, Codex, Gemini ou agente compatível e rode `/instalar`.** O agente
   confere Node/npm/Git, pergunta o que você quer criar, limpa a identidade do modelo, conduz a
   entrevista e só então propõe stack, ferramentas e próximos passos.

3. **Confira:** abra uma conversa nova e digite `/abrir`. O sistema deve devolver um resumo do
   projeto sem você explicar novamente.

---

## 📊 Inteligência Acumulada por Pasta

| O que você registra | Onde | O que a IA aprende |
|---|---|---|
| Configurações da Agência | `baseos.config.json` | Branding da agência e regras White Label |
| Projeto e resultado | `_memoria/projeto.md` | O que será criado, para quem, restrições e sucesso |
| Negócio e público | `_memoria/empresa.md` | Produto, diferenciais, perfil de cliente |
| Concorrência | `_memoria/mercado.md` | Posicionamento, oportunidades, ameaças |
| Tom de voz | `_memoria/preferencias.md` | Como comunicar, o que evitar |
| Foco atual | `_memoria/estrategia.md` | Prioridades, metas, prazos |
| Decisões tomadas | `_memoria/decisoes.md` | O que já foi decidido ou descartado — evita repetir sugestão |
| Infraestrutura | `_memoria/stack.md` | Ferramentas, integrações e hospedagem |
| Alegações | `_memoria/alegacoes.md` | O que o negócio pode afirmar com prova e o que ainda não |
| Aprendizados propostos | `_memoria/pendentes.md` | Quarentena não autoritativa até aprovação humana |
| Identidade Visual | `identidade/design-guide.md` | Cores, tipografia e guia visual |
| Reuniões | `reunioes/` | Decisões tomadas, direções combinadas |
| Resultados | `relatorios/` | O que funcionou, ROI e performance |
| Anúncios | `ads/` | Criativos, públicos, campanhas |
| SEO | `seo/` | Palavras-chave, auditorias e gaps |
| Sites e LPs | `sites/` | Sites deployados no Cloudflare Pages |
| Especificações | `specs/` | O que a aplicação precisa fazer e como se confere |
| Arquitetura | `adrs/` | Por que o sistema é assim, e o que foi descartado |
| Versões | `releases/` | O que subiu, quando, e como voltar atrás |
| Projetos e gates | `baseos.config.json` | Onde está o código e quais provas precisam passar |

---

## 🌐 Deploy de Sites (Cloudflare Pages)

Cada site ou landing page é mantida em sua própria subpasta dentro de `sites/`:

```
sites/
├── principal/        ← site institucional
├── lp-produto-a/     ← landing page A
└── lp-produto-b/     ← landing page B
```

No Cloudflare Pages, crie um projeto por site apontando para a subpasta correspondente. O restante do repositório nunca é exposto publicamente.

Ao criar um site novo, copie `templates/site-base/` para dentro de `sites/<nome>/` como ponto de partida — HTML + CSS vanilla, responsivo, com dark/light mode já pronto — em vez de construir a estrutura do zero.

---

## 🛠️ Skills Disponíveis

<!-- BASEOS:SKILLS:INICIO -->

### Núcleo & Qualidade
- `/instalar` — Entrada universal: descobre o projeto, prepara a cópia e propõe a stack
- `/abrir` — Carrega o contexto antes de sessões estratégicas
- `/atualizar` — Varre o workspace e atualiza os arquivos de memória
- `/salvar` — Commit + push no repositório do cliente
- `/verificar` — Verificação de integridade: memória, índice de skills, versão e entregas
- `/planejar` — Elabora plano de implementação e especificação técnica antes da execução
- `/mapear-rotinas` — Transforma tarefas repetitivas em novas skills
- `/atualizar-baseos` — Sincroniza um workspace de cliente com a versão atual do template

### Clientes & Projetos
- `/novo-projeto` — Inicia uma frente livre ou acelerada por blueprint

### Conteúdo & Estratégia
- `/diagnostico` — Leitura completa do histórico e diagnóstico estratégico
- `/reuniao` — Registro estruturado de reunião, com captura de decisões
- `/resumo-semanal` — Boletim executivo da semana pronto pra mandar pro cliente
- `/carrossel` — Criação de carrossel 1080x1350 + legenda
- `/publicar-tema` — Artigo de blog + carrossel + 3 legendas num comando
- `/aprovar-post` — Com os adaptadores configurados, publica o artigo e as peças após confirmação explícita
- `/responder-avaliacoes` — Redige resposta individual para cada review do Google
- `/seo` — Auditoria e fluxo completo de SEO em 8 passos
- `/anuncio-google` — Campanha em CSV para Google Ads Editor
- `/relatorio-ads` — Leitura de exports do Google/Meta Ads e relatório de ROI

### Produto Digital
- `/adr` — Registro de decisão de arquitetura: o que foi decidido, o que foi descartado e o que custa
- `/release` — Fechamento de versão: nota pra quem usa, checklist de deploy e caminho de volta
- `/paralelizar` — Quebra um lote de tarefas em ondas seguras e dispara os agentes juntos
- `/depurar` — Causa raiz antes de correção: nada de remendo em sintoma
- `/tdd` — Teste antes do código, e visto falhando — teste que você não viu falhar não prova nada

### Produção & Comunicação
- `/proposta` — Proposta comercial em HTML responsivo
- `/analisar-dados` — Interpreta CSV, XLSX ou PDF e devolve leitura executiva
- `/email-profissional` — Email pronto pra enviar, calibrado ao destinatário

<!-- BASEOS:SKILLS:FIM -->

---

## 📜 Licença

O uso do BaseOS é regido pela [LICENCA.md](LICENCA.md): white label liberado para os seus clientes, revenda e
redistribuição do template proibidas. Suporte e atualizações pelo canal informado na compra ou em
`baseos.config.json`.
