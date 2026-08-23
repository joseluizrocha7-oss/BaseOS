# Diagnóstico do BaseOS — 2026-08-23

> **Atualização posterior:** este documento preserva o diagnóstico anterior à implementação.
> A fundação executável foi construída na mesma data; o estado vigente e os bloqueadores de
> comercialização estão em `specs/memoria-implementacoes-e-prontidao-comercial-2026-08-23.md`.

## Escopo

Análise do BaseOS como produto híbrido: um **engineering harness** para equipes que criam
aplicações e um sistema operacional de IA para equipes de marketing. O repositório está em
`role=template`; por isso a memória de cliente vazia é estado esperado, não falha de instalação.

## 1. Situação atual

O BaseOS já é um bom **harness de comportamento e contexto para agentes**: organiza memória,
impõe planejamento e verificação, registra decisões, separa papéis e distribui atualizações de
forma conservadora. Ainda não é, porém, um **harness de execução de aplicações**. Hoje ele aponta
para um repositório externo, mas não detecta a stack, não inicializa uma aplicação, não executa
gates do projeto e não liga spec, código, teste, build, migration e deploy numa mesma trilha de
evidência.

Para marketing, a cobertura de procedimentos é ampla e coerente, mas parte importante ainda é
orientação em Markdown, não automação pronta. A promessa comercial está à frente da capacidade
executável em alguns fluxos, especialmente publicação de conteúdo.

Minha leitura de maturidade:

| Dimensão | Nota | Leitura |
|---|---:|---|
| Memória e contexto persistente | 8/10 | Estrutura clara, consultada pelas skills e reutilizável entre agentes |
| Governança do trabalho do agente | 8/10 | Planejamento, TDD, depuração, ADR, revisão e verificação bem definidos |
| Instalação, sync e distribuição | 7/10 | Fluxos conservadores, backup e proteção contra vazamento; faltam testes ponta a ponta |
| Harness de desenvolvimento de aplicações | 3/10 | Boas práticas documentadas, pouca integração executável com o código da aplicação |
| Operação de marketing | 5/10 | Boa amplitude de workflows; conectores e validadores ainda incompletos |
| Portabilidade entre agentes | 5/10 | Semântica portável via `AGENTS.md`; comandos, agentes e permissões ainda são Claude-first |
| Observabilidade e evals | 2/10 | Há testes unitários do núcleo, mas não há telemetria local de workflows nem evals de qualidade |

## 2. O que está funcionando

### Memória como diferencial real

O posicionamento mais defensável não são as 27 skills isoladas; é a combinação de memória do
negócio, preferências, estratégia, decisões, stack e histórico. O próprio `ROADMAP.md` chega à
mesma conclusão: skills públicas são copiáveis, enquanto `_memoria/` é o diferencial acumulativo
(`ROADMAP.md`, linhas 296–315).

### Governança de engenharia bem pensada

O pack de produto digital tem boa disciplina: `/planejar` exige arquivos, dependências, critérios
de aceite e plano de verificação; `/tdd` exige observar o teste falhar; `/depurar` trabalha causa
raiz; `/adr` preserva decisões; `/release` exige rollback. Os agentes `implementador` e `revisor`
têm fronteiras explícitas e evitam corrida de commits ou revisão autorreferente.

### Núcleo operacional conservador

Os scripts de inicialização, sincronização, verificação e empacotamento têm boas decisões de
segurança operacional:

- `init-cliente.js` cria histórico local e evita destruir campos já preenchidos;
- `sincronizar.js` é dry-run por padrão, preserva customizações, cria backup e recusa direção
  template/cliente incorreta;
- `verificar.js` separa alerta de integridade de pendência de preenchimento;
- `empacotar.js` usa `git archive` e impede distribuir memória de cliente por engano.

### Base testada, dentro do escopo atual

Em 2026-08-23, `npm.cmd test` passou **52/52 testes**. A cobertura experimental mostrou 100% de
linhas e 98,65% de branches em `scripts/lib/baseos.js`. `npm.cmd run verificar` também saiu com
código 0, com sete pendências esperadas para um template vazio. Isso comprova boa qualidade da
biblioteca compartilhada — mas não dos scripts de entrada completos, que não entram nessa
cobertura.

### Marketing com cadeia editorial coerente

As skills conectam pesquisa, SEO, pauta, artigo, carrossel, legendas, aprovação e relatório. A
separação entre pesquisador, produtor e julgamento na thread principal é útil e reduz ruído. Há
também boas restrições: dados de campanha não podem ser inventados, publicação exige confirmação
humana e diagnóstico exige evidência do workspace.

## 3. O que está travado

### 1. Inteligência e implementação estão em workspaces diferentes

O BaseOS determina que “o código da aplicação não mora no workspace” (`CLAUDE.md`, linha 173;
`.claude/skills/novo-projeto/SKILL.md`, linhas 35–39). O verificador apenas confirma que um caminho
local existe ou aceita uma URL sem inspeção (`scripts/verificar.js`, linhas 360–395).

Isso cria uma quebra estrutural para um engineering harness: o agente pode ter specs e ADRs num
repositório, enquanto código, diff, testes, CI, tags e deploy vivem em outro. Em ambientes com
sandbox ou raiz única, o agente pode nem ter autoridade para operar o código apontado. A ligação
atual prova existência, não coerência.

### 2. O pack de desenvolvimento ainda é método, não plataforma

Existem skills de engenharia, mas não existem:

- bootstrap ou templates de aplicação;
- detecção de stack;
- contrato declarativo de comandos (`install`, `lint`, `typecheck`, `test`, `build`, `e2e`);
- gates para migration, segurança, dependências ou deploy;
- vínculo automático entre spec, tarefa, commit, teste e release.

O próprio roadmap registra que não havia template de software e que quality gates precisavam ser
reabertos (`ROADMAP.md`, linhas 146–185). A versão atual acrescentou artefatos de gestão da
engenharia, não o loop executável da engenharia.

### 3. `profile` existe, mas não governa o produto

A skill `/instalar` afirma que `profile` decide o que `/verificar` cobra
(`.claude/skills/instalar/SKILL.md`, linhas 37–38). O código atual diz o contrário: o verificador
olha o que existe e ignora o perfil para sites e produto digital (`scripts/verificar.js`, linhas
333–336).

O roadmap também mantém duas direções incompatíveis: uma decisão ativa diz que todas as skills e
pastas são sempre instaladas (`ROADMAP.md`, linhas 155–160), enquanto o backlog afirma que packs por
perfil são a próxima frente e que o verificador já respeita os perfis (`ROADMAP.md`, linhas
405–417). Essa deriva confunde agentes e transforma o manifesto em rótulo sem consequência.

### 4. Há promessas de marketing que não fecham no template entregue

O README afirma que `/aprovar-post` publica o artigo e o carrossel (`README.md`, linhas 128–138),
mas a skill exige `scripts/postar-instagram.js` e `scripts/postar-facebook.js`
(`.claude/skills/aprovar-post/SKILL.md`, linhas 16–27), e esses arquivos não existem no template.
Também não há `.env.example` nem mecanismo de blog no `templates/site-base/` para consumir artigo
com frontmatter `draft`.

O procedimento é sensato como especificação, mas não é uma jornada turnkey. O usuário precisa
construir a integração que a listagem de skills faz parecer pronta.

### 5. A verificação automatiza integridade do BaseOS, não qualidade do trabalho final

`scripts/verificar.js` confere memória, índices, versão, ignores, presença de `index.html` e vínculo
com repositório. A skill `/verificar` pede ainda renderização, links, tom de voz, placeholders e
CSV, mas essas etapas são julgamento manual do agente. Não há validadores de HTML/links/SEO,
schemas de CSV, testes de publicação ou evals das respostas geradas.

Os 52 testes importam apenas `scripts/lib/baseos.js` (`scripts/lib/baseos.test.js`, linhas 1–21).
Os fluxos `init-cliente`, `sincronizar`, `verificar`, `empacotar` e os workflows de marketing não
têm cobertura automatizada ponta a ponta na suíte atual.

## 4. Oportunidades não exploradas

### Arquitetura-alvo: núcleo + packs executáveis

O melhor desenho para o posicionamento desejado é:

```text
BaseOS Core
├── manifesto e registry de capacidades
├── memória, decisões, tarefas e evidências
├── lifecycle: init · doctor · sync · verify · package
├── policy: segurança, aprovação, rollback
│
├── Engineering Pack
│   ├── app adapter / stack detection
│   ├── install · lint · typecheck · test · build · e2e
│   ├── spec · ADR · implementação · revisão · release
│   └── templates e adapters por stack
│
└── Marketing Pack
    ├── research · SEO · content · ads · reporting
    ├── schemas e validadores de entregáveis
    ├── connectors de publicação e analytics
    └── aprovação humana e rollback
```

O core deve ser neutro. Cada pack declara:

- gatilhos e dependências;
- inputs obrigatórios;
- outputs e caminho de destino;
- comando ou ferramenta de execução;
- validador que produz prova;
- permissões e ações irreversíveis;
- suporte por agente/plataforma.

### Colocar o harness junto do código

Para aplicações, o padrão deveria ser BaseOS **dentro ou ao lado do código no mesmo workspace**,
por exemplo `.baseos/` no repositório da aplicação ou um monorepo com `apps/`. O apontamento externo
pode continuar como modo avançado, mas não deveria ser o default. Um harness precisa conseguir
ler o diff e rodar os gates que declara.

### Fechar uma vertical de marketing antes de ampliar o catálogo

Em vez de adicionar mais skills, vale escolher um fluxo e torná-lo realmente ponta a ponta. A
melhor candidata é conteúdo: tema → artigo → imagens → preview → validação → deploy → Instagram/
Facebook → URLs e evidências. Isso exige site adapter, scripts reais, `.env.example`, modo sandbox e
testes com mocks da Meta.

### Registry gerado, não quatro índices manuais

O produto já sofreu regressões por manter skills em vários arquivos. Um registry estruturado pode
gerar os blocos marcados de `AGENTS.md`, `CLAUDE.md`, README e manual, além de permitir packs sem
quebrar o verificador. A copy humana fora dos blocos continua manual; somente nomes, gatilhos,
capabilities e dependências viram fonte única.

## 5. Recomendações priorizadas

### 1. Fixar o contrato do produto e resolver as contradições — impacto alto, esforço baixo

**O que fazer:** escrever uma ADR do produto definindo: BaseOS é harness co-localizado ou repositório
de inteligência externo; `profile` filtra instalação ou apenas descreve foco; quais capacidades são
core, engineering e marketing. Atualizar roadmap, README, manual, `/instalar` e `/verificar` para uma
única verdade.

**Por que agora:** a arquitetura e o discurso estão divergindo. Construir novas skills antes de
resolver isso aumenta o custo de migração.

**Como medir:** zero afirmações contraditórias encontradas por uma checagem documental; cada campo do
manifesto altera comportamento observável ou é removido.

### 2. Construir o App Adapter e os gates declarativos — impacto muito alto, esforço médio

**O que fazer:** adicionar ao manifesto um projeto com `root`, `stack` e comandos de qualidade. Criar
`baseos doctor`/`baseos verify --project <id>` para detectar e rodar `install`, `lint`, `typecheck`,
`test`, `build` e `e2e` quando disponíveis, guardando comando, exit code, duração e timestamp.

**Por que agora:** é a peça que transforma o pack de desenvolvimento de metodologia em engineering
harness real.

**Como medir:** uma aplicação de referência pode ser criada ou anexada e sair de spec até release com
todos os gates executados pelo BaseOS, sem comando ad hoc na conversa.

### 3. Criar registry de capabilities e gerar os índices — impacto alto, esforço médio

**O que fazer:** fonte única estruturada para skills, agents, packs, gatilhos, dependências e suporte
por plataforma; gerar somente os blocos marcados dos documentos. Suportar `capabilities:
[engineering, marketing]`, inclusive as duas juntas.

**Por que agora:** resolve a dívida do perfil, reduz contexto irrelevante e elimina a manutenção
manual que já causou falhas de sync.

**Como medir:** adicionar/remover uma skill em um lugar atualiza todos os índices; o verificador passa
com packs `engineering`, `marketing` e `both`.

### 4. Tornar um workflow de marketing executável ponta a ponta — impacto alto, esforço médio

**O que fazer:** completar `/publicar-post` com adapters reais de site e Meta, `.env.example`, modo
dry-run, mocks, validação de assets, polling de deploy e registro das URLs publicadas. Corrigir o nome
entre `/aprovar-post` e qualquer novo comando para não criar skills gêmeas.

**Por que agora:** é a maior distância entre promessa pública e entrega pronta, e demonstra que o
mesmo harness serve para marketing com gates e evidências.

**Como medir:** fluxo de sandbox passa do rascunho ao registro final sem passo oculto; falha em qualquer
etapa não publica parcialmente e deixa estado recuperável.

### 5. Adicionar testes de jornada e evals de qualidade — impacto alto, esforço médio

**O que fazer:** testar em diretórios temporários: init novo, init repetido, sync de cliente antigo,
sync com customização, pacote sem vazamento e verificação por perfil/capability. Para skills, criar
fixtures e rubricas automatizadas de conteúdo, CSV, SEO, relatório e release.

**Por que agora:** a biblioteca está bem testada, mas as promessas do produto vivem nos entrypoints e
nos workflows.

**Como medir:** CI em Windows e Linux; cobertura dos quatro entrypoints; conjunto versionado de cenários
de engineering e marketing com taxa de aprovação e regressão visível.

## 6. O que monitorar nos próximos 30 dias

1. **Gates executáveis:** quantidade de aplicações de referência em que o BaseOS roda pelo menos
   `test` e `build` e registra a prova. Meta: 2 stacks diferentes.
2. **Jornadas ponta a ponta:** percentual dos workflows anunciados como “publica”, “deploya” ou
   “importa” que têm executor, validador e teste. Meta inicial: 100% das promessas públicas ou copy
   rebaixada para “gera os artefatos”.
3. **Consistência do registry:** divergências entre skills instaladas, manifestos e documentos. Meta: 0.
4. **Cobertura de jornada:** cenários de init/sync/verify/package e um workflow de cada pack rodando em
   CI. Meta: todos verdes em Windows e Linux.

## Conclusão

O BaseOS não precisa escolher entre engenharia e marketing. O melhor diferencial é justamente
aplicar o mesmo modelo aos dois: **contexto persistente + workflow explícito + execução + gate +
evidência + memória do resultado**.

Hoje ele já entrega muito bem os três primeiros elementos no plano cognitivo — contexto, workflow e
governança. O próximo salto não é adicionar mais prompts. É transformar os procedimentos centrais em
capabilities executáveis, verificáveis e combináveis. Quando o BaseOS conseguir provar um build e um
deploy de conteúdo com a mesma linguagem de gates, ele terá se tornado o engineering harness híbrido
que o posicionamento promete.
