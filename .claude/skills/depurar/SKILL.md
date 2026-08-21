---
name: depurar
description: >
  Investiga a causa raiz antes de propor qualquer correção — para bug, teste quebrado,
  build falhando, campanha com número estranho ou relatório que não fecha. Dispare com
  "/depurar", "isso está quebrado", "não sei por que parou de funcionar", "o número não
  bate", "já tentei de tudo".
---

# Skill: `/depurar` — Causa Raiz Antes de Correção

> Padrão absorvido de `obra/superpowers` (MIT), adaptado ao BaseOS.

## A lei

```
NENHUMA CORREÇÃO ANTES DE INVESTIGAR A CAUSA RAIZ
```

Correção de sintoma não é correção — é o mesmo problema voltando depois, mais difícil de
achar porque agora tem uma camada de remendo em cima.

Sem a Fase 1 completa, não se propõe conserto. Nem "só pra testar".

---

## Quando usar

Qualquer coisa que não está fazendo o que deveria: teste quebrado, erro em produção, build
falhando, comportamento estranho, lentidão.

**E também fora de código** — a disciplina é a mesma: campanha que despencou sem motivo
aparente, relatório cujo número não fecha com o painel, post que não publicou, site que
caiu. O que muda é a instrumentação, não o método.

**Especialmente quando:** há pressa (urgência é o que faz chutar parecer razoável), a
correção parece óbvia, já se tentou mais de uma coisa, ou a correção anterior não resolveu.

**Não pular quando:** o problema parece simples — problema simples também tem causa, e o
processo é rápido justamente nesses.

---

## Fase 1 — Investigar a causa

Antes de mexer em qualquer coisa:

1. **Ler a mensagem de erro inteira.** Não passar por cima. Ela costuma conter a resposta:
   arquivo, linha, código do erro. Ler o rastro de pilha até o fim, não só a primeira linha.

2. **Reproduzir de propósito.** Acontece sempre? Quais são os passos exatos? Não conseguindo
   reproduzir, **juntar mais dado — não chutar**.

3. **Ver o que mudou.** `git log`, `git diff`, dependência nova, configuração alterada,
   ambiente diferente. Quase sempre a resposta está aqui.

4. **Instrumentar as fronteiras, quando há mais de uma peça.** Sistema com camadas — API →
   serviço → banco, ou formulário → automação → CRM — não se depura por dedução. Antes de
   propor conserto, colocar registro em **cada fronteira**: o que entra na peça, o que sai,
   qual configuração chegou lá. Rodar **uma vez** só para descobrir **onde** quebra. Depois
   investigar a peça culpada.

   Isso troca "eu acho que é o banco" por "os dados chegam certos no serviço e saem errados
   dele".

5. **Seguir o dado para trás.** Onde o valor errado nasceu? Quem chamou com esse valor?
   Subir até a origem. Consertar na origem, não onde o erro apareceu.

---

## Fase 2 — Comparar com o que funciona

1. **Achar exemplo que funciona** — algo parecido, no mesmo lugar, que está certo
2. **Ler a referência por inteiro**, não passar o olho. Entendimento parcial garante bug
3. **Listar as diferenças** — todas, inclusive as que "não podem ser isso"
4. **Mapear as dependências** — o que essa peça precisa que exista, e o que ela presume

---

## Fase 3 — Hipótese, uma por vez

1. **Escrever a hipótese**, específica: *"acho que é X, porque Y"*. Vaga não serve
2. **Testar com a menor mudança possível.** Uma variável de cada vez. Nunca consertar duas
   coisas na mesma tentativa — dando certo, não se sabe qual das duas resolveu
3. **Conferir antes de continuar.** Não resolveu? **Nova hipótese** — não empilhar mais
   correção em cima da anterior
4. **Não saber é resposta válida.** Dizer "não entendi X" e ir buscar, em vez de fingir

---

## Fase 4 — Corrigir a causa

1. **Criar o caso que falha primeiro.** Teste automatizado havendo suíte; script solto se
   não houver. Isso é o que prova que a correção funcionou e impede o bug de voltar sem
   ninguém notar. Havendo suíte, usar o `/tdd`
2. **Uma correção só.** Nada de "já que estou aqui" — melhoria adjacente não pedida é a que
   quebra o que funcionava, e a Regra de Ouro #5 já diz isso
3. **Verificar rodando**, não lendo. Regra de Ouro #1
4. **Não resolveu? Contar as tentativas.** Menos de 3: voltar à Fase 1 com a informação
   nova. **Três ou mais: parar** — ver abaixo

---

## A regra das três tentativas

Três correções que falharam **não são três hipóteses erradas. São arquitetura errada.**

Sinais de que é isso:

- Cada correção revela um problema novo em outro lugar
- Consertar direito exigiria "refatorar tudo"
- Cada correção cria sintoma em outro canto

Nesse ponto, **parar de consertar e questionar o fundamento**: esse desenho se sustenta? A
gente está mantendo por inércia? Vale refatorar em vez de seguir remendando?

Isso se conversa com o dono da decisão antes da quarta tentativa, e o que sair vira `/adr`
— porque é decisão de arquitetura, não conserto.

---

## Bandeiras vermelhas — parar e voltar à Fase 1

Pensou alguma destas, o processo já foi abandonado:

- "Um conserto rápido agora, investigo depois"
- "Deixa eu mudar X e ver se resolve"
- "Vou mexer em três coisas e rodar"
- "Pulo o teste, confiro na mão"
- "Provavelmente é X"
- "Não entendi direito, mas talvez isso funcione"
- "Mais uma tentativa" — já tendo tentado duas

E do outro lado da conversa, quando o usuário diz **"para de chutar"**, **"isso está
acontecendo mesmo?"** ou **"a gente travou?"** — não é impaciência, é diagnóstico: a
investigação foi pulada. Voltar à Fase 1.

---

## As desculpas, e o que elas escondem

| Desculpa | Realidade |
|---|---|
| "É simples, não precisa de processo" | Problema simples tem causa também, e o processo é rápido nesses |
| "É urgente, não dá tempo" | Investigar é **mais rápido** que chutar e errar três vezes |
| "Testo isso primeiro e investigo depois" | A primeira tentativa define o padrão do resto |
| "Escrevo o teste depois de confirmar" | Correção sem teste não se sustenta e volta |
| "Conserto tudo de uma vez, economiza tempo" | Não dá pra saber o que resolveu, e cria bug novo |
| "Já vi o problema, deixa eu consertar" | Ver o sintoma não é entender a causa |

---

## Quando realmente não há causa raiz

Investigação completa pode revelar que o problema é ambiental, de temporização ou de
terceiro. Nesse caso: registrar o que foi investigado, tratar o caso (nova tentativa,
tempo-limite, mensagem de erro decente) e deixar registro para a próxima vez.

Mas isso é raro. Quase todo "não tem causa" é investigação que parou cedo.
