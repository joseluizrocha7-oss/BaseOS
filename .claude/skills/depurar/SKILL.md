---
name: depurar
description: >
  Investiga a causa raiz antes de propor qualquer correção — para bug, teste quebrado,
  build falhando, campanha com número estranho ou relatório que não fecha. Dispare com
  "/depurar", "isso está quebrado", "não sei por que parou de funcionar", "o número não
  bate", "já tentei de tudo".
---

# Skill: `/depurar` — Causa Raiz Antes de Correção

> Padrão absorvido de `obra/superpowers` (MIT), adaptado ao BaseOS. O comando que falha, a
> redução ao mínimo e a lista de hipóteses vêm de `mattpocock/skills` (MIT).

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

2. **Montar o comando que falha.** Um comando só — teste, script, `curl`, consulta — que
   reproduz **o sintoma exato que o usuário descreveu**, não um erro vizinho. Bug errado
   reproduzido dá conserto errado. Tentar nesta ordem: teste na fronteira que alcança o
   bug → script ou `curl` contra o servidor de desenvolvimento → linha de comando com entrada
   fixa comparando a saída com uma saída boa conhecida → navegador automatizado → requisição
   ou evento capturado e reenviado. Fora de código, é a consulta ou a conta que mostra o
   número divergente ao lado do painel.

   Com um comando na mão, **apertar**: mais rápido (cortar preparação que não importa),
   sinal mais afiado (afirmar o sintoma, não "não travou"), mais determinístico (fixar data,
   semente, rede). Bug intermitente pede **taxa de reprodução**, não reprodução limpa:
   repetir 100 vezes, em paralelo, sob carga, até falhar com frequência suficiente para
   depurar. Não conseguindo reproduzir, **juntar mais dado — não chutar**.

3. **Reduzir ao mínimo.** Com o comando falhando, cortar entrada, etapa, configuração e
   dado **um de cada vez**, rodando de novo a cada corte. Pronto quando tirar qualquer
   elemento que sobrou faz o comando passar. Caso mínimo encolhe a lista de suspeitos da
   Fase 3 e vira o teste de regressão da Fase 4.

4. **Ver o que mudou.** `git log`, `git diff`, dependência nova, configuração alterada,
   ambiente diferente. Quase sempre a resposta está aqui.

5. **Instrumentar as fronteiras, quando há mais de uma peça.** Sistema com camadas — API →
   serviço → banco, ou formulário → automação → CRM — não se depura por dedução. Antes de
   propor conserto, colocar registro em **cada fronteira**: o que entra na peça, o que sai,
   qual configuração chegou lá. Rodar **uma vez** só para descobrir **onde** quebra. Depois
   investigar a peça culpada.

   Isso troca "eu acho que é o banco" por "os dados chegam certos no serviço e saem errados
   dele".

   Todo registro temporário leva uma etiqueta única, como `[DEBUG-a4f2]`: na limpeza, um
   grep acha todos. Registro sem etiqueta sobrevive à limpeza e vai para produção.

6. **Seguir o dado para trás.** Onde o valor errado nasceu? Quem chamou com esse valor?
   Subir até a origem. Consertar na origem, não onde o erro apareceu.

**A Fase 1 termina quando existe o comando**, já rodado pelo menos uma vez, com a chamada e
a saída mostradas (segredo trocado por `<REDACTED>`), e ele:

- fica vermelho com o sintoma exato do usuário e vai ficar verde quando estiver consertado
- dá o mesmo veredito a cada execução (no intermitente, uma taxa alta e estável)
- roda em segundos, não em minutos
- roda sem ninguém clicar

Sem esse comando, não há Fase 3 — ler código para montar teoria antes dele é exatamente o
chute que esta skill existe para impedir. Não dando para montar: parar, dizer o que foi
tentado e pedir ao usuário acesso ao ambiente onde acontece, um registro capturado (log,
export, print com horário) ou permissão para instrumentação temporária.

---

## Fase 2 — Comparar com o que funciona

1. **Achar exemplo que funciona** — algo parecido, no mesmo lugar, que está certo
2. **Ler a referência por inteiro**, não passar o olho. Entendimento parcial garante bug
3. **Listar as diferenças** — todas, inclusive as que "não podem ser isso"
4. **Mapear as dependências** — o que essa peça precisa que exista, e o que ela presume

---

## Fase 3 — Várias hipóteses, testadas uma por vez

1. **Listar de 3 a 5 hipóteses, em ordem de probabilidade, antes de testar qualquer uma.**
   Uma só ancora na primeira ideia plausível. Cada uma vem com a previsão que a derruba:
   *"se a causa é X, mudar Y faz o sintoma sumir"*. Hipótese sem previsão é palpite —
   afiar ou descartar
2. **Mostrar a lista ao usuário antes de testar.** Quem conhece o negócio reordena na hora
   ("o #3 mudou ontem") ou risca o que já foi descartado. Sem resposta, seguir a própria
   ordem — a lista é checkpoint, não trava
3. **Testar com a menor mudança possível**, do topo da lista. Uma variável de cada vez.
   Nunca consertar duas coisas na mesma tentativa — dando certo, não se sabe qual das duas
   resolveu
4. **Conferir antes de continuar.** Não resolveu? **Próxima hipótese da lista** — não
   empilhar mais correção em cima da anterior
5. **Não saber é resposta válida.** Dizer "não entendi X" e ir buscar, em vez de fingir

---

## Fase 4 — Corrigir a causa

1. **Criar o caso que falha primeiro**, a partir do caso mínimo da Fase 1. Teste
   automatizado havendo suíte; script solto se não houver. Isso é o que prova que a correção
   funcionou e impede o bug de voltar sem ninguém notar. Havendo suíte, usar o `/tdd`.
   O teste precisa reproduzir o padrão real do bug: se o único lugar testável é raso demais
   para isso, teste ali dá falsa segurança — registrar a falta como achado, em vez de
   escrever o teste raso
2. **Uma correção só.** Nada de "já que estou aqui" — melhoria adjacente não pedida é a que
   quebra o que funcionava, e a Regra de Ouro #5 já diz isso
3. **Verificar rodando**, não lendo: o comando da Fase 1 passa contra o caso original, não
   só contra o reduzido. Regra de Ouro #1
4. **Não resolveu? Contar as tentativas.** Menos de 3: voltar à Fase 1 com a informação
   nova. **Três ou mais: parar** — ver abaixo

**Resolveu? Limpar antes de declarar pronto:**

- [ ] o comando da Fase 1 não reproduz mais o sintoma
- [ ] o teste de regressão passa (ou a falta de lugar para ele está registrada)
- [ ] grep pela etiqueta `[DEBUG-` não acha nada
- [ ] script e protótipo descartáveis apagados
- [ ] a hipótese que se confirmou está na mensagem do commit — o próximo a depurar aprende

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

**Antes disso, um limite mais curto:** defeito alto que o `revisor` apontou em 2 revisões no
mesmo ponto já pede desenho novo. Não remende pela terceira vez. Chame o agente
`investigador` (só leitura) com o resultado esperado, o sintoma e as evidências. Escreva o
desenho novo e o motivo antes de codar.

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
