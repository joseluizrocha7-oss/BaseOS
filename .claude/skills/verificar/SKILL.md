---
name: verificar
description: >
  Executa o loop de verificação de integridade — arquivos de memória, índice de skills,
  versão, builds de sites e qualidade das entregas (Boris Cherny Hábito #1). Dispare com
  "/verificar", "confere se está tudo certo", "roda a verificação", "tá tudo no lugar?",
  ou antes de declarar qualquer entrega pronta.
---

# Skill: `/verificar` — Loop de Verificação Automática

Esta skill implementa a **regra de ouro de verificação pré-entrega**: a IA é responsável por testar e auditar seu próprio trabalho antes de apresentar a entrega final ao usuário.

---

## 📋 Passos de Execução

1. **Varredura de Integridade Automática:**

   Em workspace de cliente já instalado — memória vazia conta como falha:
   ```bash
   npm run verificar -- --estrito
   ```

   No template ainda não instalado, ou quando só interessa a integridade:
   ```bash
   npm run verificar
   ```

   O script separa dois níveis: **ALERTA** é integridade quebrada (arquivo ausente, JSON
   inválido, skill fora do índice, versão divergente ou alerta de segurança) e sempre faz o comando
   sair com código 1. **PENDENTE** é campo de memória em branco, aprendizado aguardando decisão ou
   aviso heurístico — normal num template recém-copiado, só vira falha com `--estrito`. Alerta não
   se contorna: corrigir antes de seguir.

   A varredura inclui `npm run seguranca`, a integridade de `_memoria/pendentes.md`, o estado dos
   hooks de enforcement (ausente ou desligado vira PENDENTE), a sintaxe de todo `.js` em `scripts/`
   e o orçamento aproximado de `npm run contexto`. Segredo encontrado nunca deve ser repetido na
   resposta.

2. **Checagem de Entregas Recentes:**
   - **Aplicações (`projects`):** Rodar `npm run engenharia:doctor` para conferir a descoberta e
     `npm run engenharia:verify` para executar lint, typecheck, teste, build, E2E e auditoria de
     dependências declarados ou detectados. Evidência vermelha bloqueia a entrega. Antes do primeiro
     deploy, conferir também o checklist de `templates/referencias/seguranca-app.md`.
   - **Sites / LPs (`sites/`):** Verificar se o HTML/CSS renderiza corretamente, não possui erros de sintaxe ou links quebrados, e atende ao padrão estético do `identidade/design-guide.md`.
   - **Conteúdos / Posts (`conteudo/`):** Confirmar tom de voz com `_memoria/preferencias.md` e ausência de placeholders.
   - **Relatórios & Diagnósticos (`relatorios/`, `saidas/`):** Confirmar formatação visual limpa, tabelas markdown corretas e presença de conclusões acionáveis.
   - **Campanhas (`ads/`):** Validar parâmetros CSV para Google Ads / Meta Ads.

3. **Sintetizar Resultado:**
   - Apresentar um resumo dos testes realizados.
   - Se algum item falhar, a IA deve corrigir antes de considerar a tarefa finalizada.
