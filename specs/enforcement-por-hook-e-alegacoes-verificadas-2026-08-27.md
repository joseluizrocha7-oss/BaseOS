# Enforcement por hook e alegações verificadas — 2026-08-27

## Objetivo

Implementar as duas capacidades decididas na ADR 0006, com código próprio e sem dependência ou
cópia do `vibe-coding-toolkit` nem do `buscandomilhao`:

1. hooks `PreToolUse` do Claude Code que transformam em trava estrutural duas regras que hoje
   vivem em prosa: escrita exclusiva por CLI em `_memoria/pendentes.md` e checkpoint obrigatório
   em qualquer invocação dos scripts de publicação;
2. registro de alegações por cliente (`_memoria/alegacoes.md`), lido pelas skills que produzem
   texto em nome da marca e pelo agente `revisor`.

## Limites da entrega

- Hooks existem só no Claude Code. Codex e Gemini seguem com a regra em prosa; a spec não finge
  paridade.
- Nenhuma configuração global do comprador é criada ou alterada; só `.claude/settings.json` do
  workspace.
- O hook não lê `_memoria/alegacoes.md` nem julga conteúdo: decisão sobre o que o texto afirma é
  das skills e do `revisor`. Hook trava mecanismo, não redação.
- Os dois hooks são fail-closed por decisão da ADR. Qualquer hook futuro que não seja trava de
  segurança nasce fail-open, e a escolha fica documentada junto do código.
- Esta implementação não fecha release por conta própria.

## Contrato do harness (verificado em 2026-08-27 na documentação oficial)

- `PreToolUse` recebe JSON em stdin com `session_id`, `cwd`, `permission_mode`,
  `hook_event_name`, `tool_name` e `tool_input`. Para `Edit`, `Write` e `MultiEdit`, o alvo
  está em `tool_input.file_path`; para `Bash`, o comando está em `tool_input.command`.
- Saída estruturada preferida: exit 0 com JSON
  `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny"|"ask"|"allow","permissionDecisionReason":"..."}}`.
  Exit 2 também bloqueia, com stderr entregue ao agente como motivo.
- Matcher aceita `Edit|Write|MultiEdit` e `Bash`. `timeout` é em segundos (padrão 600).
- No Windows, comando de hook roda via Git Bash ou PowerShell; `file_path` pode chegar com
  barra invertida e precisa ser normalizado.
- **Não documentado:** se hooks em `.claude/settings.local.json` se mesclam ou substituem os de
  `.claude/settings.json`. T02 resolve isso empiricamente antes de definir como desligar um hook.

## Arquitetura

- `scripts/lib/hooks.js`: funções puras — leitura tolerante do evento (`JSON.parse("null")`
  devolve `null` sem lançar; tratar como evento inutilizável), normalização de caminho
  (barras, relativo/absoluto contra `cwd`), `decidirEscritaQuarentena(filePath, cwd)` e
  `decidirComandoPublicacao(command)`, montagem do JSON de decisão.
- `scripts/hooks/proteger-quarentena.js`: CLI `PreToolUse` para `Edit|Write|MultiEdit`.
  Alvo `_memoria/pendentes.md` → `deny`, motivo aponta `npm run memoria -- propor|aprovar|rejeitar`.
  Qualquer outro arquivo → sem objeção. Evento inutilizável → `deny` com instrução de como
  desligar.
- `scripts/hooks/checkpoint-publicacao.js`: CLI `PreToolUse` para `Bash`. Comando que contenha
  `scripts/postar-instagram.js`, `scripts/postar-facebook.js` ou o padrão `postar-*.js` em
  qualquer forma (`node`, `npm run`, `cd` encadeado, com ou sem `--env-file`) → `ask`, motivo cita
  a regra de aprovação explícita do `CLAUDE.md`. Outros comandos → sem objeção. Evento
  inutilizável → `ask` (o pior caso é uma pergunta a mais, nunca uma publicação a menos).
- `.claude/settings.json`: bloco `hooks.PreToolUse` com os dois matchers e `timeout: 10`;
  `permissions.ask` atual permanece (redundância deliberada).
- `scripts/lib/governance.js`: `analisarSeguranca` passa a conhecer os hooks esperados do
  produto — presentes: OK; ausentes ou apontando para outro comando: AVISO nomeado
  (`SEG_HOOK_ENFORCEMENT_AUSENTE`), nunca ALERTA, para não travar empacotamento de quem desligou
  de propósito. `SEG_DESTRUCTIVE_COMMAND` continua valendo para qualquer hook.
- `scripts/verificar.js`: linha de status dos hooks de enforcement ao lado das três governanças.
- `_memoria/alegacoes.md`: stub com duas seções. **Comprovadas** — cada linha com alegação, fonte
  da prova (URL, documento, número) e data da verificação. **A comprovar** — alegação e o que
  falta para virar prova. Cabeçalho explica a regra em duas frases.
- Skills e agentes: `/instalar` (duas perguntas novas na entrevista e gravação do arquivo),
  `/abrir` (lê o arquivo junto com o resto da memória), `/atualizar` (alegação com prova vencida
  ou contradita por relatório vira proposta de correção), as seis skills de conteúdo e a lente
  "Entrega ao cliente" do `revisor` (confere cada promessa do texto contra o arquivo).
- Distribuição e sync: `_memoria/alegacoes.md` entra em `REQUIRED_FILES` e em `ADITIVOS`; o
  sync propaga o bloco `hooks` do `settings.json` sem sobrescrever `permissions` do cliente.

## Critérios de aceite

1. `Edit`, `Write` ou `MultiEdit` em `_memoria/pendentes.md` é negado com motivo que cita
   `npm run memoria`; caminho relativo, absoluto, com barra normal ou invertida — todos
   reconhecidos.
2. Escrita em qualquer outro arquivo de `_memoria/` e do workspace passa sem interferência.
3. Comando Bash que invoque script de publicação em qualquer forma devolve `ask` com o motivo;
   comando sem script de publicação passa. Casos mínimos no teste: `node --env-file=.env
   scripts/postar-instagram.js`, `node scripts/postar-facebook.js`, `npm run postar`, `cd scripts
   && node postar-instagram.js`.
4. stdin vazio, literal `null` ou JSON inválido: quarentena → `deny`, publicação → `ask`, ambos
   com mensagem dizendo como desligar o hook.
5. Cada hook termina em menos de 1 segundo e não escreve nada em stdout além do JSON de decisão.
6. `npm run seguranca` termina sem ALERTA com os hooks do produto; hook esperado ausente gera
   AVISO nomeado, não ALERTA.
7. `npm run memoria -- propor|aprovar|rejeitar` continua funcionando: o hook é do Claude Code e
   não afeta o CLI do Node — teste cobre a escrita pelo CLI.
8. `_memoria/alegacoes.md` existe no template, é obrigatório na distribuição, é aditivo no sync
   (nunca sobrescreve o do cliente) e sobrevive ao `init:cliente` na jornada do comprador.
9. As seis skills de conteúdo e o `revisor` referenciam `_memoria/alegacoes.md` com a regra "só
   afirma o comprovado; a comprovar → pedir a prova"; um teste de política (no molde de
   `politica-publicacao.test.js`) garante o texto em `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` e nas
   skills.
10. `/instalar` faz as duas perguntas de alegações e grava o arquivo com a fonte da prova.
11. Comportamento de mesclagem de hooks entre `settings.json` e `settings.local.json` verificado
    empiricamente e registrado; o manual explica como desligar um hook de acordo com o
    resultado.
12. `npm test`, `npm run verificar`, `npm run seguranca`, smoke test e jornada do comprador passam
    no template limpo.

## Tarefas

### T01 — Decisão e contrato

- **Arquivos:** esta especificação,
  `adrs/0006-adotar-hooks-de-enforcement-e-registro-de-alegacoes-sem-incorporar-toolkits.md`,
  `ROADMAP.md`
- **Depende de:** nada

### T02 — Verificação empírica do harness

- **Arquivos:** `saidas/evidencias/hooks-claude-code-2026-08-27.md`
- **Depende de:** T01
- Conferir no Claude Code instalado: mesclagem local × projeto, formato real de `file_path` no
  Windows, comportamento de `ask` vindo de hook. Registrar comandos e saídas.

### T03 — Regras puras com TDD

- **Arquivos:** `scripts/lib/hooks.test.js`, `scripts/lib/hooks.js`
- **Depende de:** T02

### T04 — Hooks e configuração

- **Arquivos:** `scripts/hooks/proteger-quarentena.js`, `scripts/hooks/checkpoint-publicacao.js`,
  `.claude/settings.json`
- **Depende de:** T03

### T05 — Scanner e verificador

- **Arquivos:** `scripts/lib/governance.js`, `scripts/lib/governance.test.js`, `scripts/verificar.js`
- **Depende de:** T04

### T06 — Registro de alegações nas skills e agentes

- **Arquivos:** `_memoria/alegacoes.md`, `.claude/skills/instalar/SKILL.md`,
  `.claude/skills/abrir/SKILL.md`, `.claude/skills/atualizar/SKILL.md`,
  `.claude/skills/carrossel/SKILL.md`, `.claude/skills/publicar-tema/SKILL.md`,
  `.claude/skills/anuncio-google/SKILL.md`, `.claude/skills/proposta/SKILL.md`,
  `.claude/skills/responder-avaliacoes/SKILL.md`, `.claude/skills/email-profissional/SKILL.md`,
  `.claude/agents/revisor.md`, `scripts/politica-alegacoes.test.js`
- **Depende de:** T01

### T07 — Distribuição e sincronização

- **Arquivos:** `scripts/lib/distribution.js`, `scripts/lib/distribution.test.js`,
  `scripts/sincronizar.js`, `scripts/sincronizar-governance.test.js`, `scripts/empacotar.js`
- **Depende de:** T04, T06

### T08 — Instruções e documentação

- **Arquivos:** `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `README.md`, `manual.html`,
  `.claude/skills/verificar/SKILL.md`
- **Depende de:** T05, T07

### Ondas

| Onda | Tarefas | Observação |
|---|---|---|
| 1 | T01 | feito nesta sessão |
| 2 | T02, T06 | arquivos disjuntos; T06 não depende dos hooks |
| 3 | T03 | |
| 4 | T04 | |
| 5 | T05, T07 | arquivos disjuntos |
| 6 | T08 | |

## Plano de verificação

- teste vermelho e verde de `scripts/lib/hooks.test.js`, com eventos simulados por stdin
  (`echo '<json>' | node scripts/hooks/proteger-quarentena.js`) cobrindo os critérios 1 a 5;
- teste manual no Claude Code: tentar `Edit` em `_memoria/pendentes.md` (espera-se recusa com
  motivo) e um comando de publicação em forma variante (espera-se o prompt de confirmação);
  registrar em `saidas/evidencias/`;
- `npm.cmd test`;
- `npm.cmd run seguranca`;
- `npm.cmd run memoria -- listar` e um ciclo `propor → rejeitar` pelo CLI;
- `npm.cmd run verificar`;
- smoke test e jornada de comprador da distribuição.

## Revisão de 2026-09-19 — abertura do V6.0

ADR 0006 aceita pelo proprietário. Antes de executar, o plano foi relido contra o V5 e
corrigido onde o código mudou depois de 27/08:

- `scripts/lib/distribution.js` e `scripts/empacotar.js` não existem mais (a V4 trocou a
  distribuição por ZIP por `git clone`). T07 passa a tocar só `scripts/sincronizar.js` e
  `scripts/sincronizar-governance.test.js`; o critério 8 lê "obrigatório no template
  (`verificar`)" em vez de "obrigatório na distribuição".
- `manual.html` também saiu na V4. T08 cobre `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `README.md`
  e a skill `/verificar`.
- O sync hoje nunca toca `.claude/settings.json`. Para os hooks chegarem ao cliente, T07 ganha
  uma mescla restrita: acrescenta ao `settings.json` do cliente as entradas de hook do produto
  que faltam, sem alterar `permissions` nem hooks próprios, com backup como o resto do sync.
- Critério 11 resolvido pela documentação oficial em vez de teste empírico de mesclagem: o
  desligamento consciente é `"disableAllHooks": true` em `.claude/settings.local.json`, que o
  scanner acusa como AVISO. T02 continua conferindo o formato real do evento no Windows.

### T09 — Sensor de sintaxe sem dependência

- **Objetivo:** erro de sintaxe em JavaScript é pego por `node --check`, que já vem no Node —
  sem Biome, ESLint nem lockfile, preservando o núcleo sem dependências.
- **Arquivos:** `scripts/lib/engineering.js`, `scripts/lib/engineering.test.js`,
  `scripts/verificar.js`
- **Depende de:** nada
- **Critérios de aceite:**
  13. `engenharia:verify` roda o gate `syntax` em todo projeto de stack Node ou perfil
      `static` que tenha arquivo `.js`, `.mjs` ou `.cjs` fora de `node_modules`, `.git`,
      `dist` e `build`; arquivo com erro de sintaxe reprova o gate e o nome dele aparece na
      saída.
  14. `npm run verificar` confere a sintaxe de todo `.js` em `scripts/` do núcleo e registra
      ALERTA nomeando o arquivo quebrado.
  15. Teste cobre arquivo válido, arquivo quebrado e pasta ignorada.

## Fechamento — 2026-09-19

| # | Critério | Como foi verificado | Resultado |
|---|---|---|---|
| 1 | Escrita na quarentena negada em toda forma de caminho | `scripts/lib/hooks.test.js` (8 formas) + `claude -p` real | ✅ |
| 2 | Resto de `_memoria/` e do workspace livre | `hooks.test.js` | ✅ |
| 3 | Publicação em qualquer forma → `ask` | `hooks.test.js` (10 formas) + `claude -p` real com `Bash(node:*)` liberado | ✅ |
| 4 | stdin vazio/`null`/inválido → deny / ask com instrução de desligar | `hooks.test.js` via CLI | ✅ |
| 5 | < 1 s e stdout só com o JSON | `hooks.test.js` | ✅ |
| 6 | `seguranca` sem ALERTA; hook ausente = AVISO nomeado | `governance.test.js` + `npm run seguranca` (0/0) | ✅ |
| 7 | CLI de memória segue funcionando | jornada em cópia: `propor → listar → rejeitar` | ✅ |
| 8 | `alegacoes.md` no template, aditivo no sync, sobrevive ao `init:cliente` | `sincronizar-governance.test.js` + jornada | ✅ |
| 9 | Skills, `revisor` e instruções com a regra | `scripts/politica-alegacoes.test.js` | ✅ |
| 10 | `/instalar` pergunta e grava alegações | leitura do SKILL.md (instrução, não código) | ✅ por leitura |
| 11 | Mesclagem e desligamento conferidos | `saidas/evidencias/hooks-claude-code-2026-09-19.md` | ✅ |
| 12 | test, verificar, seguranca, jornada | `npm test` 205/205; `verificar` exit 0 com e sem superpowers; jornada verde | ✅ |
| 13 | Gate `syntax` no `engenharia:verify` | `engineering.test.js`. O nome do arquivo quebrado sai no CLI `--syntax-check` e no `verificar`; a evidência do `engenharia:verify` guarda só o tamanho da saída, por política já existente | ✅ |
| 14 | `verificar` alerta sintaxe quebrada em `scripts/` | arquivo quebrado de propósito → ALERTA nomeado, exit 1 | ✅ |
| 15 | Teste de válido, quebrado e pasta ignorada | `engineering.test.js` | ✅ |

**Achado fora do plano, corrigido:** `scripts/verificar.js` chamava `info()` sem defini-la. Sem o
plugin superpowers — o caso padrão do comprador — o `verificar` abortava na seção 3 com
`ReferenceError` e as seções 4 a 9 nunca rodavam, embora o processo saísse com código 0.

### Revisão independente (agente `revisor`, lente correção + segurança)

Onze achados, todos reproduzidos em pasta descartável. Nove corrigidos, cada um com teste:

| Achado | Correção |
|---|---|
| `echo >> _memoria/pendentes.md` pelo Bash não era barrado | hook do Bash passou a recusar redirecionamento, `tee`, `cp`/`mv`/`rm`, `sed -i`, cmdlets e `fs.write*`/`append*` que citem a fila; leitura segue livre. Confirmado ao vivo: o hook recusou um comando desta própria sessão |
| Nome curto 8.3 (`DOCUME~1\AVIRAD~2\BASEOS~4`) e junção NTFS escapavam | `ehQuarentena` compara também o caminho real (`fs.realpathSync.native`, subindo até o ancestral existente) |
| `node scripts/postar-x` sem extensão não pedia confirmação | regra não exige mais extensão |
| Gate `syntax` derrubava projeto de outra stack e reprovava JSX em `.js` | só entra em perfil `static` ou Node sem `build`; havendo build, o compilador responde pela sintaxe |
| Sync apagava `hooks.PreToolUse` fora do padrão e duplicava hook equivalente | estrutura estranha vira conflito reportado e intocado; identidade do hook é o script chamado |
| Pastas geradas (`.next`, `out`, `coverage`…) entravam na varredura | ignoradas |

**Limites declarados (aceitos):** o hook lê o texto do comando. Script de postagem renomeado,
chamado por variável ou caminho montado em runtime não é reconhecido, nem escrita na fila por
caminho ofuscado — o hook é trava contra atalho, não contra agente adversarial; ali valem a regra
em prosa e a integridade da fila no `npm run verificar`. O sync regrava o `settings.json` com
formatação de 2 espaços (cosmético; backup cobre). Codex e Gemini seguem sem hooks.

Verificação final: `npm test` 210/210, `npm run seguranca` 0/0, `verificar` exit 0 com e sem
superpowers, jornada do comprador verde.
