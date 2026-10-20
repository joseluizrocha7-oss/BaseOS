# BaseOS V5 Final — sistema operacional universal de projetos

- **Data:** 2026-09-12
- **Status:** concluída e verificada

## Objetivo claro

Transformar a cópia-modelo do BaseOS em um ponto de partida único para qualquer projeto:
o operador copia e renomeia a pasta, abre Claude Code, Codex, Gemini ou agente compatível e
executa `/instalar`. O sistema entende a entrega em linguagem livre, faz uma descoberta adequada,
propõe a stack somente depois dos requisitos e materializa contexto, especificação, gates e histórico
sem herdar identidade, documentos internos ou destinos Git do template.

## Decisões de design e arquitetura

- `capabilities` continua separando marketing e engenharia, e aceita ambas.
- `projects[].kind` descreve livremente a entrega; `type` deixa de ser enumeração fechada e passa a
  ser um slug operacional aberto.
- Blueprint é acelerador opcional. Sem correspondência, o plano universal continua funcionando.
- `/instalar` vira a entrada única e pode acionar o bootstrap seguro; `init:cliente` permanece como
  alias compatível, mas deixa de ser etapa que o usuário precisa conhecer.
- A stack é consequência da descoberta. Ferramenta global nunca é instalada sem explicação e
  autorização explícita.
- A conversão inicial começa um histórico local limpo e remove artefatos de desenvolvimento do
  template da superfície do novo workspace. A origem do template não vira destino publicável.
- Gates automáticos continuam disponíveis para Node e HTML estático; qualquer ecossistema pode
  declarar comandos sem shell pelo perfil `custom`.

## Critérios de aceite

1. O manifesto V5 aceita `kind` livre e tipos de projeto em slug sem limitar jogo, CRM, SaaS ou
   futuras categorias; configurações V2 continuam legíveis e podem migrar para V3.
2. A criação sem blueprint gera briefing, contexto local e spec universal em local explícito,
   sem escolher framework ou stack.
3. `/instalar` começa perguntando o que será criado, seleciona perguntas por capability e orienta
   ferramentas somente após entender os requisitos.
4. O bootstrap não exige que o usuário rode outro comando antes de `/instalar`, aceita role
   `client` ou `product` e não preserva remoto, histórico, autoria ou documentos internos do modelo.
5. Não existe URL de conta pessoal, email pessoal, caminho absoluto de máquina ou domínio de
   staging preenchido nas superfícies distribuíveis.
6. Flags desconhecidas falham; inventários não devolvem credenciais de URLs rejeitadas; aprovação
   de lockfile expirada falha fechada.
7. README, verificador, skills e scripts descrevem o mesmo fluxo.
8. `npm test`, `npm run seguranca`, `npm run verificar`, smoke de bootstrap limpo e referências
   Node/web ficam verdes.

## Tarefas

### T01 — Registrar o contrato universal

- **Arquivos:** `adrs/0010-adotar-intake-universal-e-blueprints-opcionais.md`,
  `specs/v5-sistema-operacional-universal-2026-09-12.md`
- **Depende de:** nenhuma

### T02 — Escrever regressões V5

- **Arquivos:** `scripts/lib/baseos.test.js`, `scripts/lib/blueprints.test.js`,
  `scripts/init-cliente.test.js`, `scripts/lib/bootstrap.test.js`, `scripts/dependencias.test.js`,
  `scripts/lib/dependencies.test.js`, `scripts/verificar.test.js`
- **Depende de:** T01

### T03 — Abrir manifesto e criação de projeto

- **Arquivos:** `baseos.schema.json`, `baseos.config.json`, `scripts/lib/baseos.js`,
  `scripts/lib/blueprints.js`, `scripts/projeto.js`, `templates/project-blueprints/registry.json`,
  `templates/project-blueprints/base.md`, `templates/project-blueprints/generic.md`,
  `scripts/sincronizar.js`
- **Depende de:** T02

### T04 — Unificar instalação e limpar bootstrap

- **Arquivos:** `.claude/skills/instalar/SKILL.md`, `.claude/skills/novo-projeto/SKILL.md`,
  `scripts/init-cliente.js`, `scripts/lib/bootstrap.js`, `package.json`, `.gitignore`
- **Depende de:** T02, T03

### T05 — Fechar controles de segurança em andamento

- **Arquivos:** `scripts/dependencias.js`, `scripts/lib/dependencies.js`,
  `scripts/publicacao.js`, `scripts/seguranca.js`, `scripts/lib/governance.js`,
  `baseos.policy.json`
- **Depende de:** T02

### T06 — Alinhar documentação, versão e release

- **Arquivos:** `README.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `ROADMAP.md`,
  `releases/5.0.0-2026-09-12.md`, `package.json`, `baseos.config.json`,
  `specs/v4.1-controles-executaveis-2026-09-10.md`, `releases/4.0.0-2026-09-08.md`,
  `scripts/verificar.js`
- **Depende de:** T03, T04, T05

### T07 — Verificar a entrega distribuível

- **Arquivos:** somente evidências ignoradas em `saidas/evidencias/` e diretórios temporários
- **Depende de:** T01–T06

## Plano de verificação

- Rodar testes focados após cada ciclo vermelho/verde.
- Rodar `npm test` completo.
- Rodar `npm run seguranca -- --history` e `npm run verificar` no template.
- Rodar `npm run engenharia:doctor`; ausência de projeto no template é informativa, não evidência.
- Criar cópia temporária, executar o bootstrap não interativo e verificar role, manifesto, remotos,
  novo histórico e ausência de ROADMAP/specs/ADRs/releases internos.
- Buscar URLs pessoais, emails, caminhos absolutos e placeholders proibidos com `rg`.
- Rodar `git diff --check` e revisar a release critério por critério.

## Evidência final — 2026-09-12

- `npm test`: 180 testes, 180 aprovados, 0 falhas.
- `npm run seguranca -- --history`: 251 arquivos auditados, 0 alertas, 0 avisos.
- `npm run verificar`: integridade aprovada; 8 pendências de conteúdo esperadas no template não instalado.
- `npm run engenharia:doctor`: nenhum projeto executado, estado esperado para a cópia-modelo.
- Smoke de bootstrap: validado pela suíte, incluindo histórico novo, ausência de remoto e limpeza dos artefatos internos.
- Referências Node e web: gates reais aprovados na suíte.
- Busca de identidade, email, staging e repositório pessoal: nenhum vestígio distribuível.
- `git diff --check`: sem erro de whitespace.
