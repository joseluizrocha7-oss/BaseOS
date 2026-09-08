# BaseOS — Sistema Operacional de IA (White Label)

**Engineering harness e sistema operacional de IA para produto e marketing.**

BaseOS transforma um repositório Git em um cérebro digital dedicado a um cliente ou projeto. Cada instalação acumula memória, histórico e contexto — quanto mais é usado, mais preciso se torna o diagnóstico, a estratégia e as entregas da IA.

100% **White Label**, compatível com múltiplos agentes (**Claude Code, Gemini CLI, Antigravity, Cursor e Codex**). Setup em menos de 10 minutos.

A partir da V4, o BaseOS assume **operador técnico**: alguém que trabalha com IA, CLI, git e MCP no dia a dia. A última versão pensada para operador não técnico é a V3 (tag `v3-final`).

---

## ⚡ Por que usar o BaseOS?

- **Cérebro Único por Cliente:** Nunca mais re-explique o negócio, tom de voz ou objetivos do cliente a cada novo chat de IA.
- **Estrutura Pronta para Produção:** Pastas organizadas para sites/LPs, campanhas pagas, SEO, posts, relatórios e reuniões.
- **Gates de Engenharia Executáveis:** Projetos locais podem declarar ou detectar lint, typecheck, testes, build e E2E, com evidência em JSON.
- **Multi-Agente & Agênte-Agnóstico:** Funciona nativamente com [AGENTS.md](AGENTS.md) e [CLAUDE.md](CLAUDE.md).
- **Práticas do Criador do Claude Code:** Incorpora verificação automática de entregas, planejamento obrigatório (spec-first) e foco na qualidade máxima ("slow is fast").
- **White Label Total:** Personalizável via [baseos.config.json](baseos.config.json) para a sua agência ou estúdio.

---

## 🚀 Como Funciona

```
Novo cliente → git clone → npm run init:cliente → /instalar → trabalha
```

Tudo que você produz fica registrado: reuniões, relatórios, campanhas, SEO, conteúdo, sites. A IA lê esse histórico antes de responder.

Para aplicações, o padrão é manter o código no mesmo workspace, em `apps/<nome>/`, e declarar
o projeto em `baseos.config.json`. O BaseOS detecta scripts Node e roda os gates sem usar shell:

```bash
npm run engenharia:doctor
npm run engenharia:verify
```

`doctor` só inspeciona. `verify` executa os gates e grava a evidência local em
`saidas/evidencias/`.

### Comece pelo tipo de projeto, não pela stack

O BaseOS traz blueprints versionados para site, landing page, SaaS, ERP e automação. Eles criam o
briefing, o contexto local, a spec e o registro no manifesto sem escolher framework, banco ou deploy
antes de entender o problema:

```bash
npm run projeto -- listar
npm run projeto -- criar --tipo saas --nome meu-produto --objetivo "Resolver um problema mensurável"
```

Depois da spec, decisões caras viram ADR e a implementação declara gates executáveis. Assim, o
mesmo método atende desde uma página simples até um sistema com módulos e auditoria sem fingir que
todos precisam da mesma arquitetura.

### Governança do harness

Três comandos nativos mantêm o sistema legível e seguro, sem instalar dependência externa:

```bash
npm run seguranca                 # permissões, segredos, hooks e sinais de injeção
npm run contexto                  # contexto base estimado por assistente
npm run memoria -- listar         # aprendizados em quarentena
```

Um aprendizado inferido entra com `npm run memoria -- propor ...` e só vira memória autoritativa
depois de `npm run memoria -- aprovar <id>`. Rejeições continuam registradas para auditoria. A
fronteira do `propor` recusa padrão de segredo e texto acima de 12.000 caracteres; o scanner é
somente leitura, varre também `_memoria/` e nunca imprime o valor completo de um segredo encontrado.

Para memória **episódica** de sessão (o que aconteceu dentro das conversas, entre harnesses e
máquinas), existe integração opcional com o ai-memory via MCP — receita e limites em
[templates/referencias/memoria-episodica.md](templates/referencias/memoria-episodica.md).

### Segurança no auto mode

O BaseOS não altera `~/.claude/settings.json` durante a instalação. Regras globais afetariam todos
os projetos da máquina, não apenas o cliente atual. As ações externas usam duas barreiras locais:
aprovação explícita do conteúdo e dos canais na conversa e `permissions.ask` para o comando de
publicação. Regras pessoais ou corporativas de `autoMode` são uma configuração opcional do operador.

---

## 💻 Instalação & Setup

### Pré-requisitos

- [Node.js LTS](https://nodejs.org) + npm — rodam os scripts do BaseOS
- [Git](https://git-scm.com/downloads) — o workspace nasce clonado; histórico é parte do produto
- Um assistente de IA: [Claude Code](https://claude.com/claude-code), Gemini CLI, Antigravity, Cursor ou Codex
- `gh` (GitHub CLI) — opcional, encurta o `/salvar` para a nuvem

Python e pip não são requisitos do núcleo. Instale-os somente quando uma aplicação Python realmente
fizer parte do workspace; o `/instalar` verifica as ferramentas conforme as capabilities escolhidas.

### Criando um workspace para um cliente novo

1. **Clone o template e renomeie** — cada cliente é uma cópia independente:
   ```bash
   git clone <url-do-seu-template> <nome-do-cliente> && cd <nome-do-cliente>
   ```

2. **Rode `npm run init:cliente`.** Pergunta nome e segmento, marca a pasta como workspace
   de cliente, reinicia o histórico git local e instala o método de desenvolvimento no
   assistente (plugin `superpowers`; sem Claude Code na máquina o passo é pulado com aviso).

3. **No assistente de IA, rode `/instalar`** — ~10 minutos de entrevista sobre o negócio,
   público, tom de voz e stack.

4. **Confira:** abra uma conversa nova e digite `/abrir`. O sistema deve devolver um
   resumo do cliente sem você explicar nada.

---

## 📊 Inteligência Acumulada por Pasta

| O que você registra | Onde | O que a IA aprende |
|---|---|---|
| Configurações da Agência | `baseos.config.json` | Branding da agência e regras White Label |
| Negócio e público | `_memoria/empresa.md` | Produto, diferenciais, perfil de cliente |
| Concorrência | `_memoria/mercado.md` | Posicionamento, oportunidades, ameaças |
| Tom de voz | `_memoria/preferencias.md` | Como comunicar, o que evitar |
| Foco atual | `_memoria/estrategia.md` | Prioridades, metas, prazos |
| Decisões tomadas | `_memoria/decisoes.md` | O que já foi decidido ou descartado — evita repetir sugestão |
| Infraestrutura | `_memoria/stack.md` | Ferramentas, integrações e hospedagem |
| Aprendizados propostos | `_memoria/pendentes.md` | Quarentena não autoritativa até aprovação humana |
| Identidade Visual | `identidade/design-guide.md` | Cores, tipografia e guia visual |
| Reuniões | `reunioes/` | Decisões tomadas, direções combinadas |
| Resultados | `relatorios/` | O que funcionou, ROI e performance |
| Anúncios | `ads/` | Criativos, públicos, campanhas |
| SEO | `seo/` | Palavras-chave, auditorias e gaps |
| Sites e LPs | `sites/` | Sites deployados no Cloudflare Pages |
| Especificações | `specs/` | O que a aplicação precisa fazer e como se confere |
| Arquitetura | `adrs/` | Por que o sistema é assim, e o que foi descartado |
| Versões | `releases/` | O que subiu, quando, e como voltar atrás |
| Projetos e gates | `baseos.config.json` | Onde está o código e quais provas precisam passar |

---

## 🌐 Deploy de Sites (Cloudflare Pages)

Cada site ou landing page é mantida em sua própria subpasta dentro de `sites/`:

```
sites/
├── principal/        ← site institucional
├── lp-produto-a/     ← landing page A
└── lp-produto-b/     ← landing page B
```

No Cloudflare Pages, crie um projeto por site apontando para a subpasta correspondente. O restante do repositório nunca é exposto publicamente.

Ao criar um site novo, copie `templates/site-base/` para dentro de `sites/<nome>/` como ponto de partida — HTML + CSS vanilla, responsivo, com dark/light mode já pronto — em vez de construir a estrutura do zero.

---

## 🛠️ Skills Disponíveis

<!-- BASEOS:SKILLS:INICIO -->

### Núcleo & Qualidade
- `/instalar` — Setup inicial do cliente e parametrização
- `/abrir` — Carrega o contexto antes de sessões estratégicas
- `/atualizar` — Varre o workspace e atualiza os arquivos de memória
- `/salvar` — Commit + push no repositório do cliente
- `/verificar` — Verificação de integridade: memória, índice de skills, versão e entregas
- `/planejar` — Elabora plano de implementação e especificação técnica antes da execução
- `/mapear-rotinas` — Transforma tarefas repetitivas em novas skills
- `/atualizar-baseos` — Sincroniza um workspace de cliente com a versão atual do template

### Clientes & Projetos
- `/novo-projeto` — Inicia uma frente com blueprint, briefing, spec e contexto próprio

### Conteúdo & Estratégia
- `/diagnostico` — Leitura completa do histórico e diagnóstico estratégico
- `/reuniao` — Registro estruturado de reunião, com captura de decisões
- `/resumo-semanal` — Boletim executivo da semana pronto pra mandar pro cliente
- `/carrossel` — Criação de carrossel 1080x1350 + legenda
- `/publicar-tema` — Artigo de blog + carrossel + 3 legendas num comando
- `/aprovar-post` — Com os adaptadores configurados, publica o artigo e as peças após confirmação explícita
- `/responder-avaliacoes` — Redige resposta individual para cada review do Google
- `/seo` — Auditoria e fluxo completo de SEO em 8 passos
- `/anuncio-google` — Campanha em CSV para Google Ads Editor
- `/relatorio-ads` — Leitura de exports do Google/Meta Ads e relatório de ROI

### Produto Digital
- `/adr` — Registro de decisão de arquitetura: o que foi decidido, o que foi descartado e o que custa
- `/release` — Fechamento de versão: nota pra quem usa, checklist de deploy e caminho de volta
- `/paralelizar` — Quebra um lote de tarefas em ondas seguras e dispara os agentes juntos
- `/depurar` — Causa raiz antes de correção: nada de remendo em sintoma
- `/tdd` — Teste antes do código, e visto falhando — teste que você não viu falhar não prova nada

### Produção & Comunicação
- `/proposta` — Proposta comercial em HTML responsivo
- `/analisar-dados` — Interpreta CSV, XLSX ou PDF e devolve leitura executiva
- `/email-profissional` — Email pronto pra enviar, calibrado ao destinatário

<!-- BASEOS:SKILLS:FIM -->

---

## 📜 Licença

O uso do BaseOS é regido pela [LICENCA.md](LICENCA.md): white label liberado para os seus clientes, revenda e
redistribuição do template proibidas. Suporte e atualizações pelo canal informado na compra ou em
`baseos.config.json`.
