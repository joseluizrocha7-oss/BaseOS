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

     **Escolher a trilha pelo risco** com `npm run engenharia:verify -- --trilha rapida|frente|completa|auto`.
     Sem `--trilha`, roda a completa. A bateria inteira em toda mudança atrasa a entrega; por isso:
     - **Rápida** (~15 min): tela, texto, layout e ajuste que não mexe em banco, autenticação, pagamento,
       integração externa (ERP, API), IA nem mensagem a terceiros. Antes de publicar na homologação roda
       lint, typecheck, os testes ligados aos arquivos mudados, build e os testes de tela dos caminhos
       principais. **A bateria inteira roda depois de publicar**, sem segurar a entrega. Se ela falhar,
       corrigir na hora.
     - **Completa**: migração de banco, autenticação, pagamento, ERP ou API externa, IA, WhatsApp e
       e-mail. Roda inteira antes de publicar.
     - **Auto**: olha os arquivos mudados (contra a base e na árvore de trabalho). Caminho de risco →
       completa; senão → rápida. A saída diz a trilha que rodou e o arquivo que decidiu.
     - **Frente**: para quem executa uma frente do `/paralelizar`. Roda só a área dela: os testes ligados
       aos arquivos que mudou, lint, typecheck e build. A bateria inteira roda **uma vez por rodada**, na
       junção das frentes, por quem orquestra.
     - **Produção**: sempre a completa, depois da conferência na homologação.
     - Na dúvida sobre o risco, usar a completa. Projeto sem `verificacao.rapida` também cai na completa.
     - Evidência da rápida ou da frente **não vale como prova de release**: o `--check-evidence` recusa.

     Cada projeto declara as trilhas em `verificacao` no `baseos.config.json` (README, "Verificação pelo
     risco"). Comando é vetor de argumentos, sem shell.

     **Portão da frente.** No Claude Code, o hook `Stop` do template roda `verificacao.frente` quando o
     agente tenta encerrar. Se falhar, o hook sai com código 2 e devolve o erro: o agente continua e
     corrige. Sem `verificacao.frente`, não faz nada. Desligar: `BASEOS_PORTAO_FRENTE=0` (README,
     "Portão automático da frente").

     **Testar mais rápido** (orientação: não muda dependência de nenhum projeto). Meça antes de mexer.
     - **Teste por impacto.** Rode só o que os arquivos mudados afetam. No Vitest, `vitest related
       <arquivos>` roda os testes que cobrem a lista, e `vitest run --changed [base]` usa os arquivos
       mudados no Git. `related` lê import estático e não acha import dinâmico (`import(caminho)`). É
       a base do `test:relacionados` das trilhas rápida e frente.
     - **Medir antes de mexer.** `vitest doctor` roda a suíte em configurações alternativas (`pool`,
       `isolate`) e mostra o ganho medido. Ele só existe nas versões novas: confira com `vitest doctor
       --help` na versão do projeto. Sem número medido, sem mudança.
     - **`isolate: false` só em teste puro:** sem estado global, sem banco, sem variável de ambiente
       alterada e sem mock que vaze entre arquivos. Teste com efeito colateral passa a depender da
       ordem dos arquivos. O `vitest doctor` valida o candidato rodando a suíte duas vezes, em ordem
       embaralhada, e reprova se algum teste depender do isolamento.
     - Trocar `pool` ou `isolate` é decisão do projeto: registre o tempo antes e depois em
       `_memoria/decisoes.md`.
   - **Sites / LPs (`sites/`):** Verificar se o HTML/CSS renderiza corretamente, não possui erros de sintaxe ou links quebrados, e atende ao padrão estético do `identidade/design-guide.md`.
   - **Conteúdos / Posts (`conteudo/`):** Confirmar tom de voz com `_memoria/preferencias.md` e ausência de placeholders.
   - **Relatórios & Diagnósticos (`relatorios/`, `saidas/`):** Confirmar formatação visual limpa, tabelas markdown corretas e presença de conclusões acionáveis.
   - **Campanhas (`ads/`):** Validar parâmetros CSV para Google Ads / Meta Ads.

3. **Sintetizar Resultado:**
   - Apresentar um resumo dos testes realizados.
   - Se algum item falhar, a IA deve corrigir antes de considerar a tarefa finalizada.
