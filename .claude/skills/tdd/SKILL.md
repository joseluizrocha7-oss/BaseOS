---
name: tdd
description: >
  Escreve o teste antes do código, vê o teste falhar, e só então implementa. Dispare com
  "/tdd", "vamos de teste primeiro", ou antes de implementar qualquer função nova ou
  correção de bug num workspace que tenha suíte de testes.
---

# Skill: `/tdd` — Teste Antes do Código

> Padrão absorvido de `obra/superpowers` (MIT), adaptado ao BaseOS.

## A lei

```
NENHUM CÓDIGO DE PRODUÇÃO SEM UM TESTE FALHANDO ANTES
```

E o motivo, que é o único argumento que importa: **teste que você não viu falhar não prova
nada.** Ele pode estar testando outra coisa, testando o próprio dublê em vez do código, ou
passando por acidente. Vendo falhar primeiro, e falhar **pelo motivo certo**, aí sim ele é
uma rede.

Código escrito antes do teste: apagar e começar de novo. Não guardar "de referência", não
"adaptar enquanto escreve o teste" — adaptar é escrever teste depois, com outro nome.

---

## Quando usar

Funcionalidade nova, correção de bug, refatoração, mudança de comportamento.

**Exceções, e só com o dono do produto sabendo:** protótipo descartável, código gerado,
arquivo de configuração.

Pensou "dessa vez pulo": isso é a racionalização, não a exceção.

**No BaseOS:** vale para `scripts/` e para a aplicação apontada em `repositorio`. Peça de
marketing não tem teste automatizado — o equivalente lá é o critério de aceite do
`/planejar`, conferido antes de entregar.

---

## O ciclo

### VERMELHO — escrever o teste que falha

Um comportamento por teste. Nome que descreve o comportamento, não "teste1". Código real,
sem dublê a menos que seja inevitável.

Nome com "e" no meio — *"valida email e domínio e espaço em branco"* — são três testes.

### Confirmar o VERMELHO — obrigatório

Rodar. Confirmar três coisas:

- O teste **falha**, não dá erro de execução
- A mensagem de falha é a esperada
- Falha porque **a funcionalidade não existe**, não por erro de digitação

**Passou de primeira?** Está testando algo que já existia. O teste está errado.
**Deu erro em vez de falhar?** Consertar o erro e rodar de novo até falhar direito.

### VERDE — o mínimo para passar

O código mais simples que faz o teste passar. Sem parâmetro opcional que ninguém pediu, sem
generalizar para o caso futuro, sem refatorar de passagem.

### Confirmar o VERDE — obrigatório

Rodar. O teste passa, **os outros continuam passando**, e a saída está limpa — sem aviso,
sem erro solto.

Teste falhou? Consertar **o código**, não o teste.

### REFATORAR — só depois do verde

Tirar duplicação, melhorar nome, extrair auxiliar. Sem acrescentar comportamento. Verde
continua verde.

---

## As desculpas, e o que elas escondem

| Desculpa | Realidade |
|---|---|
| "Simples demais pra testar" | Código simples quebra igual. O teste leva 30 segundos |
| "Testo depois" | Teste escrito depois passa de primeira — e passar de primeira não prova nada. Você nunca viu ele pegar o bug |
| "Teste depois dá no mesmo" | Teste depois responde "o que isso faz"; teste antes responde "o que isso deveria fazer". O primeiro é enviesado pelo código que você já escreveu |
| "Já testei na mão" | Teste manual não tem registro do que foi coberto, não roda de novo sozinho, e esquece caso sob pressão |
| "Apagar X horas é desperdício" | O tempo já foi gasto de qualquer jeito. A escolha real é entre refazer com confiança e manter código em que você não confia |
| "Guardo como referência" | Você vai adaptar. Adaptar é testar depois |
| "Preciso explorar antes" | Explore. Depois jogue a exploração fora e comece com teste |
| "Difícil de testar" | Ouça o teste: difícil de testar é difícil de usar. O problema é o desenho |
| "TDD me atrasa" | O atalho é depurar em produção, que é mais lento |

---

## Bandeiras vermelhas — apagar e recomeçar

Código antes do teste · teste depois da implementação · teste que passa de primeira · não
saber explicar por que o teste falhou · "só dessa vez" · "é sobre o espírito, não o ritual"
· "já gastei muito tempo pra apagar".

---

## Antes de dizer que terminou

- [ ] Toda função nova tem teste
- [ ] Vi cada teste falhar antes de implementar
- [ ] Cada um falhou **pelo motivo certo**
- [ ] Escrevi o mínimo para passar
- [ ] Todos passam, e a saída está limpa
- [ ] Casos de borda e de erro cobertos

Não dá pra marcar tudo? O TDD foi pulado.

---

## Bug encontrado

Escrever o teste que **reproduz o bug** primeiro. Ele falha, prova o bug. Corrigir. Ele
passa, prova a correção — e impede o bug de voltar em silêncio daqui a seis meses.

É o que a Fase 4 do `/depurar` manda fazer, e o motivo é o mesmo.
