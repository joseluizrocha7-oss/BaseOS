---
name: responder-avaliacoes
description: >
  Redige retorno individual para cada avaliação do Google Meu Negócio — texto curto, com o
  nome de quem avaliou e menção concreta ao que a pessoa escreveu. Dispare com
  "/responder-avaliacoes", "caiu review nova", "me ajuda a responder isso aqui do Google",
  ou colando o texto ou print da avaliação.
---

# /responder-avaliacoes — Respostas no Google Meu Negócio

Quem lê uma resposta de avaliação percebe na hora se foi humano ou modelo pronto.
O trabalho aqui é soar como a segunda coisa nunca.

## Lê antes

`_memoria/preferencias.md` (voz da marca), `_memoria/empresa.md` (o que o negócio entrega,
pra conseguir ser concreto) e `_memoria/alegacoes.md` (o que pode ser afirmado na resposta:
só o que está em *Comprovadas*; algo de *A comprovar* ou fora do arquivo, pedir a prova ao
usuário em vez de parafrasear).

---

## Anatomia de uma boa resposta

Uma ou duas frases. Nunca mais que isso. Dentro delas:

**Nome de quem avaliou.** Só o primeiro, grafado como a pessoa escreveu.

**Agradecimento que varia.** Repetir "obrigado pela avaliação" em dez respostas seguidas
denuncia automação. Alternar entre agradecer, celebrar e comentar.

**Algo específico.** Puxar o detalhe que a pessoa citou, ou um detalhe real do serviço.
É esse elemento que separa resposta de carimbo. "Seu feedback é muito importante para nós"
é exatamente o que não fazer.

**Emoji, às vezes.** Cabe em avaliação calorosa, no máximo um, sempre no fim.
Não cabe em avaliação crítica nem em negócio de tom formal.

## Como muda conforme a nota

| Avaliação | Como responder |
|---|---|
| 5★ com detalhe | Agradecer e ecoar exatamente o que foi elogiado |
| 5★ genérica | Agradecer e acrescentar algo verdadeiro sobre o serviço |
| 5★ sem texto | Duas linhas de agradecimento — não inventar contexto que não existe |
| 4★ com ressalva | Agradecer, reconhecer a ressalva, dizer o que será feito. Sem emoji |
| 3★ ou menos | **Não responder sozinho.** Levar ao usuário antes de publicar qualquer coisa |

---

## Workflow

**1.** Extrair de cada avaliação: nome, nota e texto. Sendo print, transcrever primeiro.

**2.** Escrever uma resposta por avaliação, sempre diferentes entre si.

**3.** Entregar em bloco copiável:

```
<Nome> · <nota> · "<trecho do que a pessoa escreveu>"
   <resposta>
```

**4.** Se o usuário quiser histórico, gravar em `saidas/avaliacoes/<AAAA-MM-DD>.md`.

---

## Regras

- Duas respostas iguais em avaliações diferentes: nunca
- Não prometer prazo, desconto ou solução que dependa de terceiro
- Sobrenome fora — só o primeiro nome
- Em avaliação negativa: acolher sem se justificar, e mover a conversa pro privado apenas
  se o usuário autorizar
- Avaliação com acusação grave (fraude, problema sanitário, jurídico) não se responde no
  automático — sinalizar e parar
