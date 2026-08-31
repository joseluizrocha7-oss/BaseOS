# Governança do harness: segurança, memória e contexto — 2026-08-23

## Objetivo

Incorporar ao BaseOS três ideias úteis observadas no ECC, com implementação própria e sem
dependência de runtime ou cópia de código daquele projeto:

1. scanner de segurança específico para superfícies de configuração do harness;
2. quarentena de aprendizados pendentes de aprovação humana;
3. orçamento estimado do contexto carregado por cada harness de IA.

## Limites da entrega

- O scanner é somente leitura e não corrige arquivos automaticamente.
- A fila de memória nunca promove texto sem um comando humano explícito.
- O relatório de contexto usa estimativa transparente, não medição de tokens do provedor.
- Nenhuma configuração global do usuário será criada ou alterada.
- Esta implementação não importa o ECC nem fecha uma nova release por conta própria.

## Arquitetura

- `scripts/lib/governance.js`: regras puras, parser da fila e análises reutilizáveis.
- `scripts/seguranca.js`: CLI do scanner, com saída humana e `--json`.
- `scripts/contexto.js`: CLI do orçamento de contexto, com saída humana e `--json`.
- `scripts/memoria.js`: CLI `listar`, `propor`, `aprovar` e `rejeitar`.
- `_memoria/pendentes.md`: quarentena versionável; conteúdo citado e não autoritativo.
- `scripts/verificar.js`: visão consolidada das três governanças.
- distribuição e sincronização: novos clientes recebem tudo; clientes existentes recebem a fila
  apenas se ela ainda não existir.

## Critérios de aceite

1. Permissão ampla como `Bash(*)` gera alerta, mas uma regra `deny` contendo comando destrutivo
   não é confundida com comando executável.
2. Segredo literal em configuração do harness gera alerta com arquivo e linha, sem ser impresso
   integralmente no relatório.
3. Linguagem parecida com injeção de prompt em skill/regra gera aviso, não bloqueio automático.
4. `npm run seguranca` sai com código 1 somente quando há alerta.
5. `npm run contexto` separa AGENTS, CLAUDE e GEMINI e declara a fórmula `caracteres / 4`.
6. Skills e MCPs aparecem como recursos sob demanda, separados do contexto base.
7. Aprendizado proposto permanece em `_memoria/pendentes.md`, citado como dado não confiável.
8. Só `memoria aprovar <id>` altera a memória autoritativa; repetição não duplica o texto.
9. `memoria rejeitar <id>` preserva trilha de auditoria e impede aprovação posterior acidental.
10. O pacote comercial contém as três ferramentas e passa smoke test e jornada do comprador.
11. A sincronização nunca sobrescreve a fila de memória de um cliente existente.
12. `npm test` e `npm run verificar` passam no template limpo.

## Tarefas

### T01 — Decisão e contrato

- **Arquivos:** esta especificação e
  `adrs/0005-adotar-governanca-seletiva-sem-incorporar-ecc.md`
- **Depende de:** nada

### T02 — Regras puras com TDD

- **Arquivos:** `scripts/lib/governance.test.js`, `scripts/lib/governance.js`
- **Depende de:** T01

### T03 — CLIs e fila de memória

- **Arquivos:** `scripts/seguranca.js`, `scripts/contexto.js`, `scripts/memoria.js`,
  `_memoria/pendentes.md`, `package.json`
- **Depende de:** T02

### T04 — Verificação, distribuição e atualização de clientes

- **Arquivos:** `scripts/verificar.js`, `scripts/lib/distribution.js`,
  `scripts/lib/distribution.test.js`, `scripts/empacotar.js`, `scripts/sincronizar.js`
- **Depende de:** T03

### T05 — Comportamento dos agentes e documentação

- **Arquivos:** `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `README.md`, `manual.html`,
  `.claude/skills/abrir/SKILL.md`, `.claude/skills/atualizar/SKILL.md`,
  `.claude/skills/instalar/SKILL.md`, `.claude/skills/verificar/SKILL.md`
- **Depende de:** T03, T04

## Plano de verificação

- teste vermelho e verde de `scripts/lib/governance.test.js`;
- fixtures temporárias com permissão ampla, segredo, fila pendente e contexto conhecido;
- `npm.cmd test`;
- `npm.cmd run seguranca`;
- `npm.cmd run contexto`;
- `npm.cmd run memoria -- listar`;
- `npm.cmd run verificar`;
- smoke test e jornada de comprador da distribuição.
