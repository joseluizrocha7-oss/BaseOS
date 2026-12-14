# ROADMAP — desenvolvimento do BaseOS

> Notas do produto BaseOS, não de nenhum cliente. Existe porque `tarefas.md` e
> `_memoria/decisoes.md` são stubs que viajam para todo workspace novo — registrar backlog de
> desenvolvimento ali contaminaria cada cliente com notas internas do template.

---

## Decisões tomadas

### 2026-12-14 — 7.0.0: regras globais portáteis, mods opcionais e modelo por papel
- **Decisão:** aceita a ADR 0011. Entram no produto as regras globais que não dependem da
  máquina de desenvolvimento, o hook `proteger-apagar` no lugar do `deny` de `rm -rf`, 6 mods
  num marketplace opcional e os agentes `auxiliar` (Haiku) e `investigador` (Fable), com o
  `revisor` no Opus.
- **Mods que ficaram de fora:** `savvy-progress`, `claude-skins`, `file-tree`, `cache-tax` e
  `replay-theater` (cosméticos) e `jev-sombra` (eval pessoal de modelo).
- **Regras que ficaram de fora:** RTK, graphify, máscara e conferência de segredo
  (`mascarar.mjs`, `chaves.mjs`), GPU, transcrição, gasto medido por `uso-tokens.py`, hook de
  contexto grande e a exceção de produção pela prova `hlg-validado`. Todas dependem de
  ferramenta instalada só na máquina de desenvolvimento.
- **Status:** ativa

### 2026-10-20 — Modelo por tarefa: não adotado; ruflo avaliado e não instalado
- **Revogada em 2026-12-14 (ADR 0011):** os agentes passam a ter modelo por papel. O ruflo
  continua fora pelos mesmos motivos.
- **Decisão do dono, contra recomendação:** o `/paralelizar` não escolhe modelo por tarefa. Fica
  como está: a conversa principal no modelo mais capaz, os quatro agentes com o modelo fixo no
  cabeçalho (`model: sonnet`).
- **O que foi recomendado:** quatro níveis escolhidos pela conversa principal ao preencher
  `Responsável:` — script sem modelo, haiku para tarefa curta sem decisão, sonnet como padrão,
  opus para erro caro (segurança, autenticação, pagamento, dado pessoal) — e subir um nível
  quando a tarefa falha na verificação.
- **ruflo (`ruvnet/ruflo`, antigo claude-flow, MIT):** é de onde veio a ideia dos níveis. Não
  instalar: o `init` grava hooks próprios no `.claude/settings.json`, ao lado dos hooks do
  ADR 0006; o classificador de complexidade é uma lista de palavras em inglês e não reconhece
  pedido em português; a memória aprende sozinha, sem passar pela quarentena; e um plugin de
  federação troca trabalho com agentes de outras máquinas, risco de LGPD para cliente de saúde.
- **Reconsiderar quando:** o custo dos agentes pesar para o cliente, ou o Claude Code passar a
  escolher modelo por tarefa sozinho.
- **Status:** ativa

### 2026-10-19 — mattpocock/skills: absorvido o que cobria buraco, o plugin não entra
- **Decisão:** absorver quatro padrões, reescritos em português, nas skills e no agente que já
  existiam. Nenhuma skill nova, nada instalado. `mattpocock/skills`, MIT, 27 skills (20 de
  engenharia, 7 de produtividade).
- **Por que não instalar:** o mesmo motivo do superpowers, agravado. As skills de modelo
  (`tdd`, `diagnosing-bugs`, `code-review`, `research`) disparam sozinhas e brigariam com
  `/tdd`, `/depurar`, `revisor` e `pesquisador` — e o superpowers já está no produto, então
  seriam três métodos na mesma tarefa. O `/setup-matt-pocock-skills` escreve uma seção no
  `CLAUDE.md`, cria `docs/agents/`, usa `GLOSSARY.md` e põe ADR em `docs/adr/` (o BaseOS usa
  `adrs/`). Metade do pacote pressupõe issue tracker.
- **O mapeamento:**
  | mattpocock/skills | no BaseOS |
  |---|---|
  | code-review (dois eixos: padrão e spec) | **absorvido** — lente "Aderência à spec" no `revisor` e no painel do `/paralelizar`; doze cheiros do Fowler como base da lente Qualidade |
  | diagnosing-bugs | **absorvido** no `/depurar` — comando que falha como critério de saída da Fase 1, redução ao mínimo, 3–5 hipóteses ranqueadas mostradas antes de testar, etiqueta `[DEBUG-…]` e lista de limpeza |
  | grilling, grill-me | **absorvido** no passo 1 do `/planejar` — rodadas pela fronteira, resposta recomendada em cada pergunta, fato se busca e decisão se pergunta |
  | writing-for-agents | **absorvido** no passo 4 do `/mapear-rotinas` ("Como escrever") |
  | to-questionnaire | **não absorvido ainda** — candidata a skill própria: questionário para o cliente final responder sem reunião |
  | tdd | o `/tdd` já cobre; sobra a ideia do teste tautológico, não incorporada |
  | retro | parcialmente coberto por "Aprender com Correções" |
  | handoff | não — grava em `%TEMP%`; no BaseOS a passagem de bastão é a memória em disco |
  | setup, triage, to-tickets, implement, implement-spec, wayfinder | não — dependem de issue tracker; `/planejar` + `/paralelizar` cobrem |
  | domain-modeling, codebase-design, prototype, wizard, research, pr, teach, wait-what, ask-matt | não |
- **A ideia que sozinha paga a leitura:** o `/depurar` dizia "reproduzir de propósito" sem
  dizer quando a reprodução estava boa. Agora tem critério de saída: um comando, já rodado,
  que fica vermelho com o sintoma exato do usuário — sem ele, não se levanta hipótese.
- **Status:** ativa

### 2026-09-19 — 5.1.0: enforcement portátil começa pelos hooks
- **Decisão:** aceita a ADR 0006. Implementação pela spec
  `specs/enforcement-por-hook-e-alegacoes-verificadas-2026-08-27.md` (revisada em 19/09) mais o
  sensor de sintaxe `node --check` (T09), sem nenhuma dependência nova.
- **Origem:** revisão cruzada Gemini × Codex com Harness Score 46/108 (L1). Aceito: CI e
  enforcement são as lacunas reais. Descartado: Biome/formatter (quebra o núcleo sem
  dependências) e `npm run harness` no contrato (scanner com falsos negativos conhecidos —
  `LICENCA.md`, lockfile inexistente por design, `.githooks/` não reconhecido); fica como
  auditoria avulsa.
- **Ordem:** hooks antes de CI. A falha dominante é o agente declarar pronto sem verificar, e
  isso acontece dentro da sessão; CI só pega depois do push e nem todo workspace tem remoto.
- **Próximo (V6.1):** CI do produto + CI opcional gerada para projetos, rodando o mesmo
  `engenharia:verify`; E2E real estendido a sites e landing pages.
- **Status:** implementada e verificada em 2026-09-19 (fechamento e revisão independente na spec).
  Publicada como **5.1.0** (`releases/5.1.0-2026-09-19.md`): o nome V6 fica reservado para quando
  CI e E2E de sites entrarem no contrato, conforme o critério desta decisão.

### 2026-09-12 — V5 Final: workspace universal orientado ao que será criado
- **Decisão:** ADR 0010 + spec `specs/v5-sistema-operacional-universal-2026-09-12.md`.
  O BaseOS deixa de presumir ERP, SaaS, marketing ou qualquer stack. A primeira pergunta
  de `/instalar` é aberta; requisitos vêm antes de tecnologia e os blueprints são atalhos
  opcionais, nunca limites.
- **Bootstrap:** copiar, colar, renomear, abrir no Claude Code, Codex ou Gemini e executar
  `/instalar`. A conversão limpa documentos internos, remotos e histórico do template,
  mantendo apenas o sistema operacional e o novo contexto.
- **Extensões:** Caveman e superpowers são opcionais e não entram na instalação padrão.
- **Contrato:** manifesto `schemaVersion: 3`, BaseOS `5.0.0`, tipos de projeto abertos e
  `projects/` como destino universal quando não houver pasta especializada.
- **Status:** concluída e verificada; pronta para empacotamento ou commit pelo proprietário.

> **Memória da rodada atual:** implementação, evidências e bloqueadores comerciais estão em
> `specs/memoria-implementacoes-e-prontidao-comercial-2026-08-23.md`.

### 2026-09-08 — V4: operador técnico; ai-memory entra por princípio e por receita, não por substituição
- **Decisão:** ADR 0009 + spec `specs/v4-operador-tecnico-2026-09-08.md`. A V4 assume operador
  que entende IA, MCP, API e CLI. Cai o aparato-leigo (manual.html, lançadores, bootstrap
  guiado, distribuição por ZIP); distribuição volta a ser `git clone`; dependência externa
  passa a ser permitida com critério (pinagem, publicador, motivo em ADR).
- **ai-memory (akitaonrails):** três princípios viram código — sanitização na fronteira do
  `propor`, backstop de 16 KiB por entrada, lint de memória no `/atualizar` — e a integração
  como camada de memória episódica vira receita opcional via MCP em
  `templates/referencias/memoria-episodica.md`. Substituir o BaseOS por ele foi descartado
  (erro de categoria: cobre um subsistema e nenhuma das verticais).
- **Reafirmado:** quarentena como portão único de `_memoria/` (ADR 0005) e o descarte de
  decaimento/busca vetorial (ADR 0006, gatilho de reconsideração inalterado).
- **Pendências do dono:** ~~aceite do ADR 0006~~ (aceito em 2026-09-19) e reavaliar a instalação
  automática do superpowers para audiência técnica.
- **Status:** ativa; em implementação.

### 2026-08-31 — Blueprints universais sem stack universal
- **Decisão:** ADR 0007. O BaseOS passa a iniciar `site`, `landing-page`, `saas`, `erp` e
  `automation` por um catálogo versionado e pela CLI `npm run projeto`. O núcleo exige objetivo,
  atores, escopo, dados, fluxos, segurança, observabilidade, aceite, gates e rollback; o complemento
  acrescenta apenas as perguntas do domínio.
- **Implementado:** catálogo em `templates/project-blueprints/`, composição e criação com validação prévia,
  registro de `projects[].blueprint`, integração no `/novo-projeto`, sync, distribuição e verificador.
- **Limite deliberado:** blueprint não escolhe framework, banco, autenticação ou deploy. Node tem
  autodetecção; outras stacks usam comandos declarados no manifesto até ganharem adapters próprios.
- **White label:** referências fixas ao fornecedor e a repositório pessoal saíram dos arquivos
  distribuídos; o canal de suporte passa a vir da configuração ou do canal oficial da compra.
- **Status:** ativa.

### 2026-08-27 — vibe-coding-toolkit revisitado e buscandomilhao: dois mecanismos entram, a prospecção automatizada não
- **Decisão:** ADR 0006 (aceita em 2026-09-19) + spec
  `specs/enforcement-por-hook-e-alegacoes-verificadas-2026-08-27.md`. Absorver (1) hooks de
  enforcement no `.claude/settings.json` para a quarentena de memória e o checkpoint de
  publicação, e (2) registro de alegações comprovadas por cliente (`_memoria/alegacoes.md`),
  mecanismo vindo do `PROMPT.md` do buscandomilhao.
- **O que mudou desde 21/08:** a quarentena `_memoria/pendentes.md`, o scanner e o checkpoint de
  publicação nasceram em 23/08 (ADR 0005) e vivem em prosa + `permissions`; o doc de hooks só
  tinha sido conferido contra o `.githooks/pre-commit`. O toolkit cresceu de 21 para 31
  arquivos sem trazer item novo além do que já tinha motivo.
- **Fora, com motivo:** o buscandomilhao (agente de DM fria pelo Chrome do operador) viola termos
  do Instagram e arrisca conta de cliente — não entra nem como referência de fluxo;
  teto/migração de memória (doc 09) segue descartado até um cliente cruzar o AVISO do
  `npm run contexto`.
- **Status:** aceita em 2026-09-19 e implementada na 5.1.0.

### 2026-08-23 — Núcleo + capabilities e App Adapter executável
- **Decisão:** `profile` deixa de ser contrato operacional. O manifesto v2 usa capabilities
  combináveis (`marketing`, `engineering`) e lista `projects`. Aplicações novas ficam por padrão em
  `apps/<nome>/`; caminho externo continua compatível.
- **Implementado:** schema e registry versionados, migração de config v1, doctor/verify de engenharia,
  detecção de gates Node, execução sem shell e evidência local em JSON.
- **Ainda falta:** instalação física seletiva por capability, adapters de Python/outros ecossistemas,
  geração automática dos quatro índices e vertical de publicação Meta ponta a ponta.
- **Status:** ativa; substitui a premissa operacional de `profile` descrita no backlog antigo

### 2026-08-21 — Superpowers entra no produto (decisão do dono, contra recomendação)
- **Decisão:** o `npm run init:cliente` passa a instalar o plugin `superpowers` na máquina
  do cliente. As skills dele disparam sozinhas no workspace do cliente, e isso é
  intencional.
- **Motivo do dono do produto:** o cliente compra o BaseOS pela praticidade de montar um
  vibe coding completo e profissional **sem erro de iniciante**. Método disparando sozinho
  é exatamente o que ele está pagando para ter — não é ruído, é o produto.
- **O risco que eu havia levantado, e que fica registrado:** dois arnês competindo pelo
  mesmo fluxo dentro do workspace. Endereçado com **precedência explícita** no `CLAUDE.md` e
  no `AGENTS.md`: onde os dois cobrem o mesmo assunto, a skill do BaseOS manda — ela está em
  português, lê `_memoria/`, conhece o cliente e vale também fora de código. O que o BaseOS
  não cobre fica com o superpowers e é ganho puro (`brainstorming`, `using-git-worktrees`).
- **Custo medido, não estimado:** `claude plugin details` → **~688 tokens sempre ligados**,
  em toda sessão. Por invocação vai de ~800 (executing-plans) a ~11,8k
  (subagent-driven-development). Um hook de SessionStart, sem custo de contexto.
- **Mecanismo:** o marketplace `claude-plugins-official` já vem conhecido pelo Claude Code,
  então basta `claude plugin install superpowers@claude-plugins-official -y`. Declarar
  `enabledPlugins`/`extraKnownMarketplaces` no `.claude/settings.json` do projeto **não
  instala nada** — a issue anthropics/claude-code#32606 foi fechada por inatividade, não
  corrigida. Por isso a instalação acontece no `init:cliente`, por CLI, e não por
  configuração que viaja no ZIP.
- **Degradação:** tudo em `prepararSuperpowers()` devolve estado, nunca estoura. Sem Claude
  Code no PATH, pula com aviso e mostra o comando para ativar depois. Timeout de 90s para
  máquina sem internet não deixar o usuário travado. Verificado nos dois caminhos.
- **O `/verificar` avisa quando falta**, como PENDENTE e nunca ALERTA — o BaseOS funciona
  inteiro sem o plugin. A checagem lê o `~/.claude/settings.json` em vez de chamar o CLI:
  o verificar roda o tempo todo e não pode ficar lento.
- **Por que `/depurar` e `/tdd` continuam existindo mesmo com o plugin instalado:** estão em
  português, `/depurar` vale para campanha e relatório além de código, e os dois ficam
  amarrados às Regras de Ouro e ao `/adr`. Plugin que falhe ao instalar não deixa o produto
  sem método.
- **Status:** ativa

### 2026-08-21 — Superpowers: absorvido, não instalado no produto
- **Decisão:** absorver as duas skills que cobrem buraco real do BaseOS — depuração
  sistemática e TDD — reescritas em português e ligadas às Regras de Ouro. O plugin não
  entra no produto. `obra/superpowers`, MIT, 275k ★, v6.3.0, 14 skills.
- **Por que não instalar no produto:** as skills dele **disparam sozinhas**. Dentro de um
  workspace de cliente isso são dois arnês competindo pelo mesmo fluxo — o dele e as 27
  skills do BaseOS. Some-se a isso o que já foi provado hoje: skill instalada por fora
  quebra a checagem de índice do `verificar`. E seria mais um plugin em inglês pra instalar,
  num produto que acabou de tirar o GitHub do caminho crítico do leigo.
- **O mapeamento, skill por skill:**
  | superpowers | no BaseOS |
  |---|---|
  | systematic-debugging | **buraco → `/depurar`** |
  | test-driven-development | **buraco → `/tdd`** |
  | receiving-code-review | **absorvido** na seção "Recebendo revisão" do agente `implementador` |
  | executing-plans | **absorvido** no passo 4 do `/planejar` |
  | dispatching-parallel-agents, subagent-driven-development | já absorvidos hoje no `/paralelizar` |
  | requesting-code-review | agente `revisor` + painel do `/paralelizar` |
  | verification-before-completion | Regra de Ouro #1 e `/verificar` — o BaseOS já é mais forte aqui |
  | writing-plans | `/planejar` |
  | writing-skills | `/mapear-rotinas` |
  | using-git-worktrees | saída de emergência já descrita no `/paralelizar` |
  | finishing-a-development-branch | `/release` cobre o essencial |
  | brainstorming | **não absorvido** — arriscaria virar gêmea do `/diagnostico`, e metade dele é um "companheiro visual" com servidor HTML que não transfere |
  | using-superpowers | meta do próprio plugin |
- **As duas ideias que sozinhas pagam a leitura do repositório:**
  1. **A regra das três tentativas.** Três correções que falharam não são três hipóteses
     erradas — são arquitetura errada. Parar, questionar o fundamento, e o que sair vira
     `/adr`. Isso não estava em lugar nenhum do BaseOS.
  2. **"Teste que você não viu falhar não prova nada."** É o argumento que sustenta TDD sem
     precisar de dogma: teste escrito depois passa de primeira, e passar de primeira não
     prova que ele pegaria o bug.
- **Adaptação ao BaseOS:** o `/depurar` vale também fora de código — campanha que despencou,
  relatório cujo número não fecha, post que não publicou. O método é o mesmo; muda a
  instrumentação. E `receiving-code-review` casou com a Postura que já existia: "elogio só
  quando tem função" vira, na revisão, a proibição de "você tem toda razão" antes de conferir.
- **Em aberto:** instalar o plugin **na máquina de desenvolvimento** (não no produto) segue
  valendo a pena para construir o BaseOS — mesmo padrão do rtk e do graphify. Não feito:
  o disparo automático das skills dele valeria também dentro das pastas de cliente, e essa
  decisão é do dono do produto.
- **Status:** ativa

### 2026-08-21 — Dois furos do sync que só apareceram entregando o pack novo
- **O que aconteceu:** testando um cliente criado *antes* de hoje recebendo o pack de
  produto digital, o sync entregou as 3 skills e os 2 agentes novos — e mesmo assim deixou
  o cliente com `verificar` em código 1.
- **Furo 1 — prosa divergente segurava o índice junto.** O `AGENTS.md` é mesclado com a
  prosa do template. Prosa diferente da do cliente segurava o arquivo inteiro no
  `.baseos-novo`, e o índice ia junto: skill instalada e fora da lista, que é exatamente o
  que faz o `/verificar` do cliente falhar. É o mesmo defeito que o `CLAUDE.md` tinha hoje
  de manhã, do outro lado. Agora a prosa continua segura para conferência humana, mas o
  índice é aplicado assim mesmo — só o miolo entre os marcadores, prosa do cliente intacta.
- **Furo 2 — o sync copia arquivo, não estrutura.** Pasta vazia viaja no git como
  `.gitkeep`, mas o sync percorre lista de arquivos; cliente instalado antes de `specs/`
  existir nunca a receberia, e as skills novas gravariam em pasta inexistente. Agora as
  pastas padrão que faltam são criadas — e pasta com conteúdo nunca é tocada.
- **Verificado ponta a ponta:** cliente de antes (22 skills, 2 agentes, 0 pastas) com skill
  própria e regra própria escrita na prosa → recebe 25 skills, 4 agentes e 3 pastas, mantém
  a `/fiado` nos dois índices, mantém a regra dele, e sai com `verificar` em 0.
- **Lição que vale registrar:** os dois só apareceram porque o teste foi feito a partir de
  um commit **antigo**, não do HEAD. Sync testado contra o próprio HEAD não testa nada —
  os dois lados já estão iguais.
- **Status:** ativa

### 2026-08-21 — vibe-coding-toolkit: absorvido o que era relevante, o resto tem motivo
- **Decisão:** absorver o padrão de execução paralela e o painel de revisão, escritos em
  português e ligados ao `_memoria/`. Não instalar nada do toolkit — ele é repositório de
  documentação (21 arquivos, 514 KB), não código. MIT, atribuição registrada nas skills.
- **O que entrou:**
  - `templates/rules/parallel-subagent-driven-development.md` + `docs/prompts/05-parallel-wave-dispatch.md`
    → skill **`/paralelizar`**. O núcleo é sólido e é engenharia, não hype: as duas causas
    de quebra (dois agentes no mesmo arquivo; corrida de commit) são removidas **por
    estrutura** — onda só com conjuntos de arquivo disjuntos, e executor que nunca commita.
  - `docs/prompts/03-multi-agent-code-review.md` → o painel de lentes dentro do
    `/paralelizar` e o agente **`revisor`**. A regra que vale o preço: *achado sem cenário
    de falha não é achado, é palpite*.
  - Marcação `Arquivos:` / `Depende de:` por tarefa → entrou no **`/planejar`**, que é onde
    ela nasce. Sem esses campos o plano só executa em série.
  - Agentes **`implementador`** e **`revisor`**, que a frente #3 já tinha especificado.
- **A adaptação que faz isso ser do BaseOS e não cópia:** a regra olha dependência e
  arquivo, não olha se o trabalho é software. O caso mais comum aqui é **volume de
  produção** — 5 carrosséis, 10 auditorias de concorrente, 8 grupos de anúncio — e o
  contraexemplo que precisa virar série é justamento o `tarefas.md`, que todos escreveriam.
- **O que ficou de fora, e por quê:**
  | Arquivo | Motivo |
  |---|---|
  | `04-ponytail`, `05-caveman` | descartados hoje, com medição |
  | `08-obsidian-memory` | descartado em 17/08 |
  | `03-rtk`, `07-graphify` | instalados hoje |
  | `09-claude-memory-system` | o BaseOS **é** isso — `_memoria/` |
  | `06-memory-bootstrap` | `/instalar` e `/abrir` já cobrem |
  | `10-hooks-best-practices` | conferido: o `.githooks/pre-commit` já é fail-open por construção — todo caminho de falha sai com 0, só a detecção deliberada sai com 1. Nada a corrigir |
  | `settings.json.example` | o `.claude/settings.json` do BaseOS é mais forte: tem lista de `deny`; o deles só exemplifica hook |
  | `01-project-sanitation` | orientado a lint/typecheck/build, que o workspace não tem |
  | `02`, `06`, `07` (ESLint) | pertencem ao repositório da aplicação, não ao workspace |
  | `11`, `12`, `14` (agent-browser, context7, chrome-devtools) | avaliados à parte |
- **Reconsiderar quando:** houver cliente com aplicação real em produção — aí
  `01-project-sanitation` e os de ESLint passam a ter onde rodar. A ideia aproveitável do
  sanitation é a classificação do que fazer com o achado: *seguro por padrão* / *precisa do
  meu aval* / *fora de escopo, só registrar*.
- **Status:** ativa

### 2026-08-21 — Pack de produto digital: o BaseOS não é só de marketing
- **Correção de premissa, e ela é grande:** o BaseOS é guia para desenvolver **qualquer
  aplicação**, não workspace de cliente de marketing. Boa parte das decisões desta semana
  usou "cliente de marketing não tem build" como critério de descarte — critério errado.
- **O furo, medido antes de construir:** `PERFIS = ['marketing','produto-digital']` existia
  no código desde a v2.3.0, mas a única coisa que `produto-digital` mudava era **um `if`**
  que pulava a checagem de `sites/`. Nenhuma das 22 skills cobria desenvolvimento de
  aplicação. `templates/` não tinha nada de software. A estrutura de pastas era de
  marketing por inteiro. O perfil era um rótulo sem implementação.
- **Decisão de forma (do dono do produto):** um workspace pode ser **marketing e produto
  digital ao mesmo tempo** — a agência cuida da campanha do cliente e também constrói a
  aplicação dele. Todas as pastas e todas as skills são instaladas sempre. Isso mantém o
  índice de skills como lista fixa e **evita o acoplamento** que a frente "packs por
  perfil" carregava: instalação parcial quebraria o `verificar`, que compara índice com
  pastas instaladas.
- **O que entrou:** pastas `specs/`, `adrs/`, `releases/`; skills `/adr` e `/release`;
  campo `repositorio` no manifesto; `/planejar` ciente de onde gravar; `/novo-projeto` com
  a linha de aplicação; checagem 8 do `verificar`.
- **O que deliberadamente NÃO entrou, e o motivo:**
  - **`/spec`** — seria gêmea do `/planejar`, que já é "especificação técnica antes de
    executar". Em vez de duplicar, o `/planejar` ganhou critérios de aceite e passou a
    gravar em `specs/` quando é aplicação. Skill gêmea é o erro que o próprio
    `/mapear-rotinas` alerta: a IA escolhe a errada na hora.
  - **`/revisar`** — o Claude Code já tem `/security-review` e `/code-review` nativos.
    Skill própria competiria com ferramenta da casa, que é melhor mantida.
  - **`/criterios-aceite`** — virou seção dentro do `/planejar`. Critério separado do
    plano é critério que ninguém relê.
- **Por que `/adr` não é gêmea de nada:** plano é consumido na execução e morre; ADR fica e
  só é substituída por outra. É a mesma distinção entre `saidas/plano-*.md` e
  `_memoria/decisoes.md` — que segue sendo decisão de negócio, não de arquitetura.
- **O código não mora no workspace.** O workspace guarda a inteligência e aponta para o
  repositório do produto pelo campo `repositorio`. Caminho local o `verificar` confere de
  verdade; URL ele aceita sem checar — checar rede faria o verificador falhar sem internet,
  o oposto do que ele existe para fazer.
- **O que isso reabre:** Semgrep (o gatilho era "quando o pack de desenvolvimento existir"),
  quality gates de lint, `agent-browser`, `context7` e principalmente o **superpowers**, que
  eu havia descartado do produto por ser "metodologia de software num workspace de
  marketing" — argumento que morreu com a correção.
- **Ainda falta:** `/instalar` não pergunta o perfil nem entrevista sobre a aplicação; o
  manual não tem capítulo de produto digital; não existe `templates/` de software.
- **Status:** ativa

### 2026-08-21 — RTK e Graphify: instalados na máquina, barrados no produto
- **Decisão:** instalar os dois no ambiente de desenvolvimento, com as instruções em
  `~/.claude/CLAUDE.md` (nível de máquina) em vez dos arquivos de contexto do repositório.
  Nenhum dos dois entra no ZIP. `caveman` e `ponytail` ficaram de fora.
- **Por que o cuidado com onde as instruções moram:** os instaladores dos dois escrevem por
  padrão **dentro dos arquivos do produto**. O `rtk init` acrescentou 143 linhas ao `CLAUDE.md`;
  o `graphify install --platform gemini` acrescentou um bloco ao `GEMINI.md` e criou `.gemini/`
  na raiz. Os dois arquivos viajam no ZIP — o cliente receberia instrução para prefixar comandos
  com um binário que ele não tem. Revertido nos dois casos; `.rtk/`, `graphify-out/` e `.gemini/`
  foram para o `.gitignore`.
- **RTK — o que foi medido aqui, não o que o fabricante anuncia:** o ganho depende inteiramente
  de usar o subcomando certo. Prefixar tudo com `rtk`, que é a "regra de ouro" da documentação,
  dá **0%** nos comandos que mais pesam nesta stack.

  | caso | economia medida |
  |---|---|
  | `rtk err <cmd>` | 99% |
  | `rtk test <cmd>` (suíte `node --test`) | 97% |
  | `rtk git status` | 88% |
  | `rtk diff` | 83% |
  | `rtk ls` | 78% |
  | `rtk read` de `.js`, `rtk grep`, `cat`, `git log --oneline` | 0% |
  | `rtk tree` | quebrado no Windows: devolve vazio |

- **Graphify — entrou contra a recomendação, e o motivo fica registrado:** medido na mesma
  pergunta real ("quem usa `mesmoConteudo`"), `graphify explain` gastou 606 bytes contra 787 do
  `grep -rn` — 23% melhor que o que já se fazia, não as 49x anunciadas. O número grande do
  fabricante compara com **ler os arquivos inteiros** (29.218 bytes), que não é o caminho que se
  usa aqui. O grafo custa 1,2 MB em disco, é construído offline (`graphify update .`, 537 nós,
  sem LLM e sem API key) e a skill só carrega quando disparada — então o custo corrente é
  próximo de zero. Foi decisão do dono do produto depois da medição apresentada; reavaliar
  quando houver cliente com aplicação grande, que é onde o grafo passa a ganhar do grep.
- **Custo fixo por sessão:** as instruções globais custavam ~1.580 tokens em toda conversa.
  O catálogo original do rtk trazia cargo, dotnet, prisma, tsc, next, docker e kubectl — stacks
  que não existem aqui. Enxugado para o que foi medido: **~730 tokens**. Numa sessão pesada de
  Bash o rtk paga isso muitas vezes; numa sessão só de conteúdo, é prejuízo de ~730.
- **Telemetria:** rtk desligada e conferida (`consent: never asked, enabled: no`); graphify não
  tem. Atenção viva: o graphify manda **docs, PDFs e imagens** para extração semântica quando se
  usa o caminho com LLM. Usar sempre `graphify update .`, que é AST puro e offline.
- **Pendente:** `rtk init -g`, que instala o hook de reescrita automática de comandos, foi
  bloqueado por alterar configuração global do Claude Code. Sem ele o rtk funciona, mas por
  disciplina de uso e não automaticamente.
- **Status:** ativa

### 2026-08-21 — O sync passa a manter a lista de skills do CLAUDE.md
- **Decisão:** o `CLAUDE.md` sai de "nunca tocado" para "tocado só entre os marcadores
  `<!-- BASEOS:SKILLS:INICIO/FIM -->`". Fora do bloco, nada muda.
- **Motivo:** medido na jornada completa, não deduzido. Cliente com skill própria recebe uma
  skill nova do template; o sync registrava no `AGENTS.md` e não no `CLAUDE.md`, e o
  `/verificar` do cliente passava a acusar "skill instalada que não aparece na lista" com
  código 1. Entregar melhoria quebrava o cliente, toda vez. O bloco marcado existe justamente
  para ser mantido por máquina — é o mesmo mecanismo que o `verificar` usa para conferir.
- **Por que não é risco de sobrescrita:** a mescla preserva as linhas de skill que só o cliente
  tem, e a prosa dele fora dos marcadores nem entra na conta. O `CLAUDE.md` entrou no backup do
  sync junto com o resto.
- **Status:** ativa

### 2026-08-21 — Fim de linha não é conteúdo, na comparação do sync
- **Decisão:** o sync compara arquivo de texto normalizando CRLF/LF. Binário continua byte a
  byte — normalizar um PNG trocaria conteúdo legítimo.
- **Motivo:** o ZIP sai do `git archive`, que no Windows entrega CRLF; a cópia de trabalho de
  quem desenvolve está em LF. Byte a byte, **todos** os arquivos apareciam como "editados pelo
  cliente": medido no caminho real de distribuição, **27 falsos positivos**. O efeito prático era
  o pior possível em silêncio — o sync não entregava atualização nenhuma e ainda despejava 27
  arquivos `.baseos-novo` para o cliente conferir à mão. Depois da correção: 0.
- **Alternativa não adotada:** `.gitattributes` com `* text=auto eol=lf` deixaria o ZIP
  determinístico e atacaria a origem da diferença. Ficou de fora porque renormalizaria o
  repositório inteiro num commit gigante e não resolveria o caso do cliente cujo editor regrava
  o arquivo em CRLF sozinho — a normalização na comparação cobre os dois.
- **Status:** ativa

### 2026-08-21 — O sync só anda numa direção
- **Decisão:** a origem precisa ser `role=template` e o destino não pode ser. Opção inválida
  para o script com erro em vez de ser ignorada.
- **Motivo:** a única guarda era "o alvo é o próprio template", que não pega o caminho invertido.
  O `sincronizar.js` viaja dentro do ZIP, então toda pasta de cliente tem uma cópia dele —
  rodar de lá apontando para o modelo escreve o cliente por cima do material de onde todos os
  próximos clientes nascem. Aconteceu de verdade nesta sessão, por uma flag escrita errada que
  o script engolia em silêncio, deixando o valor dela cair como se fosse o caminho do cliente.
  Nada foi perdido, e o motivo importa: o padrão conservador de não sobrescrever o que difere
  segurou tudo. A guarda existe para o dia em que alguém rodar com `--sobrescrever-editados`.
- **Detalhe que não é óbvio:** o destino olha o campo cru do `role`, não o `papel()`. Workspace
  criado antes do manifesto não tem o campo e o padrão o leria como `template` — e é justamente
  esse o workspace que mais precisa receber sync.
- **Status:** ativa

### 2026-08-21 — Semgrep: instalado na máquina de desenvolvimento, fora do produto
- **Decisão:** não adicionar a skill `semgrep/skills` ao BaseOS. O Semgrep fica instalado na
  máquina de quem desenvolve o produto, com telemetria desligada, e não entra nos pré-requisitos
  nem no workspace de cliente.
- **Motivo:** rodado no template antes de decidir — **104 regras, 66 arquivos, zero achados**.
  Os ~1.400 linhas de JS não fazem chamada de rede, não recebem entrada além do stdin, não montam
  SQL e não usam `eval`. Num workspace de cliente de marketing o código é esse mais landing page
  estática, ou seja, superfície quase nula. Em troca, adicionaria Python e `pip` aos
  pré-requisitos de um produto que acabou de tirar o GitHub do caminho crítico do leigo.
- **Telemetria — importante:** o padrão do Semgrep é `auto`, que **envia métricas de uso sempre
  que o `--config` puxa regras do registro deles**. O comando `semgrep --config auto`, que é o
  divulgado por aí, se recusa a rodar com métricas desligadas. Está configurado
  `SEMGREP_SEND_METRICS=off` como variável de ambiente do usuário, então o modo que exigiria
  envio falha com erro em vez de mandar em silêncio. Para escanear, usar conjunto específico:
  `semgrep --config p/javascript .`
- **Alternativa em uso:** o `/security-review` do Claude Code cobre o mesmo terreno para este
  tamanho de código sem instalar nada, sem Python e sem telemetria.
- **Reconsiderar quando:** o pack de desenvolvimento existir e houver cliente com aplicação real
  em Node ou Python — aí a superfície justifica, e o publicador é a própria Semgrep, que é a
  categoria confiável do ecossistema.
- **Status:** ativa

### 2026-08-21 — Ecossistema de skills (skills.sh / npx skills): consultar, não instalar
- **Decisão:** não adotar o `npx skills` como dependência do BaseOS. Usar o `skills find` /
  `skills use` como **pesquisa**, para comparar com as skills próprias e absorver o que for
  melhor, escrito em português e ligado ao `_memoria/`.
- **Motivo:** três coisas. (1) Skill não é biblioteca — é instrução que o agente segue com acesso
  à pasta inteira do cliente, então instalar de terceiro sem ler é diferente de `npm install`.
  (2) Nos domínios de marketing quem publica são pessoas físicas, validadas por número de
  instalação; nos de desenvolvimento quem publica são os donos da tecnologia (Firebase, Google,
  Sentry). (3) Instalar skill por fora quebra a checagem de índice do `verificar` — testado:
  dois ALERTAs e código 1, porque a skill nova não está no `AGENTS.md` nem no `CLAUDE.md`.
- **O que já rendeu:** a seção "7. Negócio local" de `templates/referencias/seo-tecnico.md` saiu
  da comparação com `agricidaniel/claude-seo@seo-local` (MIT). A skill `copywriting` foi
  descartada — a nossa ganha porque lê `preferencias.md` em vez de entrevistar a cada uso.
- **Reconsiderar quando:** o pack de desenvolvimento existir. Aí o catálogo passa a bater
  (arquitetura, segurança, backend, deploy) e quem publica são os donos das tecnologias. Nesse
  momento, resolver antes o registro automático no índice.
- **Também vale saber:** se existe skill de SEO local decente e gratuita num diretório público,
  as 22 skills não são o diferencial do BaseOS — o `_memoria/` é. Isso enfraquece "compre pelas
  skills" como argumento de venda e fortalece "compre pela memória", que é o verdadeiro.
- **Status:** ativa

### 2026-08-17 — GitHub é opcional; o histórico local é o padrão
- **Decisão:** `npm run init:cliente` cria o repositório local e o primeiro commit sozinho.
  `/salvar` grava localmente e só oferece a nuvem uma vez; recusada, não reaparece.
- **Motivo:** o produto é vendido para quem não é desenvolvedor, e GitHub era dependência dura
  e invisível — `/salvar` é rotina diária, o hook bloqueava commit e a Fase 5 do `/instalar`
  mandava criar repositório privado, mas a palavra "GitHub" não aparecia uma vez no manual.
  Push recusado, conflito de merge e falha de autenticação são as três coisas que travam um
  leigo em definitivo, e nenhuma delas existe no fluxo local.
- **Status:** ativa

### 2026-08-17 — Distribuição é só ZIP
- **Decisão:** o `git clone` sai do README; o manual passa a ser a fonte do caminho de instalação.
- **Motivo:** o README mandava clonar uma URL ilustrativa que não existia — quem copiava e
  colava recebia `repository not found`. Os dois documentos descreviam
  produtos diferentes, e só o do manual é operável por quem não é técnico.
- **Status:** ativa

### 2026-08-17 — Obsidian não entra
- **Decisão:** não adotar wikilinks, frontmatter de metadados nem `.obsidian/` no template.
- **Motivo:** contraria a decisão de tornar o produto operável por leigo — é mais um aplicativo
  para instalar e mais um modelo mental (vault, grafo, wikilink), logo depois de termos removido
  o GitHub do caminho crítico pelo mesmo motivo. E grafo de 7 arquivos de memória não informa
  nada: o valor do Graph View aparece com centenas de notas. A necessidade real por trás da
  proposta — saber quando a memória foi revisada pela última vez — já é resolvida pelo git, que
  não exige manutenção e não tem como mentir, ao contrário de carimbo escrito à mão.
- **Reconsiderar quando:** a memória de um cliente passar de algumas dezenas de notas atômicas.
- **Status:** ativa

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

### `/ingerir` — entrada de conhecimento externo
Único gap real de skill hoje: nenhuma das 22 aceita link. O `/analisar-dados` só recebe arquivo
(CSV, XLSX, JSON, TXT, PDF), e o `yt-dlp` está catalogado em `templates/ferramentas/catalogo.md`
sem que nenhuma skill o use.

Escopo: **entrada externa que não é arquivo** — vídeo, página web, transcrição de call — destilada
numa nota curta. Não pode absorver análise de planilha, ou vira gêmea do `/analisar-dados` e a IA
escolhe a errada na hora, que é exatamente o que o `/mapear-rotinas` alerta.

Depende de `scripts/` estar visível para o agente (feito) e, para vídeo, do `yt-dlp` instalado.

### Limitações conhecidas, não corrigidas de propósito

- **`core.hooksPath` não viaja em `git clone`.** Vive no `.git/config` local. Hoje isso pesa menos:
  a distribuição é por ZIP e o `init-cliente.js` configura no `git init`. Ainda vale para quem
  clonar o template.
- **`.claudeignore` é decorativo — confirmado por teste (2026-08-21).** O teste previsto aqui foi
  executado: criado um arquivo dentro de `conteudo/` (pasta listada no `.claudeignore`) e lido pelo
  agente **sem bloqueio e sem prompt de permissão**. Ou seja, o Claude Code não honra esse arquivo
  nesta versão — quem confia nele para manter dado de cliente fora do contexto está confiando em
  nada. O `.geminiignore` continua real: o Gemini CLI documenta e respeita o dele.
  **Ainda não removido, e a remoção não é de uma linha:** a checagem 6 do `verificar.js` exige que os
  dois arquivos sejam idênticos, então apagar um quebra o verificador. O que de fato protege leitura
  hoje é o `deny` do `.claude/settings.json` (`.env`, `*.pem`, `*.key`, `credentials.json`, `secrets.json`).

### Candidatos da 7.x

- **Exceção de produção pela prova de homologação.** Portar `hlg-validado` e a leitura da prova
  para um hook do produto. Só então a regra "produção sem sim quando o mesmo commit passou na
  homologação" pode entrar no `CLAUDE.md`. O `faixa-producao` já lê a prova.
- **Máscara de segredo no produto.** Um `npm run mascarar -- <comando>` que troca valor de segredo
  por `[*** NOME]` e mantém o código de saída, e um vigia `PostToolUse` que alerta segredo na saída.
- **Skills `site-estatico` e `engenharia-ia`.** Versão nos arquivos citados no HTML (`style.css?v=2`)
  e eval antes e depois de mudar prompt ou modelo. Hoje vivem só na máquina de desenvolvimento.

### Próximas frentes acordadas

1. **Instalação seletiva por capability.** O manifesto v2 e o registry já existem. Falta a
   instalação criar só as pastas daquele domínio, e as skills
   exclusivas de marketing (`/anuncio-google`, `/relatorio-ads`, `/seo`, `/carrossel`,
   `/publicar-tema`, `/aprovar-post`, `/responder-avaliacoes`, `/resumo-semanal`, `/proposta`) serem
   instaladas por perfil em vez de virem todas sempre. **Atenção ao acoplamento:** o `verificar.js`
   compara o índice de skills com as pastas instaladas e falha quando divergem — instalação parcial
   quebra o verificador se o índice continuar sendo uma lista fixa. `consultoria` só entra na lista
   de perfis válidos quando tiver implementação.
2. **Expandir o App Adapter.** O adapter Node e os gates já existem. Faltam Python, migrations,
   segurança, dependências e integração com CI/deploy.
3. **Agentes de produção e revisão.** Um `implementador` (mudança já decidida, paraleliza com worktree)
   e um `revisor` adversarial que nunca escreveu o código. Papéis por formato de saída e por
   independência, não por cargo — "PM" e "dev sênior" como personas não acrescentam capacidade, e
   julgamento continua na thread principal, que é a única com o histórico do cliente.
4. **Comandos nativos por ferramenta.** Converter cada `SKILL.md` no formato de comando do Gemini CLI,
   para ter `/carrossel` de verdade fora do Claude Code. Só vale se a ergonomia de slash command
   passar a importar — a tabela de gatilhos do `AGENTS.md` já cobre a execução.
