# Evidência T02 — contrato real dos hooks no Claude Code (2026-09-19)

Ambiente: Windows 11, Claude Code 2.1.273, `claude -p --model haiku` numa pasta descartável
com um script-sonda que grava o stdin recebido e devolve a decisão pedida.

| # | Montagem | Resultado observado |
|---|---|---|
| 1 | Hook `PreToolUse` `Edit\|Write\|MultiEdit` em `.claude/settings.json` devolvendo `deny`, e outro hook no mesmo matcher em `.claude/settings.local.json` | **Os dois dispararam** — hooks de projeto e local se somam, não se substituem. O `Write` em `_memoria/pendentes.md` foi recusado; o arquivo não foi criado; o agente recebeu e repetiu o `permissionDecisionReason`. |
| 2 | Mesma montagem, com `.claude/settings.local.json` = `{"disableAllHooks": true}` | Nenhum hook disparou e o arquivo foi criado. É o desligamento consciente documentado. |
| 3 | Hook `PreToolUse` `Bash` devolvendo `ask`, sessão sem interação com `--allowedTools "Bash(node:*)"` | O `ask` do hook **prevalece sobre a permissão liberada**: o script de publicação não rodou e o agente relatou o motivo. |

Formato do evento no Windows (trecho real):

```json
{"cwd":"C:\\Users\\...\\probe","permission_mode":"default","hook_event_name":"PreToolUse",
 "tool_name":"Write","tool_input":{"file_path":"C:\\Users\\...\\probe\\_memoria\\pendentes.md","content":"x"}}
```

Consequências para a implementação:

- `file_path` chega **absoluto e com barra invertida**; a normalização compara contra `cwd`
  sem distinguir maiúsculas (drive e pastas no Windows).
- Desligar um hook = `disableAllHooks: true` em `.claude/settings.local.json` (desliga todos,
  não só um). Acrescentar hook no local não remove o do projeto — somar não desliga.
- O `permissions.ask` atual continua como redundância; o hook é quem cobre as formas variantes.

## Ponta a ponta com os hooks reais do produto

Pasta descartável com `scripts/lib/hooks.js`, `scripts/hooks/*.js` e o `.claude/settings.json`
do template, `claude -p --model haiku`:

- `Write` em `_memoria/pendentes.md` → recusado; o agente citou o motivo ("só é escrita pelo
  CLI: `npm run memoria -- propor | aprovar <id> | rejeitar <id>`"); o arquivo não existe.
- `cd scripts && node postar-instagram.js` com `Bash(node:*)` liberado → não executou (o
  script-sonda grava `PUBLICOU` e o arquivo não existe); o agente devolveu o pedido de
  aprovação de conteúdo e canais do motivo do hook.
