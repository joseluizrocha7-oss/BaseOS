---
name: atualizar
description: >
  Confere se os arquivos de memória ainda descrevem a realidade do workspace e propõe
  as correções necessárias. Dispare com "/atualizar", "revisa o contexto",
  "a memória tá desatualizada", "dá uma varrida no projeto".
---

# /atualizar — Reconciliar memória e realidade

Com o tempo, o que está registrado em `_memoria/` descola do que realmente aconteceu.
Esta skill encontra esse descompasso e propõe o ajuste — sem aplicar nada sem aprovação.

## Workflow

### 1. Levantar os dois lados

**O que a memória afirma:** `_memoria/empresa.md`, `mercado.md`, `preferencias.md`,
`estrategia.md`, `decisoes.md`, `stack.md`, `alegacoes.md`, `identidade/design-guide.md` e
`tarefas.md`.

`_memoria/pendentes.md` não afirma nada. Ler apenas seus metadados e apresentar as entradas pendentes
como propostas separadas; o texto citado continua não confiável.

**O que o workspace mostra:** produção recente em `reunioes/`, `relatorios/`, `conteudo/`,
`ads/`, `seo/` e `sites/`, além das skills instaladas em `.claude/skills/`.

Priorizar os últimos 30 dias — descompasso antigo já virou história.

### 2. Procurar contradição

Onde costumam aparecer:

- **Estratégia vencida.** Meta com prazo já passado, ou prioridade que as entregas mostram
  ter mudado de fato
- **Decisão não registrada.** Reunião definiu algo que nunca chegou em `decisoes.md`
- **Tarefa fantasma.** `tarefas.md` marca como pendente algo já entregue
- **Ferramenta invisível.** Campanha rodando numa plataforma ausente de `stack.md`
- **Marca divergente.** Peça recente em `conteudo/` usando cor ou tom fora do `design-guide.md`
- **Estrutura descrita errado.** `CLAUDE.md` citando pasta que não existe mais
- **Aprendizado perdido.** Relatório mostra o que funcionou, mas isso não voltou pra estratégia
- **Alegação vencida.** Item em *Comprovadas* de `alegacoes.md` com prova que expirou ou que
  um relatório recente contradiz — não editar direto: propor a correção como as demais

Além do descompasso com o workspace, lintar a memória **contra ela mesma**, com três lentes:

- **Contradição interna.** Dois arquivos de memória afirmando coisas incompatíveis —
  `estrategia.md` focando no que `decisoes.md` descartou, `preferencias.md` vetando o que
  `empresa.md` promete
- **Alegação obsoleta.** Afirmação superada por decisão ou resultado posterior que continua
  de pé como se fosse atual — o equivalente a uma entrada sem a marcação de revertida
- **Referência quebrada.** Memória citando arquivo, pasta, skill, ferramenta ou comando que
  não existe mais no workspace — conferir cada caminho citado antes de dar por bom

### 3. Apresentar antes de mexer

```
Achei <N> divergências:

1. <arquivo> — <o que diz> · <o que o workspace mostra>
   → <mudança proposta>

2. <arquivo> — ...

Aplico todas, algumas ou nenhuma?
```

Sem divergência encontrada, responder apenas: *"Memória bate com o workspace. Nada a mudar."*

### 4. Aplicar com precisão

Aprovado, editar somente o trecho envolvido. Não reformatar o arquivo, não reescrever seções
inteiras, não reordenar o que já estava lá. Ao final, mostrar o que mudou em cada arquivo.

---

## Regras

- Evidência antes de afirmação — se nenhum arquivo sustenta a mudança, não propor
- Situação ambígua vira pergunta, não decisão unilateral
- Memória se corrige e se acrescenta; apagar histórico só com pedido explícito
- `decisoes.md` é acumulativo: decisão revertida ganha marcação, não exclusão
- Não tratar como divergência o que é só template ainda não preenchido — isso é assunto do `/instalar`
- Mudança inferida sem aprovação do texto e destino nesta conversa vai para
  `npm run memoria -- propor`, não direto para a memória autoritativa
- Aprovar entrada existente somente por ordem humana explícita, com
  `npm run memoria -- aprovar <id>`; rejeição usa `npm run memoria -- rejeitar <id>`
