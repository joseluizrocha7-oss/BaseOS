---
name: mapear-rotinas
description: >
  Identifica o que se refaz manualmente toda semana e converte essas rotinas em skills
  próprias dentro de .claude/skills/. Dispare com "/mapear-rotinas", "dá pra automatizar isso",
  "quero minhas próprias skills", "toda semana eu repito isso aqui".
---

# /mapear-rotinas — Repetição vira skill

Duas etapas: descobrir o que se repete, depois construir a automação. Só faz sentido rodar
depois de algumas semanas de uso, quando já dá pra enxergar o padrão.

## Workflow

### 1. Descobrir

Três perguntas, uma de cada vez, esperando a resposta antes da próxima:

1. "O que você refaz toda semana e já cansou de refazer?"
2. "Quando você senta pra fazer isso, o que tem em mãos? (planilha, briefing, link, nome de cliente)"
3. "E o que precisa estar pronto no final pra tarefa contar como concluída?"

### 2. Cruzar com o que já existe

Antes de propor qualquer coisa nova, conferir as skills instaladas em `.claude/skills/` e o
`templates/ferramentas/catalogo.md`. Se a tarefa já for coberta, dizer isso em vez de duplicar:

> "Isso a skill `/<nome>` já resolve. Quer testar ela antes de eu criar outra?"

Duas skills que fazem quase a mesma coisa é pior que nenhuma — a IA escolhe a errada na hora.

### 3. Propor

Para cada tarefa ainda descoberta, apresentar uma ficha:

```
/<nome>
Faz:        <uma frase>
Recebe:     <entrada>
Devolve:    <saída>
Depende de: <arquivos de contexto, ferramentas, credenciais>
```

Mostrar todas de uma vez e perguntar quais construir. O usuário pode aprovar parte,
pedir ajuste ou descartar.

### 4. Construir as aprovadas

Para cada skill aprovada, criar `.claude/skills/<nome>/SKILL.md` contendo:

- Frontmatter com `name` e um `description` que diga **quando** acionar — é isso que faz
  a skill ser encontrada; descrição vaga significa skill que nunca dispara
- Passos numerados na ordem de execução
- O que ela precisa ler antes de agir
- Regras do que sempre fazer e do que nunca fazer

Calibrar o texto pelo que está em `_memoria/preferencias.md` e `_memoria/empresa.md`.

### 4.5. Registrar cada skill nos índices

Skill fora do índice do `AGENTS.md` não existe para o Codex, o Gemini nem o Antigravity —
essas ferramentas não descobrem skill sozinhas, só leem a tabela. Pular esse passo cria
skill que só o Claude Code enxerga.

Para cada skill criada:

1. Uma linha nova na tabela do `AGENTS.md`, dentro do bloco
   `<!-- BASEOS:SKILLS:INICIO -->` / `<!-- BASEOS:SKILLS:FIM -->`, com os três campos:
   `` `/<nome>` ``, as frases-gatilho e o caminho `.claude/skills/<nome>/SKILL.md`
2. `` `/<nome>` `` na lista do `CLAUDE.md`, dentro do mesmo par de marcadores
3. `npm run verificar` — ele compara os índices com as pastas instaladas e sai com
   código 1 quando alguma skill ficou de fora

Não fechar a rodada com o `verificar` acusando skill fora do índice.

### 5. Fechar

```
Criadas <N> skills:
  /<nome> → .claude/skills/<nome>/SKILL.md

Pra usar: digite / seguido do nome.
Pra ajustar: edite o SKILL.md correspondente.
```

---

## Regras

- Rotina de ocorrência única não justifica skill — sem recorrência não há retorno
- Teto de 5 skills por rodada; havendo mais demanda, dividir em outra sessão
- Dependência externa não configurada (MCP, chave de API, CLI ausente): avisar antes de
  construir e oferecer uma versão que funcione sem ela
- Não criar skill que apenas repete o que a IA já faz bem sem instrução nenhuma
