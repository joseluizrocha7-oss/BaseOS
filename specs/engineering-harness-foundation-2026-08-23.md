# Fundação do engineering harness — 2026-08-23

## Objetivo

Transformar o pack de produto digital de metodologia documental em uma base executável: manifesto
com capabilities, registry, projetos locais, detecção de gates e evidências verificáveis.

## Arquitetura

- `baseos.config.json`: capabilities ativas e projetos.
- `baseos.registry.json`: fonte estruturada de capabilities e skills.
- `scripts/lib/baseos.js`: migração e validação puras.
- `scripts/lib/engineering.js`: descoberta de projetos e gates, sem efeitos colaterais.
- `scripts/engenharia.js`: CLI que executa gates e grava evidência.
- `scripts/verificar.js`: integridade declarativa, sem rodar builds implicitamente.

## Critérios de aceite

1. Config antiga com `profile=marketing` ou `produto-digital` migra sem quebrar.
2. Config nova aceita `marketing`, `engineering` ou ambas e rejeita valor desconhecido.
3. Registry cobre exatamente as 27 skills instaladas e não duplica skill entre grupos.
4. Projeto Node local detecta scripts `lint`, `typecheck`, `test`, `build` e `e2e` existentes.
5. CLI `engenharia --doctor` não altera o projeto e mostra gates disponíveis.
6. CLI `engenharia --verify` executa gates declarados/detectados e grava evidência JSON.
7. Gate com exit code diferente de zero faz a CLI sair com código 1.
8. `npm test` e `npm run verificar` continuam passando no template.

## Tarefas

### T01 — Manifesto e decisões

- **Arquivos:** `adrs/0001-usar-nucleo-e-capabilities-combinaveis.md`, `adrs/0002-colocalizar-harness-e-codigo-por-padrao.md`, `baseos.config.json`, `baseos.registry.json`
- **Depende de:** nada

### T02 — Regras puras com TDD

- **Arquivos:** `scripts/lib/baseos.test.js`, `scripts/lib/baseos.js`, `scripts/lib/engineering.test.js`, `scripts/lib/engineering.js`
- **Depende de:** T01

### T03 — CLI e evidência

- **Arquivos:** `scripts/engenharia.js`, `package.json`, `.gitignore`
- **Depende de:** T02

### T04 — Integrar verificador e sync

- **Arquivos:** `scripts/verificar.js`, `scripts/sincronizar.js`
- **Depende de:** T01, T02

### T05 — Documentação operacional

- **Arquivos:** `README.md`, `manual.html`, `CLAUDE.md`, `AGENTS.md`, `.claude/skills/instalar/SKILL.md`, `.claude/skills/novo-projeto/SKILL.md`, `.claude/skills/verificar/SKILL.md`, `ROADMAP.md`
- **Depende de:** T03, T04

## Plano de verificação

- `node --test scripts/lib/baseos.test.js scripts/lib/engineering.test.js`
- fixture temporária de projeto Node para observar doctor, gate verde e gate vermelho;
- `npm.cmd test`;
- `npm.cmd run verificar`;
- `node scripts/engenharia.js --doctor` no template;
- inspeção do JSON de evidência gerado na fixture.

