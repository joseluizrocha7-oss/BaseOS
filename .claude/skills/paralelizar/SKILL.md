---
name: paralelizar
description: >
  Quebra uma lista de tarefas em ondas de execução paralela seguras e dispara os agentes
  em lote, sem um sobrescrever o trabalho do outro. Dispare com "/paralelizar", "roda isso
  em paralelo", "divide em ondas", "dispara os agentes juntos", ou diante de um lote de
  entregas independentes — 5 carrosséis, 10 auditorias de concorrente, 8 grupos de anúncio.
---

# Skill: `/paralelizar` — Ondas de Execução

Rodar um agente por vez é seguro e lento. Rodar todos de uma vez é rápido e quebra de
dois jeitos específicos:

- **Dois agentes editam o mesmo arquivo** e a gravação de um apaga a do outro, em silêncio.
- **Dois agentes correm pra commitar**, misturando mudanças sem relação no mesmo commit ou
  commitando contra um HEAD velho.

Esta skill remove as duas causas **por estrutura, não por disciplina** — e é por isso que
o paralelismo aqui é tão seguro quanto a execução em série, só que mais rápido.

> Padrão absorvido de `soumatheusgomes/vibe-coding-toolkit` (MIT), adaptado ao BaseOS:
> aqui a onda também vale para volume de produção, não só para código.

---

## Quando não usar

Cadeia linear — tarefa 2 depende da 1, tarefa 3 depende da 2 — vira uma onda de uma
tarefa cada, que é exatamente a execução em série. Não há perda, mas também não há ganho:
nesse caso, executar direto e pular esta skill.

O ganho aparece quando existem tarefas **genuinamente independentes**.

---

## Etapa 1 — Listar cada tarefa

Para cada unidade de trabalho:

- **ID** — curto e estável: T01, T02…
- **Descrição** — uma linha
- **Arquivos:** — todo caminho que a tarefa vai criar ou modificar. Na dúvida, listar
  **mais** e não menos
- **Depende de:** — os IDs cuja saída esta tarefa consome, ou `nenhuma`
- **Responsável:** — o agente de `.claude/agents/` que executa:

  | Agente | Para |
  |---|---|
  | `implementador` | tarefa de código com escopo fechado e arquivos declarados |
  | `produtor` | entrega de formato definido: carrossel, CSV, relatório, artigo |
  | `pesquisador` | levantamento na web que interessa pela síntese |
  | `revisor` | revisão por lente, **depois** dos commits da onda |

  Não havendo agente adequado, a thread principal executa

**A trava de segurança:** havendo qualquer incerteza sobre o que a tarefa toca ou de que
ela depende, o campo vira `Depende de: tudo que já foi listado`. Isso degrada a tarefa
para execução em série — que é o pior caso aceitável. Nunca chutar um escopo mais estreito
do que se sabe: paralelismo falso não avisa quando dá errado, só entrega resultado errado.

---

## Etapa 2 — Formar as ondas

Duas tarefas entram na **mesma onda** somente se **as duas** condições valerem:

1. Nenhuma está na cadeia de dependência da outra, nem indiretamente.
2. Os conjuntos de `Arquivos:` **não se cruzam em nada**.

Falhando qualquer uma, a tarefa vai para uma onda posterior.

Tarefa sem par válido vira **onda de uma só** — isso está certo, não é falha do
agrupamento.

**No máximo 3 frentes em paralelo** na mesma máquina. Mais que isso divide processador e memória e
gera conflito na junção. Onda com mais de 3 tarefas vira lotes de até 3, um lote depois do outro; a
onda só fecha quando o último lote termina.

Apresentar como tabela: número da onda, IDs, responsável de cada uma.

---

## Etapa 3 — Executar, onda por onda

Para cada onda, em ordem:

1. **Disparar os executores da onda (no máximo 3 por vez) numa única mensagem.** É só isso que
   torna a execução paralela em vez de uma fila de turnos — disparar um por mensagem é execução em
   série com passos a mais. Frente que roda teste com banco recebe, no briefing, o **banco de teste
   próprio** (nome ou porta distintos). Nunca um banco de teste dividido entre frentes: a migração de
   uma quebra os testes da outra.
2. **Executor não commita.** Ele produz, confere o próprio trabalho **só na área dele** e **reporta
   quais arquivos mudou**. Para por aí. Conferir a área é rodar os testes ligados aos arquivos que
   mudou, lint, typecheck e build (`npm run engenharia:verify -- --trilha frente`). Executor **não
   roda a bateria inteira**: a frente testa só a área dela. Sessão principal no Claude Code passa
   pelo hook `Stop` do template, que roda `verificacao.frente` quando ela tenta encerrar; subagente
   não passa por ele (o evento é `SubagentStop`), então roda o comando à mão.
3. **Revisão independente antes do commit de cada frente.** Quem orquestra dispara, num único lote,
   um `revisor` por frente com a lente *Aderência à spec*. O revisor **não escreveu o código** e lê a
   mudança pela árvore de trabalho (`git diff` e arquivos novos, só nos `Arquivos:` da frente), contra
   a spec que originou a tarefa. Ele confere se **cada caso de borda da spec tem teste** e **ignora
   estilo**: a lente Qualidade fica para o painel da onda. Achado CRÍTICO ou ALTO volta para o
   executor antes do commit. O `/code-review` (existe no Claude Code desde a 2.1.147) serve de segunda
   leitura: ele procura bug e violação do `CLAUDE.md`, não confere a spec, então não substitui o
   revisor.
4. **Quem orquestra commita**, uma tarefa por vez, em **ordem fixa** — não "quem terminar
   primeiro". Imediatamente antes de cada commit, capturar o HEAD atual na hora; nunca
   reaproveitar um HEAD capturado antes, nunca supor `HEAD~1`. No BaseOS o commit é o
   `/salvar`.
5. **A bateria inteira roda uma vez por onda**, na junção, por quem orquestra, depois que todos
   os commits existem. Use `npm run engenharia:verify -- --trilha auto`: a trilha sai dos arquivos
   que a onda mudou, e caminho de risco leva à completa. Se falhar, a correção volta para o
   executor dono do arquivo, ou para quem orquestra quando o defeito vem da junção.
6. **Revisores da onda rodam juntos, depois que todos os commits existem** — também num
   único lote. Revisão é leitura, então paralelizar aqui não tem risco nenhum.
7. **Uma única escrita no `tarefas.md` por onda**, feita por quem orquestra depois que a
   onda fecha. Escrita concorrente no mesmo arquivo é a corrida que esta skill existe para
   evitar — inclusive a do próprio registro.
8. Só com toda a onda revisada, commitada e verificada, começar a próxima.

---

## O painel de revisão

Havendo revisão na onda, ela é um **painel de lentes independentes**, não um revisor
genérico. Cada revisor recebe o mesmo material e **não vê o achado dos outros** — revisor
que lê o relatório do colega concorda com ele.

Lentes, descartando as que não se aplicam à mudança:

| Lente | Procura |
|---|---|
| Qualidade | legibilidade, estrutura, tratamento de erro, código morto, teste faltando |
| Segurança | segredo no código, injeção, autenticação quebrada, dependência vulnerável |
| Correção | erro de lógica, caso de borda, concorrência, entrada não validada |
| Aderência à spec | requisito que faltou ou ficou pela metade, o que entrou sem ter sido pedido, o que parece feito mas foi feito errado — citando a linha da spec |
| Entrega ao cliente | promessa que o cliente não cumpre, dado errado, tom fora do `preferencias.md` |

Formato obrigatório de cada achado:

```
arquivo:linha — severidade — a afirmação em uma frase — cenário de falha concreto
```

**Achado sem cenário de falha não é achado, é palpite** — e o próprio revisor descarta,
em vez de engordar a lista.

Fechando o painel: **remover duplicata** (mesmo problema visto por duas lentes vira uma
entrada, com a descrição mais afiada e a nota de quem concordou) → **filtrar** (cai o que
não tem cenário de falha e o que já está tratado em outro lugar — conferindo no material
de verdade, sem aceitar a palavra do revisor em nenhuma das duas direções) → **ordenar**
por severidade: CRÍTICO (segurança ou perda de dado, trava a entrega) → ALTO (erro real) →
MÉDIO (manutenção) → BAIXO (estilo).

Lista de CRÍTICO e ALTO vazia é resultado válido e útil. Dizer isso com todas as letras,
em vez de inventar achado para parecer que a revisão trabalhou.

---

## Quando os arquivos se cruzam mesmo

Duas tarefas que genuinamente não conseguem evitar o mesmo arquivo têm duas saídas, nessa
ordem:

1. **Juntar as duas numa tarefa só.** Quase sempre é o certo — se tocam o mesmo arquivo
   pelo mesmo motivo, eram uma tarefa desde o começo.
2. **Isolar cada uma em worktree separado** — cópia paralela do repositório em outra pasta.
   Aí o executor volta a poder commitar sozinho, porque está sozinho.

O worktree custa disco e tempo de preparo por agente. É último recurso para a colisão rara
e inevitável, **não** o jeito padrão de paralelizar.

**Exceção: várias sessões abertas na mesma pasta.** Frente que edita tem worktree próprio
quando outra sessão trabalha na mesma pasta. Frente que só lê fica na pasta normal.

- No Claude Code, use `EnterWorktree` ou `claude -w <frente>`. O mod `frentes` faz o preparo
  sozinho (README, "Mods do Claude Code")
- No Codex, crie com `git worktree add -b <frente> <pasta>` e abra com `codex --cd <pasta>`
- No worktree, copie o `.env` sem abrir o arquivo, instale as dependências e use uma porta
  própria no servidor de desenvolvimento

**Meça o disco antes de abrir frente e antes da bateria.** Cada worktree ocupa cerca de 1 GB.

- Abaixo de 15 GB livres, limpe sem perguntar o que se regenera: cache do npm e do Go,
  `.next`, `test-results` e `playwright-report` de worktree parado há 2 h, e worktree já
  juntado na main, limpo e parado há 2 h
- Abaixo de 5 GB, não rode teste nem build: banco local (PostgreSQL) entra em pânico sem espaço
- Banco de teste e worktree com trabalho fora da main pedem o "sim" do operador

**Worktree juntado na main sai na hora.** Depois do merge da frente:

1. Aponte para a main o script que usava a pasta (eval, bateria)
2. Confira que o commit está na main: `git merge-base --is-ancestor <commit> main`
3. Confira que não há mudança sem commit: `git -C <worktree> status --porcelain`
4. Apague com `git worktree remove <pasta>`, sem `--force`, e a branch com `git branch -d <branch>`
5. Se a remoção falhar por processo preso na pasta (banco de teste, servidor), mostre o
   processo ao operador antes de encerrar
6. Worktree fora da main ou com mudança sem commit fica. Avise o operador

---

## No BaseOS, isto não é só para código

A regra olha dependência e arquivo — não olha se o trabalho é software. Volume de produção
é o caso mais comum aqui, e é o que mais ganha:

| Lote | Por que a onda é segura |
|---|---|
| 5 carrosséis de temas diferentes | cada um grava em `conteudo/<tema>/`, zero cruzamento |
| 10 auditorias de concorrente | cada uma grava em `seo/concorrentes/<nome>.md` |
| 8 grupos de anúncio | arquivos separados; o CSV final é montado por quem orquestra, **depois** |
| Relatório mensal de 4 clientes | workspaces diferentes — independência total |

E o contraexemplo que precisa virar série: **três posts que atualizam o mesmo
`tarefas.md`**. Os posts são independentes; a escrita no `tarefas.md` não é. Por isso a
regra 5 da Etapa 3 existe — o registro é escrito uma vez, por quem orquestra.

---

## Regras

- Disparo em lote ou não é paralelo. Uma mensagem por executor é série disfarçada
- No máximo 3 frentes em paralelo na mesma máquina, cada uma com banco de teste próprio
- A frente testa só a área dela; a bateria inteira roda uma vez por onda, na junção, por quem orquestra
- Antes do commit de cada frente, um revisor que não escreveu o código confere a mudança contra a spec: cada caso de borda tem teste? Estilo fica fora
- Executor que commita sozinho quebra a garantia inteira — é a única regra sem exceção
  fora do worktree
- `Arquivos:` incerto vira `Depende de: tudo que já foi listado`. Sempre
- Onda não fecha pela metade: erro em uma tarefa segura a próxima onda, porque a seguinte
  pode depender do que não ficou pronto
