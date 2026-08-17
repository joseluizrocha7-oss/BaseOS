---
name: planejar
description: >
  Cria especificação técnica e plano de implementação antes de executar mudança grande,
  refatoração ou sistema novo (Boris Cherny Hábito #3 — Spec First). Dispare com "/planejar",
  "faz um plano antes", "monta a especificação", "como a gente estrutura isso", ou antes de
  qualquer alteração estrutural no workspace.
---

# Skill: `/planejar` — Especificação & Planejamento Prévio

Esta skill implementa o hábito de **"Planejar Antes de Executar"**. Evita desperdício de tokens, reescritas e bugs estruturais ao garantir que toda demanda complexa tenha uma especificação aprovada antes da codificação ou produção.

---

## 📋 Passos de Execução

1. **Investigar Requisitos & Contexto:**
   - Ler `_memoria/empresa.md` e `_memoria/estrategia.md` para entender a meta do cliente.
   - Ler a arquitetura atual das pastas envolvidas (`sites/`, `ads/`, `scripts/`, etc.).

2. **Gerar Especificação / Plano de Implementação:**
   Criar um documento em `saidas/plano-<nome-da-tarefa>-<data>.md` contendo:
   - **Objetivo Claro:** O que será construído e por quê.
   - **Componentes & Arquivos Afetados:** Lista de arquivos a modificar/criar.
   - **Decisões de Design/Arquitetura:** Padrões estéticos e de código.
   - **Plano de Verificação:** Como a entrega será testada.

3. **Submeter para Revisão:**
   Apresentar o plano ao usuário ou revisar internamente antes de iniciar a modificação dos arquivos.
