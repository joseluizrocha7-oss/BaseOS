# Especificação — BaseOS V4: operador técnico

- **Aberta em:** 2026-09-08
- **Status:** implementada em 2026-09-08 — critérios 1–8 verificados (suíte verde,
  `verificar` sem ALERTA — as 7 pendências do modo estrito são a memória em branco do
  template, pré-existentes — e `seguranca` limpo)
- **Decisão de arquitetura:** ADR 0009

## Objetivo

Evoluir o BaseOS da premissa "operável por quem não é desenvolvedor" para a premissa
"operado por quem entende IA, MCP, API e CLI". Três consequências:

1. **Jogar fora o aparato-leigo** — manual em HTML, lançadores de duplo clique,
   bootstrap guiado, distribuição por ZIP e tom tutorial nas superfícies de entrada.
2. **Absorver os princípios do ai-memory** (akitaonrails/ai-memory) que resolvem furos
   comprovados no nosso sistema de memória: sanitização na fronteira, backstop de
   tamanho e lint de contradições.
3. **Abrir a porta que a premissa antiga fechava:** integração opcional do ai-memory
   como camada de memória episódica via MCP — documentada como receita, não vendorizada.

Substituir o BaseOS pelo ai-memory foi descartado (erro de categoria — ver ADR 0009).

## Limites da entrega

- A vertical de marketing, as skills, os blueprints e o white label **não mudam**.
- A integração ai-memory entra como documentação de referência com versão pinada,
  desligada por padrão. Implementar hooks de captura fica para spec própria, quando
  houver uso real.
- Duas decisões continuam sendo do dono e **não** são executadas aqui: aceitar o ADR
  0006 (hooks de enforcement + alegações) e reverter a instalação automática do
  superpowers (decisão registrada do dono contra recomendação — só ele desfaz).
- `sincronizar.js` (propagação para clientes) permanece; só perde referências a
  arquivos removidos.

## Componentes e arquivos afetados

**Removidos:** `manual.html`, `INICIAR-BASEOS.cmd`, `INICIAR-BASEOS.sh`,
`SUPORTE-E-ATUALIZACOES.md`, `scripts/bootstrap-windows.ps1`, `scripts/bootstrap.test.js`,
`scripts/empacotar.js` (+ referências em `package.json`, `scripts/verificar.js`,
`scripts/sincronizar.js`, testes de política e docs).

**Reescritos para audiência técnica:** `README.md`, `scripts/init-cliente.js` (enxugar),
`.claude/skills/salvar/SKILL.md` (git assumido), trechos de premissa em `CLAUDE.md`/`AGENTS.md`.

**Novos/endurecidos:** `scripts/lib/governance.js` + `scripts/memoria.js` (sanitização e
backstop no `propor`; `pendentes.md` vira superfície do scanner), testes correspondentes,
`.claude/skills/atualizar/SKILL.md` (lint de memória),
`templates/referencias/memoria-episodica.md` (receita ai-memory), `adrs/0009-*.md`,
`ROADMAP.md`, `package.json` (versão 4.0.0), `releases/4.0.0-2026-09-08.md`.

## Decisões de design

- **Distribuição volta a ser `git clone`** do template; ZIP morre com o `empacotar.js`.
  As pré-checagens que o empacotador encadeava (`seguranca` + `verificar`) continuam
  existindo como comandos avulsos e no `/verificar`.
- **Sanitização na fronteira** ("privacy strip at the hook boundary, not later"):
  `propor` recusa texto que bata nos padrões `SEG_LITERAL_SECRET` já existentes e texto
  acima de 16 KiB — recusa com exit 1 e motivo, nunca gravação mascarada silenciosa.
- **Quarentena continua sendo o portão único:** qualquer memória vinda do ai-memory
  entra por `propor`, nunca direto em `_memoria/*.md`.
- **Versão salta para 4.0.0** para alinhar pacote ao nome da geração (V4); o salto sobre
  3.x é deliberado e registrado na release note.

## Critérios de aceite

1. Nenhum arquivo do aparato-leigo existe e nenhum script, teste ou doc distribuído os
   referencia (grep por `manual.html|INICIAR-BASEOS|bootstrap-windows|empacotar` vazio
   fora de ROADMAP/ADRs/specs, que são históricos).
2. `README.md` descreve instalação por `git clone` com pré-requisitos técnicos (Node,
   Git; gh opcional) e não menciona ZIP nem manual.
3. `npm run memoria -- propor` com texto contendo padrão de segredo sai com código 1 e
   não grava; o backstop de tamanho (12.000 caracteres, que já existia em
   `criarEntradaPendente`) fica coberto por teste. (Corrigido durante a execução: a spec
   previa criar um teto de 16 KiB; a leitura do código mostrou o teto existente.)
4. Segredo literal plantado em `_memoria/pendentes.md` gera ALERTA no
   `npm run seguranca` (teste com fixture).
5. `/atualizar` contém as três lentes de lint: contradição entre arquivos de memória,
   alegação obsoleta e referência quebrada.
6. `templates/referencias/memoria-episodica.md` existe com instalação pinada por
   versão/tag, configuração MCP por harness e a regra do portão de quarentena.
7. `package.json` em 4.0.0, release note escrita, e `npm test`,
   `npm run verificar`, `npm run seguranca` verdes.
8. ADR 0009 registra as reversões (GitHub assumido, clone como distribuição,
   dependência externa permitida com critério) e o descarte da substituição.

## Tarefas

- **T01 — Decisão e contrato.**
  Arquivos: `adrs/0009-adotar-operador-tecnico-como-premissa-da-v4.md`, `ROADMAP.md`.
  Depende de: —.
- **T02 — Teardown do aparato-leigo.**
  Arquivos: os removidos listados acima + `package.json` (script `empacotar`),
  `scripts/verificar.js`, `scripts/sincronizar.js`, `scripts/politica-instalacao.test.js`.
  Depende de: T01.
- **T03 — Memória endurecida com TDD.**
  Arquivos: `scripts/lib/governance.js`, `scripts/lib/governance.test.js`,
  `scripts/memoria.js`.
  Depende de: T01.
- **T04 — Lint de memória no /atualizar.**
  Arquivos: `.claude/skills/atualizar/SKILL.md`.
  Depende de: T01.
- **T05 — Receita ai-memory.**
  Arquivos: `templates/referencias/memoria-episodica.md`.
  Depende de: T01.
- **T06 — Entrada técnica.**
  Arquivos: `README.md`, `.claude/skills/salvar/SKILL.md`, `CLAUDE.md`, `AGENTS.md`.
  (`init-cliente.js` saiu do escopo: não referencia o aparato removido e a entrevista é
  neutra de audiência — enxugar seria mudança adjacente sem necessidade.)
  Depende de: T01, T02.
- **T07 — Versão e fechamento.**
  Arquivos: `package.json`, `releases/4.0.0-2026-09-08.md`, `tarefas.md`.
  Depende de: tudo que já foi listado.

**Ondas:** A = T01 · B = T02, T03, T04, T05 (arquivos disjuntos) · C = T06 · D = T07.

## Plano de verificação

- Critério 1: `grep -ri "manual.html\|INICIAR-BASEOS\|bootstrap-windows\|empacotar" --exclude-dir=...` limitado às superfícies vivas.
- Critérios 3–4: `node --test scripts/lib/governance.test.js` e suíte completa.
- Critérios 2, 5, 6, 8: inspeção dos arquivos nomeados.
- Critério 7: `npm test`, `npm run verificar`, `npm run seguranca`.
