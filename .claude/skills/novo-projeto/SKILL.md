---
name: novo-projeto
description: >
  Abre uma frente de trabalho dentro do workspace do cliente — pasta própria, briefing e
  AGENTS.md local. Dispare com "/novo-projeto", "vamos começar o projeto X",
  "estrutura uma frente nova", "cria a pasta dessa campanha".
---

# /novo-projeto — Nova frente dentro do workspace

Para trabalhos grandes o bastante pra ter contexto próprio: um lançamento, uma campanha
longa, um site novo. Coisa pequena não precisa disso — vai direto na pasta correspondente.

## Workflow

### 1. Entender o que é

1. "Como esse projeto se chama?"
2. "O que ele precisa alcançar? (uma frase)"
3. "O que vai sair dele? (site, campanha paga, série de conteúdo, automação — pode ser mais de um)"

### 2. Escolher o endereço

A natureza da entrega define onde a pasta nasce:

| Entrega | Vai em |
|---|---|
| Site ou landing page | `sites/<nome>/` (partindo de `templates/site-base/`) |
| Campanha paga | `ads/<nome>/` |
| Série de conteúdo | `conteudo/<nome>/` |
| Automação | `scripts/<nome>/` |
| Aplicação, sistema, produto digital | `apps/<nome>/` + `specs/<nome>/` — ver abaixo |
| Mistura de várias | perguntar qual é a entrega principal e usar a pasta dela |

**Aplicação é diferente das outras:** por padrão, código e inteligência ficam no mesmo workspace.
Criar ou anexar `apps/<nome>/`, criar a spec em `specs/<nome>/` e registrar um item em `projects`
no `baseos.config.json`. Produto já existente pode usar caminho absoluto ou URL, mas avisar quando o
ambiente não permitir executar os gates. Antes de fechar, rodar `npm run engenharia:doctor`.
Se for uma aplicação Node nova e ainda vazia, copiar `templates/app-node-base/` para `apps/<nome>/`
em vez de inventar a estrutura. O template já traz gates reais de lint, teste e build; adaptar o
domínio depois. Não usar esse template quando outra stack tiver sido escolhida.

### 3. Montar

Dentro da pasta escolhida, criar `briefing.md` com o que saiu da entrevista e um
`AGENTS.md` local com o conteúdo abaixo.

O arquivo local é `AGENTS.md`, não `CLAUDE.md`: Codex e Antigravity leem o primeiro, e
um projeto cujo contexto só o Claude enxerga contradiz o índice de gatilhos da raiz.
Havendo necessidade de regra específica de uma ferramenta, ela entra num arquivo próprio
ao lado — nunca como única fonte de contexto do projeto.

```markdown
# <nome do projeto>

> Aberto em <data>. Instruções daqui valem sobre as da raiz em caso de conflito.

## Objetivo
<resposta da pergunta 2>

## Entregas
- <entrega>

## Herda da raiz
Negócio, tom de voz e identidade visual vêm de `_memoria/` e `identidade/`.
Não repetir esse conteúdo aqui.

## Só vale aqui
<regras específicas desse projeto — deixar vazio se não houver>
```

Criar subpastas apenas para as entregas efetivamente citadas.

### 4. Fechar

```
<caminho> criado
  briefing.md
  AGENTS.md
  <subpastas>

Próximo passo: <a primeira entrega mencionada>
```

---

## Regras

- Nome da pasta em minúsculas com hífen, sem acento — evita atrito em deploy e URL
- Não inventar subpasta que ninguém pediu
- Pasta já existente com esse nome: mostrar o que tem dentro e perguntar se é pra continuar
  aquilo ou abrir outra frente
- Registrar o projeto novo em `tarefas.md` antes de encerrar
