# Teste de empacotamento como plugin (candidato a V7) — 2026-10-19

Ambiente: Windows 11, Claude Code 2.1.273+, pasta descartável no scratchpad; nada do
workspace foi alterado. Objetivo: decidir, com fato, se o produto BaseOS pode virar plugin
em vez de pasta copiada por cliente — e onde a motionstudio entra.

## Montagem testada

| Plugin | Conteúdo | Tamanho |
|---|---|---|
| `baseos` | `.claude-plugin/plugin.json`, 27 skills, 4 agentes, `scripts/`, `hooks/hooks.json` | 384 KB |
| `motionstudio` | plugin próprio, skill inteira + `LICENSE`, `NOTICE`, `ORIGEM.md` | 6,1 MB |

## Resultados

| # | Pergunta | Resultado |
|---|---|---|
| 1 | O produto valida como plugin? | **Sim.** `claude plugin validate` passou nos dois, com as 27 skills e os 4 agentes. |
| 2 | Hook de plugin dispara sem `settings.json` e sem skill invocada? | **Sim.** Com `--plugin-dir`, `Write` em `_memoria/pendentes.md` foi recusado com o motivo do hook e o arquivo não foi criado. É a prova de que o enforcement do 5.1 pode viajar no pacote. |
| 3 | Pasta de plugin dentro de `.claude/skills/` carrega no lugar? | **Não.** O hook não disparou e a escrita passou. O desenho "produto dentro do workspace com semântica de plugin" **não funciona** por esse caminho. |
| 4 | `extraKnownMarketplaces` + `enabledPlugins` no `settings.json` do projeto, com fonte local `./`? | **Não registrou** em execução headless: o marketplace não apareceu em `claude plugin marketplace list`. Falta testar o fluxo interativo (`claude plugin marketplace add` / `install`) e o aceite de confiança da pasta. **Pergunta aberta do V7.** |

## Achados de implementação

- `hooks/hooks.json` de plugin exige o objeto `hooks` por fora — formato diferente do
  `settings.json`. Sem isso: "At runtime this breaks the entire plugin load".
- Arquivo gravado com BOM invalida o JSON do plugin. `Out-File -Encoding utf8` do PowerShell 5.1
  escreve BOM; usar `UTF8Encoding($false)`. Vale para qualquer script que gere o pacote.
- Cópia ingênua da motionstudio leva o `.git` dela: 3 MB dos 9,1 MB iniciais.
- `plugin.json` sem `author` gera aviso (não erro). Num produto white label esse campo tem de ser
  preenchido na geração do pacote, a partir de `baseos.config.json`, e nunca escrito fixo.

## motionstudio — frontmatter quebrado na instalação atual

`~/.claude/skills/motionstudio/SKILL.md` não passa no validador: a `description` é escalar YAML
sem aspas e contém `máquina: preferir esta`. O `: ` fecha o escalar e o YAML quebra.
Consequência confirmada em sessão: a skill aparece no índice como "motionstudio: motionstudio",
sem descrição, enquanto a motionmaxxing aparece com o texto inteiro — ou seja, **a motionstudio
não dispara sozinha hoje**, só por `/motionstudio`. Correção: uma linha (aspas na description ou
trocar o `:` por travessão). Não alterei o arquivo instalado.

## Decisão de empacotamento da motionstudio

Fica como **plugin próprio, declarado opcional**, não dentro do `baseos`:

- Licença: Apache-2.0, obra derivada da motionmaxxing (Tejas Makwana). `LICENSE` e `NOTICE`
  viajam junto e a atribuição é obrigatória; a licença proprietária do BaseOS não pode cobri-la.
- Peso: 6,1 MB contra 384 KB do núcleo inteiro.
- Dependências: Chromium, ffmpeg, Python e chave de TTS — o núcleo é sem dependência por decisão.
- **Conteúdo a sanear antes de empacotar — medido:** 18 arquivos de texto da skill citam nome de
  projeto ou de cliente, incluindo o próprio `SKILL.md`, o `ORIGEM.md`, as pastas `kit/` (um
  tutorial de app real, generalizado só em parte), `historico/`, `taste/` e quatro scripts.
  Produto distribuído não cita projeto nem cliente, então empacotar a skill como está não é
  possível. Dois caminhos:
  1. **Sanear**: remover `kit/` e `historico/`, limpar as citações restantes e reescrever o kit
     sobre um app fictício. Custa trabalho e tira capacidade até o kit ser refeito.
  2. **Não distribuir**: manter a motionstudio só na máquina do operador, fora do pacote vendido.
     A Apache-2.0 permite o uso sem nenhuma obrigação de redistribuir.

  Recomendação: caminho 2 agora, caminho 1 como item do V7, e **em qualquer um dos dois** o
  empacotamento ganha um portão automático que recusa o pacote quando encontra nome de projeto
  ou de cliente — verificação por olho não escala e é justamente o que falha perto do prazo.
