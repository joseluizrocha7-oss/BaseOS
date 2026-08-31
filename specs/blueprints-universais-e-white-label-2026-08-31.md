# Blueprints universais e neutralidade white label — 2026-08-31

## Objetivo

Transformar o BaseOS em um sistema operacional de projeto que inicia, com o mesmo contrato de
qualidade, sites, landing pages, SaaS, ERPs e automações sem impor a stack de um caso particular.
Remover do produto distribuído referências fixas à marca anterior e a repositórios pessoais.

## Arquitetura

- `templates/project-blueprints/registry.json`: catálogo versionado dos tipos suportados.
- `templates/project-blueprints/base.md`: contrato comum de produto, segurança e verificação.
- `templates/project-blueprints/<tipo>.md`: perguntas e critérios próprios de cada categoria.
- `scripts/lib/blueprints.js`: validação, planejamento e composição determinísticos.
- `scripts/projeto.js`: CLI para listar e criar projetos sem depender de um agente específico.
- `baseos.config.json.projects[].blueprint`: registra qual contrato originou cada projeto.
- `.claude/skills/novo-projeto/SKILL.md`: entrevista e acionamento da CLI.

O blueprint define o problema e as provas. Framework, banco, autenticação e deploy continuam sendo
decisões locais, registradas em ADR quando forem caras de reverter.

## Critérios de aceite

1. O catálogo oferece `site`, `landing-page`, `saas`, `erp` e `automation`.
2. Todo blueprint herda objetivo, atores, escopo, dados, fluxos, segurança, observabilidade,
   critérios de aceite, gates e decisões em aberto.
3. `npm run projeto -- listar` mostra os tipos disponíveis.
4. `npm run projeto -- criar --tipo <tipo> --nome <slug> --objetivo <texto>` cria somente a pasta
   correta, `briefing.md`, `AGENTS.md`, `specs/<slug>/spec.md` e a entrada em `projects`.
5. Nome inválido, tipo desconhecido ou destino existente falham sem criar arquivos parciais.
6. O manifesto preserva `blueprint` ao normalizar projetos.
7. O verificador acusa catálogo ausente ou inconsistente.
8. Nenhum arquivo distribuído contém nome, domínio/e-mail da marca anterior ou URL do repositório
   pessoal do proprietário.
9. O Git remote local não é alterado: ele é metadado operacional, não conteúdo distribuído.
10. `npm test`, `npm run seguranca`, `npm run contexto`, `npm run verificar` e
    `npm run engenharia:verify` produzem evidência verde.

## Tarefas

### T01 — Registrar a decisão

- **Arquivos:** `adrs/0007-adotar-blueprints-modulares-para-projetos.md`,
  `specs/blueprints-universais-e-white-label-2026-08-31.md`
- **Depende de:** nada

### T02 — Fixar o contrato com testes

- **Arquivos:** `scripts/lib/blueprints.test.js`, `scripts/lib/baseos.test.js`,
  `scripts/lib/distribution.test.js`
- **Depende de:** T01

### T03 — Implementar catálogo e criação

- **Arquivos:** `templates/project-blueprints/registry.json`,
  `templates/project-blueprints/base.md`, `templates/project-blueprints/site.md`,
  `templates/project-blueprints/landing-page.md`, `templates/project-blueprints/saas.md`,
  `templates/project-blueprints/erp.md`, `templates/project-blueprints/automation.md`,
  `scripts/lib/blueprints.js`, `scripts/projeto.js`, `scripts/lib/baseos.js`,
  `baseos.schema.json`, `package.json`
- **Depende de:** T02

### T04 — Integrar distribuição e operação

- **Arquivos:** `scripts/verificar.js`, `scripts/sincronizar.js`,
  `scripts/lib/distribution.js`, `.claude/skills/novo-projeto/SKILL.md`,
  `.claude/skills/instalar/SKILL.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`
- **Depende de:** T03

### T05 — Neutralizar o produto e documentar

- **Arquivos:** `baseos.config.json`, `README.md`, `manual.html`, `package.json`, `LICENCA.md`,
  `SUPORTE-E-ATUALIZACOES.md`, `ROADMAP.md`, specs com contatos fixos
- **Depende de:** T03

### T06 — Verificar a entrega

- **Arquivos:** nenhum arquivo de produção; somente evidências locais em `saidas/evidencias/`
- **Depende de:** T04, T05

## Plano de verificação

- observar os novos testes falhando antes da implementação;
- `node --test scripts/lib/blueprints.test.js scripts/lib/baseos.test.js scripts/lib/distribution.test.js`;
- criar um workspace temporário e executar a CLI para cada tipo de blueprint;
- `npm test`;
- `npm run seguranca`;
- `npm run contexto`;
- `npm run verificar`;
- `npm run engenharia:doctor` e `npm run engenharia:verify`;
- busca textual pelo nome, domínio, e-mail e usuário Git anteriores nos arquivos distribuíveis;
- revisar `git diff --check` e o diff final sem sobrescrever alterações pré-existentes.
