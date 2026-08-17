# ROADMAP — desenvolvimento do BaseOS

> Notas do produto BaseOS, não de nenhum cliente. Existe porque `tarefas.md` e
> `_memoria/decisoes.md` são stubs que viajam para todo workspace novo — registrar backlog de
> desenvolvimento ali contaminaria cada cliente com notas internas do template.

---

## Decisões tomadas

### 2026-08-17 — Índice de skills mantido à mão, deriva pega pelo verificador
- **Decisão:** não construir gerador de catálogo. O índice de skills do `AGENTS.md`, `CLAUDE.md`,
  `README.md` e `manual.html` é editado à mão; `scripts/verificar.js` compara os quatro com as pastas
  em `.claude/skills/` e sai com código 1 quando divergem.
- **Motivo:** a coluna de gatilhos não é campo estruturado — 15 skills escrevem "Dispare com",
  5 escrevem "Use quando o usuário disser" e 2 não tinham gatilho nenhum. Um gerador seria um parser
  de português disfarçado de utilitário, lossy em cerca de 7 das 22. E não poderia tocar o
  `manual.html`, cujas descrições são copy de venda reescritas, melhor que as do frontmatter — ou
  seja, cobriria menos superfície que o próprio bug.
- **Reconsiderar quando:** o catálogo passar de ~40 skills, o frontmatter ganhar um campo
  `gatilhos:` estruturado, ou passarem a existir perfis de skills por cliente.
- **Status:** ativa

### 2026-08-17 — templates/skills/catalogo.md removido
- **Decisão:** arquivo deletado em vez de corrigido.
- **Motivo:** órfão comprovado — zero referências no repositório. Ele afirmava no próprio cabeçalho
  que o `/mapear-rotinas` o lia, o que era falso: essa skill lê `templates/ferramentas/catalogo.md`.
  Listava `/briefing-cliente` e `/pipeline`, que nunca existiram, e omitia 6 skills reais.
  Corrigi-lo criaria obrigação permanente de manter uma quinta cópia que nada consome.
- **Status:** ativa

---

## Backlog

### Skills que já foram anunciadas e nunca existiram
Vinham do catálogo órfão. Descrevem funções reais que hoje só existem pela metade — vale passar pelo
`/mapear-rotinas` quando fizer sentido:

- **`/briefing-cliente`** — onboarding de lead com pasta estruturada e briefing completo. Hoje o
  `/instalar` cobre o cliente já fechado, e o `/novo-projeto` cobre a frente de trabalho; falta a
  etapa de prospecção.
- **`/pipeline`** — funil comercial (leads → proposta → fechado). Hoje o `/proposta` produz o
  documento mas nada acompanha o estado do lead.

### Limitações conhecidas, não corrigidas de propósito

- **`core.hooksPath` não viaja em `git clone`.** Vive no `.git/config` local, então todo clone novo do
  template nasce com o hook de proteção inativo. O `/instalar` ativa na Fase 0 e o
  `scripts/init-cliente.js` ativa depois do reset de git — mas quem clona e commita sem passar por
  nenhum dos dois fica sem rede de proteção.
- **O hook dá falso-positivo em repo de cliente com "baseos" no nome.** O `case "$ORIGIN" in
  *[Bb]ase[Oo][Ss]*)` de `.githooks/pre-commit` bloquearia `baseos-acme`, por exemplo. A saída
  (`git commit --no-verify`) já vem impressa na mensagem de bloqueio.
- **`.claudeignore` pode ser no-op.** O Claude Code respeita `.gitignore` e `permissions.deny` do
  `.claude/settings.json`, e não documenta `.claudeignore`. Decidir com um teste: em sessão nova,
  pedir "leia `conteudo/` e me diga quantos arquivos tem" — lendo sem prompt de permissão, o arquivo
  é decorativo e pode sair. Enquanto isso ele fica sincronizado com o `.geminiignore`.

### Próximas frentes acordadas

1. **Tipo de workspace / packs.** Campo de tipo no `baseos.config.json` (`marketing`,
   `produto-digital`, `consultoria`), com estrutura de pastas, skills e verificações carregadas por
   tipo. Hoje tudo assume cliente de marketing: `verificar.js` checa `sites/`, e as pastas `ads/`,
   `seo/` e `conteudo/` nascem em todo workspace mesmo quando não fazem sentido. É o que separa
   "template de agência" de "sistema operacional de negócios".
2. **Pack de desenvolvimento.** Specs, ADRs, critérios de aceite, testes, migrations, releases. Junto
   dele, o conceito de workspace que aponta para um repositório de produto que vive fora dele — com o
   `verificar` acusando quando os dois divergem.
3. **Agentes de produção e revisão.** Um `implementador` (mudança já decidida, paraleliza com worktree)
   e um `revisor` adversarial que nunca escreveu o código. Papéis por formato de saída e por
   independência, não por cargo — "PM" e "dev sênior" como personas não acrescentam capacidade, e
   julgamento continua na thread principal, que é a única com o histórico do cliente.
4. **Comandos nativos por ferramenta.** Converter cada `SKILL.md` no formato de comando do Gemini CLI,
   para ter `/carrossel` de verdade fora do Claude Code. Só vale se a ergonomia de slash command
   passar a importar — a tabela de gatilhos do `AGENTS.md` já cobre a execução.
