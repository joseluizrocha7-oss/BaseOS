# ADR 0011 — Adotar regras de operação, mods opcionais e modelo por papel

- **Data:** 2026-12-14
- **Status:** aceita
- **Decidido por:** proprietário do BaseOS

## Contexto

Entre 24/11 e 14/12/2026 o proprietário endureceu as regras globais da máquina de desenvolvimento
depois de incidentes reais: leads parados 7 dias porque uma homologação desligada ainda repassava
dados, texto com acento corrompido por heredoc no Git Bash, segredo exposto em saída de comando,
frentes paralelas sem worktree brigando pela mesma pasta, e `deny` de `rm -rf` travando limpeza em
sessão sem ninguém no teclado. As regras e 12 mods de hooks viviam só na máquina dele. Um cliente
do BaseOS não recebia nada disso.

## Decisão

1. Levar ao `CLAUDE.md` e ao `AGENTS.md` do produto as regras globais que não dependem da máquina:
   engenharia e operação, produção e homologação, segredo, língua e LGPD, escrita para agir,
   links, retomada e fim de tarefa. "Produção pede confirmação" e "Segredo não aparece" viram piso
   que regra local não afrouxa.
2. Trocar o `deny` de `rm -rf` pelo hook `proteger-apagar` (padrão da ADR 0006): nega só o apagar
   recursivo sem volta e deixa a limpeza passar.
3. Distribuir 6 mods como marketplace opcional (`.claude-plugin/marketplace.json` + `mods/`), sem
   `enabledPlugins` no `.claude/settings.json`.
4. Adotar modelo por papel nos agentes: `auxiliar` (Haiku), `revisor` (Opus) e `investigador`
   (Fable), além de `implementador`, `produtor` e `pesquisador` (Sonnet). Revoga a decisão de
   20/10/2026 no ROADMAP ("modelo por tarefa: não adotado").

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Copiar o `AGENTS.md` global inteiro | Cita ferramenta só desta máquina (rtk, graphify, máscara de segredo, GPU) e o nome do proprietário. O white label quebraria. |
| Manter `rm -rf` no `deny` | Trava o modo sem confirmação e a execução noturna, que são o uso que mais cresce. |
| Tirar o `deny` sem pôr nada no lugar | O cliente perderia a única barreira contra apagar a raiz do repositório ou a pasta pessoal. |
| Ligar os mods por `enabledPlugins` no projeto | Na máquina que já tem o mesmo mod por outro marketplace, os hooks rodariam 2 vezes. Mod é escolha de quem opera. |
| Levar os 12 mods | 6 são cosméticos ou pessoais (temas, barra de progresso, árvore de arquivos, replay, custo de cache, eval de modelo). |
| Levar a exceção "produção sem sim quando o commit passou na homologação" | Depende da guarda global (`guarda.mjs`) e da prova `hlg-validado`, que o produto não tem. Sem a trava, a exceção vira só texto. |

## Consequências

- A carga base sobe cerca de 1.700 tokens por assistente (Claude: 3.902 → 5.679). Continua
  abaixo do aviso de 6.000, mas sobra pouco: a próxima regra fixa pede corte em outro lugar.
- Workspace sincronizado recebe o hook novo pelo `sincronizar` (`NUCLEO` e `mesclarHooks`).
- O `investigador` pede acesso ao Fable. Sem ele, o operador troca o `model:` para `opus`.
- O `faixa-producao` mostra "sem prova de homologação" em máquina sem a prova global. A faixa
  continua útil como aviso de produção.
- O `reflect` passa a seguir "Aprender com Correções": mostra o texto e o destino e grava só depois
  da confirmação.

## Como sair daqui

Reverter o commit da 7.0.0 devolve a 6.0.0. Sem reverter: apagar as 3 seções novas do
`CLAUDE.md` e do `AGENTS.md`; tirar o `proteger-apagar` do `.claude/settings.json` e devolver
`"Bash(rm -rf:*)"` ao `deny`; desinstalar os mods com `claude plugin uninstall <mod>@baseos-mods`;
voltar o `model:` dos agentes para `sonnet`.
