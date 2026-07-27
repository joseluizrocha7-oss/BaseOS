---
name: verificar
description: Executa o loop de verificação automática de integridade (Boris Cherny Hábito #1) validando arquivos de memória, builds de sites e qualidade das entregas.
---

# Skill: `/verificar` — Loop de Verificação Automática

Esta skill implementa a **regra de ouro de verificação pré-entrega**: a IA é responsável por testar e auditar seu próprio trabalho antes de apresentar a entrega final ao usuário.

---

## 📋 Passos de Execução

1. **Varredura de Integridade Automática:**
   Executar o script de verificação no terminal:
   ```bash
   npm run verificar
   ```

2. **Checagem de Entregas Recentes:**
   - **Sites / LPs (`sites/`):** Verificar se o HTML/CSS renderiza corretamente, não possui erros de sintaxe ou links quebrados, e atende ao padrão estético do `identidade/design-guide.md`.
   - **Conteúdos / Posts (`conteudo/`):** Confirmar tom de voz com `_memoria/preferencias.md` e ausência de placeholders.
   - **Relatórios & Diagnósticos (`relatorios/`, `saidas/`):** Confirmar formatação visual limpa, tabelas markdown corretas e presença de conclusões acionáveis.
   - **Campanhas (`ads/`):** Validar parâmetros CSV para Google Ads / Meta Ads.

3. **Sintetizar Resultado:**
   - Apresentar um resumo dos testes realizados.
   - Se algum item falhar, a IA deve corrigir antes de considerar a tarefa finalizada.
