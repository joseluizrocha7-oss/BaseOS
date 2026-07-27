---
name: salvar
description: >
  Envia o estado atual do workspace pro GitHub — commit e push, com configuração do
  remoto se ainda não existir. Dispare com "/salvar", "sobe pro github", "faz um commit",
  "guarda o que a gente fez", "backup".
---

# /salvar — Enviar o trabalho pro GitHub

Uma responsabilidade só: o que está no disco passa a estar no GitHub também.

## Workflow

Comece detectando em que situação o workspace está:

```bash
git rev-parse --is-inside-work-tree
```

O resultado decide qual dos dois caminhos abaixo seguir.

---

### Caminho 1 — Ainda não é um repositório

Quando o comando acima falha, este workspace nunca foi versionado. Perguntar:

> "Ainda não tem repositório aqui. Você já criou um no GitHub pra esse cliente, ou eu crio agora?"

**Se já existe** — pedir a URL e montar o repositório apontando pra ela:

```bash
git init
git add .
git commit -m "Primeiro registro do workspace"
git branch -M main
git remote add origin <URL>
git push -u origin main
```

**Se ainda não existe** — checar se o GitHub CLI está disponível com `gh --version`.

Estando disponível, pedir um nome e deixar o próprio `gh` criar e publicar:

```bash
git init
git add .
git commit -m "Primeiro registro do workspace"
gh repo create <nome> --private --source=. --push
```

Sem o `gh` instalado, direcionar pra criação manual em `github.com/new` (privado) e
retomar com a URL — ou sugerir instalar o CLI em https://cli.github.com/.

> Repositório de cliente nasce **privado**. Nunca criar público sem o usuário pedir.

---

### Caminho 2 — Repositório já configurado

1. Consultar `git status`. Sem alterações pendentes, encerrar com uma linha:
   *"Nada mudou desde o último envio."*

2. Havendo alterações, listar de forma resumida o que será incluído e perguntar:
   > "É isso que vai subir. Quer escrever a mensagem do commit ou eu resumo?"

3. Sem mensagem do usuário, redigir uma linha descrevendo o que mudou de fato —
   olhando os arquivos alterados, não genérica. Bom: *"Adiciona diagnóstico de julho"*.
   Ruim: *"Atualizações"*.

4. Executar `git add .`, depois o commit, depois o push.

5. Fechar informando o destino:
   > "Enviado. Repositório: <URL>"

---

## Regras

- Reescrita de histórico (`--force`, `--amend` em commit já enviado) só com pedido explícito
- Nada de `reset --hard`, `clean -fd` ou equivalente dentro dessa skill
- Push rejeitado por divergência → explicar o motivo e propor `git pull --rebase` antes de repetir
- Identidade do Git ausente (`user.name` / `user.email`) → perguntar e configurar antes do commit
- Antes de subir, conferir se algum arquivo que entrou carrega credencial ou chave — se carregar, parar e avisar
