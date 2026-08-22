# BaseOS — Sistema Operacional de IA (White Label)

**O sistema operacional de IA para qualquer negócio e agência digital.**

BaseOS transforma um repositório Git em um cérebro digital dedicado a um cliente ou projeto. Cada instalação acumula memória, histórico e contexto — quanto mais é usado, mais preciso se torna o diagnóstico, a estratégia e as entregas da IA.

100% **White Label**, compatível com múltiplos agentes (**Claude Code, Gemini CLI, Antigravity, Cursor e Codex**). Setup em menos de 10 minutos.

---

## ⚡ Por que usar o BaseOS?

- **Cérebro Único por Cliente:** Nunca mais re-explique o negócio, tom de voz ou objetivos do cliente a cada novo chat de IA.
- **Estrutura Pronta para Produção:** Pastas organizadas para sites/LPs, campanhas pagas, SEO, posts, relatórios e reuniões.
- **Multi-Agente & Agênte-Agnóstico:** Funciona nativamente com [AGENTS.md](AGENTS.md) e [CLAUDE.md](CLAUDE.md).
- **Práticas do Criador do Claude Code:** Incorpora verificação automática de entregas, planejamento obrigatório (spec-first) e foco na qualidade máxima ("slow is fast").
- **White Label Total:** Personalizável via [baseos.config.json](baseos.config.json) para a sua agência ou estúdio.

---

## 🚀 Como Funciona

```
Novo cliente → copie a pasta do BaseOS → npm run init:cliente → /instalar → trabalha
```

Tudo que você produz fica registrado: reuniões, relatórios, campanhas, SEO, conteúdo, sites. A IA lê esse histórico antes de responder.

---

## 💻 Instalação & Setup

> **O passo a passo completo, com telas e solução de problemas, está no
> [manual.html](manual.html)** — abra no navegador. O resumo abaixo é para quem já conhece.

### Pré-requisitos

- [Node.js LTS](https://nodejs.org) — roda os scripts do BaseOS
- [VS Code](https://code.visualstudio.com/) ou [Antigravity IDE](https://antigravity.google.com)
- Um assistente de IA: [Claude Code](https://claude.com/claude-code) (`npm install -g @anthropic-ai/claude-code`), Gemini CLI ou Antigravity
- [Git](https://git-scm.com/downloads) — opcional, mas sem ele não existe o "desfazer"

### Criando um workspace para um cliente novo

1. **Descompacte o ZIP e renomeie a pasta** (`BaseOS`) com o nome do cliente — cada cliente é
   uma cópia independente. Abra a pasta no VS Code e use o terminal integrado (`Ctrl+'`).

2. **Prepare a pasta:**
   ```bash
   npm run init:cliente
   ```
   Pergunta o nome e o segmento, marca a pasta como workspace de cliente, cria o
   histórico local — que é o que permite desfazer qualquer alteração depois — e
   instala o método de desenvolvimento no assistente. Nada sai do seu computador.

   O método (plugin `superpowers`) faz o assistente testar antes de codar,
   investigar a causa antes de consertar e revisar o próprio trabalho. Sem Claude
   Code na máquina o passo é pulado com aviso, e o resto funciona igual.

3. **No assistente de IA, rode:**
   ```
   /instalar
   ```
   ~10 minutos de entrevista sobre o negócio, público, tom de voz e stack.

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
| Identidade Visual | `identidade/design-guide.md` | Cores, tipografia e guia visual |
| Reuniões | `reunioes/` | Decisões tomadas, direções combinadas |
| Resultados | `relatorios/` | O que funcionou, ROI e performance |
| Anúncios | `ads/` | Criativos, públicos, campanhas |
| SEO | `seo/` | Palavras-chave, auditorias e gaps |
| Sites e LPs | `sites/` | Sites deployados no Cloudflare Pages |
| Especificações | `specs/` | O que a aplicação precisa fazer e como se confere |
| Arquitetura | `adrs/` | Por que o sistema é assim, e o que foi descartado |
| Versões | `releases/` | O que subiu, quando, e como voltar atrás |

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
- `/novo-projeto` — Abre uma frente de trabalho com pasta, briefing e contexto próprio

### Conteúdo & Estratégia
- `/diagnostico` — Leitura completa do histórico e diagnóstico estratégico
- `/reuniao` — Registro estruturado de reunião, com captura de decisões
- `/resumo-semanal` — Boletim executivo da semana pronto pra mandar pro cliente
- `/carrossel` — Criação de carrossel 1080x1350 + legenda
- `/publicar-tema` — Artigo de blog + carrossel + 3 legendas num comando
- `/aprovar-post` — Publica o artigo no site e posta o carrossel no Instagram e Facebook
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

O BaseOS é um produto comercial da Rocha Digital Studio. O uso é regido pela
[LICENCA.md](LICENCA.md): white label liberado para os seus clientes, revenda e
redistribuição do template proibidas. O manual completo está em [manual.html](manual.html).
