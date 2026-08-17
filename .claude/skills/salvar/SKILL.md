---
name: salvar
description: >
  Guarda o estado atual do trabalho no histórico do cliente — e envia pra nuvem, se
  esse cliente estiver configurado pra isso. Dispare com "/salvar", "faz um commit",
  "guarda o que a gente fez", "backup", "sobe pro github".
---

# /salvar — Guardar o trabalho

Guardar é gravar no histórico local. É o que faz o "desfazer" existir, funciona sem
conta em lugar nenhum e sem internet. Enviar pra nuvem é opcional e vem depois.

O `npm run init:cliente` já cria o histórico na instalação, então o caminho normal é o
Caminho 1. Os outros dois são exceção.

## Workflow

```bash
git rev-parse --is-inside-work-tree
```

---

### Caminho 1 — Guardar (o normal)

1. `git status`. Sem alterações, encerrar em uma linha: *"Nada mudou desde a última vez."*

2. Havendo alterações, resumir em linguagem de negócio o que mudou — *"o diagnóstico de
   julho e duas legendas novas"*, não uma lista de caminhos de arquivo.

3. Antes de gravar, conferir se algum arquivo que vai entrar carrega senha, chave de API
   ou token. Carregando, **parar** e avisar qual arquivo é.

4. Gravar: `git add -A` e commit com uma mensagem que descreva o que mudou de fato.
   Não perguntar qual mensagem usar — redigir a partir dos arquivos alterados. Bom:
   *"Adiciona diagnóstico de julho"*. Ruim: *"Atualizações"*.

5. Havendo `origin` configurado, dar `git push` na sequência e informar o destino.
   Não havendo, fechar assim — e só oferecer a nuvem se ainda não tiver oferecido nesta
   conversa:

   > "Guardado. Isso fica no seu computador; se quiser uma cópia na nuvem, dá pra
   > configurar uma vez e nunca mais pensar nisso."

   Recusado, não insistir nas próximas vezes.

---

### Caminho 2 — A pasta não tem histórico

Só acontece se o `init:cliente` não rodou ou o Git não estava instalado. Não entrevistar
o usuário sobre isso: criar o histórico e avisar o que foi feito.

```bash
git init -q && git branch -M main
git config core.hooksPath .githooks
git add -A
git commit -m "Ponto de partida do BaseOS"
```

Falhando por identidade não configurada, definir só nesta pasta e seguir:

```bash
git config user.name "BaseOS" && git config user.email "baseos@local"
```

Git não instalado: dizer que o histórico não pôde ser criado, apontar git-scm.com, e
não repetir o aviso a cada `/salvar`.

---

### Caminho 3 — Configurar a cópia na nuvem

Só quando o usuário pedir. Explicar em uma frase o que muda: o trabalho passa a existir
em outro lugar além do computador dele.

Com o `gh` disponível (`gh --version`), é um comando e nenhuma pergunta técnica:

```bash
gh repo create <nome-do-cliente> --private --source=. --push
```

Sem o `gh`, guiar por passos concretos — abrir `github.com/new`, marcar **Private**, criar
sem adicionar nenhum arquivo, copiar a URL — e retomar com ela:

```bash
git remote add origin <URL>
git push -u origin main
```

> Repositório de cliente nasce **privado**. Nunca criar público sem o usuário pedir.

Nesse momento vale trocar a identidade genérica pela real, se ainda estiver
`BaseOS <baseos@local>`: perguntar nome e email e configurar nesta pasta.

---

## Regras

- Guardar nunca depende de internet, conta ou configuração — falhar em gravar localmente
  é falha de verdade; não conseguir enviar pra nuvem é aviso
- Reescrita de histórico (`--force`, `--amend` em commit já enviado) só com pedido explícito
- Nada de `reset --hard`, `clean -fd` ou equivalente dentro dessa skill
- Push rejeitado por divergência → explicar em uma frase que a nuvem tem algo que o
  computador não tem, propor trazer antes de enviar, e resolver sem expor o usuário a
  comando de git
- Oferta de nuvem recusada é decisão registrada: não reaparece a cada `/salvar`
