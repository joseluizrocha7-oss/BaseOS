---
name: adr
description: >
  Registra uma decisão de arquitetura como documento permanente — o que foi decidido,
  o que foi descartado e o que isso custa. Dispare com "/adr", "registra essa decisão",
  "por que a gente escolheu X", "documenta a arquitetura", ou depois de qualquer escolha
  técnica que vá ser cara de reverter.
---

# Skill: `/adr` — Registro de Decisão de Arquitetura

Decisão técnica sem registro vira discussão de novo daqui a três meses, com as mesmas
pessoas e sem os mesmos argumentos. Esta skill grava a decisão junto com o que foi
descartado e o preço que ela cobra.

---

## Quando é `/adr` e quando é outra coisa

Três artefatos parecidos que resolvem problemas diferentes. Escolher errado espalha a
informação e ninguém encontra depois:

| Situação | Vai em |
|---|---|
| Escolha técnica cara de reverter — banco, framework, autenticação, formato de dado | **`/adr`** → `adrs/` |
| Plano do que vai ser construído agora, com arquivos e ordem | `/planejar` → `specs/` ou `saidas/` |
| Decisão de negócio, verba, posicionamento, o que o cliente aprovou ou vetou | `_memoria/decisoes.md` |

A diferença que decide: **plano é consumido e morre; ADR fica.** Terminada a
implementação, o plano não serve mais para nada. A ADR continua respondendo "por que
está assim" para todo mundo que chegar depois — inclusive para a IA na próxima sessão.

---

## Workflow

### Passo 1 — Reunir o que a decisão precisa

Ler antes de escrever, para a ADR não contradizer o que já foi decidido:

- `_memoria/stack.md` — o que já está em uso
- `adrs/` — decisões anteriores; havendo uma que esta substitui, anotar o número
- `specs/` — a spec que motivou a decisão, se existir

Faltando informação para decidir, **perguntar antes de gravar**. ADR com premissa
inventada é pior que ADR nenhuma: ela ganha autoridade de documento.

### Passo 2 — Numerar

Sequencial, com quatro dígitos e nunca reaproveitado: `adrs/0001-titulo-curto.md`.
Número não é reciclado nem quando a ADR é substituída — o histórico depende de o
número velho continuar apontando para o texto velho.

### Passo 3 — Escrever

```markdown
# ADR 0007 — <decisão em uma linha, no infinitivo>

- **Data:** <YYYY-MM-DD>
- **Status:** proposta | aceita | substituída pela ADR 00XX
- **Decidido por:** <quem bateu o martelo>

## Contexto

O que forçou a decisão. Restrição real: prazo, orçamento, o que o time sabe operar,
o que o cliente já paga. Sem contexto, a ADR vira preferência pessoal documentada.

## Decisão

O que foi escolhido, em uma frase afirmativa.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| <opção> | <motivo concreto, não "não gostei"> |

Alternativa sem motivo concreto é a parte que envelhece pior — daqui a um ano alguém
vai propor exatamente ela de novo.

## Consequências

O que essa decisão cobra. **Incluir o lado ruim** — ADR que só lista vantagem não
está registrando decisão, está justificando.

- <o que fica mais fácil>
- <o que fica mais difícil, ou mais caro, ou mais lento>
- <o que fica travado: o que essa escolha impede de fazer depois>

## Como sair daqui

O caminho de volta, se um dia precisar. Não havendo caminho barato, dizer isso — é
justamente a informação mais cara de descobrir tarde.
```

### Passo 4 — Substituir, nunca apagar

Decisão revista **não apaga a ADR antiga**. A antiga recebe
`Status: substituída pela ADR 00XX` e fica onde está. A nova ganha uma seção
`## Substitui a ADR 00XX` explicando o que mudou no mundo — não o que mudou de opinião.

### Passo 5 — Fechar

```
adrs/0007-<titulo>.md criado
Status: <status>
Substitui: <ADR anterior ou "nenhuma">
```

Havendo mudança no que está em uso, atualizar `_memoria/stack.md` na mesma passada.

---

## Regras

- Uma decisão por arquivo. ADR que decide três coisas não consegue ser substituída em
  pedaço, e é assim que ela apodrece
- Título no infinitivo e específico: "Usar Postgres em vez de Mongo para o catálogo",
  não "Decisão de banco"
- Sem consequência negativa listada, a ADR volta para o Passo 3
- Status `proposta` é válido e útil: registra o que está em discussão sem fingir que
  já foi resolvido
