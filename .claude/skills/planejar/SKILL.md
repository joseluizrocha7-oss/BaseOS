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
   - Tratando-se de aplicação: ler `_memoria/stack.md` e `adrs/` antes de propor qualquer
     coisa. Plano que contraria decisão de arquitetura já registrada nasce morto.
   - **Fechar as decisões em aberto** (padrão de `mattpocock/skills`, MIT). Separar fato de
     decisão: fato — o que o código faz, o que está instalado, o que a memória registra —
     se busca no arquivo, no comando ou num subagente, nunca se pergunta ao usuário.
     Decisão — escopo, prioridade, custo contra prazo, gosto — é dele.

     As decisões vão em **rodadas**. Cada rodada traz a **fronteira**: todas as decisões
     cujas premissas já estão resolvidas; a que depende de outra ainda aberta espera a
     rodada seguinte. Cada pergunta é numerada, tem título curto e a **resposta
     recomendada**, redigida de modo que "sim" aceite a recomendação. Depois de cada
     rodada, refazer a fronteira: resposta fecha um ramo e destrava outros.

     Pronto quando não sobra decisão aberta nem premissa assumida em silêncio. Pedido sem
     decisão em aberto vai direto para o passo 2.

2. **Gerar Especificação / Plano de Implementação:**

   Onde gravar depende do que está sendo planejado:

   | O que é | Vai em |
   |---|---|
   | Aplicação, feature, refatoração, integração | `specs/<nome>-<data>.md` |
   | Campanha, conteúdo, site, análise | `saidas/plano-<nome>-<data>.md` |

   Conteúdo do documento:
   - **Objetivo Claro:** O que será construído e por quê.
   - **Componentes & Arquivos Afetados:** Lista de arquivos a modificar/criar.
   - **Decisões de Design/Arquitetura:** Padrões estéticos e de código. Sendo escolha
     cara de reverter — banco, framework, autenticação, formato de dado — ela não fica
     enterrada aqui: sai daqui e vira `/adr`, que é o registro que sobrevive ao plano.
   - **Critérios de Aceite:** o que precisa ser verdade para a entrega estar pronta,
     escrito de forma que dê para conferir sem opinião. "Rápido" não é critério;
     "carrega em menos de 2s no 4G" é.
   - **Tarefas, com `Arquivos:` e `Depende de:`** — cada tarefa numerada (T01, T02…)
     declara todo caminho que vai criar ou modificar e de quais tarefas ela consome
     resultado. Havendo incerteza em qualquer um dos dois campos, escrever
     `Depende de: tudo que já foi listado`, que é a opção segura.

     Isso não é burocracia: é o que permite o `/paralelizar` formar ondas depois sem dois
     agentes se sobrescreverem. Plano sem esses campos só executa em série.
   - **Plano de Verificação:** Como cada critério será testado, e com qual comando.

3. **Submeter para Revisão:**
   Apresentar o plano ao usuário ou revisar internamente antes de iniciar a modificação dos arquivos.

4. **Executar o plano:**
   Plano escrito em outra sessão se lê com olho crítico **antes** de começar, não durante.
   Havendo dúvida ou discordância, levantar agora — plano é barato de mudar antes da
   primeira linha de código e caro depois.

   Durante a execução, **parar e perguntar** diante de: dependência que falta, instrução que
   não se entende, verificação que falha repetidas vezes, buraco no plano que impede começar.
   Não forçar passagem por bloqueio e não adivinhar — adivinhação vira retrabalho com
   convicção. Tarefas independentes: o `/paralelizar` monta as ondas.

5. **Fechar o ciclo:**
   Terminada a implementação, voltar ao plano e conferir critério por critério. Critério
   que não foi verificado empiricamente não conta como cumprido — é a Regra de Ouro #1.
