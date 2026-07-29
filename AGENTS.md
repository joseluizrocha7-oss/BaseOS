# BaseOS — Instruções para Agentes de IA (AGENTS.md)

> Sistema de inteligência por cliente/projeto. Cada repositório é dedicado a um negócio — acumulando memória, histórico e contexto estratégico.

---

## 🎯 Princípios Fundamentais de Operação (Boas Práticas de Engenharia)

1. **Verificação Obrigatória (Rule of Gold):** Nunca declare uma tarefa ou entrega como concluída sem antes testar e verificar empiricamente o resultado (builds, execução de scripts, layout em `sites/`, integridade de arquivos).
2. **Planejar Antes de Executar:** Em tarefas complexas, formule o plano de implementação e a especificação técnica antes de alterar código ou produzir mídias volumosas.
3. **Memória Persistente:** Consulte sempre os arquivos de `_memoria/` e `identidade/` antes de gerar estratégias, conteúdos, códigos ou análises.
4. **Foco em Qualidade ("Slow is Fast"):** Priorize precisão, estética premium (vanilla CSS, micro-animações, design limpo) e código robusto sobre entregas apressadas ou superficiais.

---

## 📁 Estrutura do Workspace

- `_memoria/` — Quem é o cliente (`empresa.md`), mercado (`mercado.md`), tom de voz (`preferencias.md`), metas (`estrategia.md`), decisões já tomadas (`decisoes.md`) e ferramentas (`stack.md`)
- `identidade/` — Guia de marca, logo, cores e `design-guide.md`
- `templates/` — Templates reutilizáveis (ex: `site-base/`) — copiar antes de customizar, nunca editar direto
- `sites/` — Sites e landing pages (cada subpasta é um deploy independente no Cloudflare Pages)
- `conteudo/` — Posts, carrosséis, artigos de blog e textos produzidos
- `ads/` — Campanhas de tráfego pago (Google Ads, Meta Ads) e exports de performance
- `seo/` — Pesquisa de palavras-chave, estratégia e auditoria
- `relatorios/` — Relatórios mensais executivos e análises de ROI
- `reunioes/` — Notas de reuniões, alinhamentos e decisões estratégicas
- `saidas/` — Diagnósticos, propostas comerciais e documentos pontuais
- `dados/` — Arquivos brutos para análise (CSV, XLSX, PDF)
- `scripts/` — Automações e scripts utilitários do projeto
- `tarefas.md` — Checklist de entregas em andamento e backlog
- `baseos.config.json` — Configuração da agência/desenvolvedor White Label

---

## 🧠 Fluxo de Leitura de Contexto

No início de qualquer sessão ou tarefa relevante, a IA deve ler:

1. `baseos.config.json` — Configurações da agência White Label
2. `_memoria/empresa.md` — Negócio, público-alvo e diferenciais
3. `_memoria/preferencias.md` — Tom de voz, estilo visual e restrições
4. `_memoria/estrategia.md` — Foco atual e prioridades do ciclo
5. `_memoria/decisoes.md` — Decisões já tomadas ou descartadas
6. `_memoria/stack.md` — Ferramentas ativas e infraestrutura
7. `identidade/design-guide.md` — Diretrizes visuais

---

## 🔁 Fluxo de Trabalho & Aprendizado Contínuo

- **Verificação de Skills:** Antes de realizar uma tarefa, verifique se existe uma skill relevante em `.claude/skills/` ou `.agents/skills/`.
- **Aprender com Correções:** Sempre que o usuário fornecer uma instrução permanente ou correção ("na verdade é assim", "sempre faça...", "evite..."), pergunte se deve registrar a regra em `_memoria/preferencias.md` ou `_memoria/empresa.md`.
- **Atualização de Memória:** Ao concluir entregas estratégicas ou mudanças de direcionamento, ofereça para atualizar os arquivos de memória ou execute a skill `/atualizar`.

---

## 🎭 Divisão de papéis

O sistema funciona por completo em um único modelo. Havendo suporte a subagentes na
ferramenta em uso, vale separar:

- **Julgamento** (diagnóstico, planejamento, decisão de prioridade) — modelo mais capaz,
  com o histórico completo do cliente em contexto
- **Produção** (carrossel, CSV de campanha, relatório, proposta) — formato já definido,
  modelo intermediário resolve
- **Busca** (palavra-chave, concorrência) — mecânica e ruidosa; isolar mantém a conversa
  principal limpa

No Claude Code isso está em `.claude/agents/`. Em ferramentas sem subagente, tratar como
orientação de qual modelo usar em cada tipo de tarefa.

---

## 🔒 Regras de Segurança & White Label

- Não exponha segredos ou chaves de API em arquivos commitados.
- Respeite o modo White Label definido em `baseos.config.json`.
- Mantenha a separação entre o template BaseOS e os dados privados de cada cliente.
