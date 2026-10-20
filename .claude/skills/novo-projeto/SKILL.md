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
2. "O que ele precisa alcançar? (uma frase verificável)"
3. "Que tipo de entrega parece mais próximo? Pode responder livremente; os exemplos são `site`,
   `landing-page`, `saas`, `erp`, `automation`, campanha e conteúdo."

### 2. Escolher o endereço

A natureza da entrega define onde a pasta nasce:

| Entrega | Vai em |
|---|---|
| Site | blueprint `site` → `sites/<nome>/` |
| Landing page | blueprint `landing-page` → `sites/<nome>/` |
| Campanha paga | `ads/<nome>/` |
| Série de conteúdo | `conteudo/<nome>/` |
| Automação | blueprint `automation` → `scripts/<nome>/` |
| SaaS | blueprint `saas` → `apps/<nome>/` + `specs/<nome>/` |
| ERP | blueprint `erp` → `apps/<nome>/` + `specs/<nome>/` |
| Qualquer outra entrega | plano universal → `projects/<nome>/` + `specs/<nome>/` |
| Mistura de várias | perguntar qual é a entrega principal e usar a pasta dela |

Para os cinco tipos com blueprint, conferir o catálogo e criar pela CLI — ela valida todos os
destinos antes de materializar briefing, `AGENTS.md`, spec e manifesto:

```bash
npm run projeto -- listar
npm run projeto -- criar --tipo <tipo> --nome <nome> --objetivo "<objetivo>"
```

Sem correspondência, não force adaptação. Use:

```bash
npm run projeto -- criar --nome <nome> --natureza "<descrição livre>" --objetivo "<objetivo>"
```

O blueprint **não escolhe stack**. Sendo software ou automação, levantar framework, banco,
autenticação, deploy e integrações depois da spec; escolha cara de reverter vira `/adr`. Se a decisão
for uma aplicação Node nova, só então copiar `templates/app-node-base/` para dentro da pasta criada,
preservando `briefing.md` e `AGENTS.md`. Outra stack não usa esse template.

Produto já existente pode ser anexado manualmente em `projects` com caminho absoluto ou URL. Avisar
quando o ambiente não permitir executar os gates. Antes de fechar, rodar `npm run engenharia:doctor`.

### 3. Montar entregas sem blueprint

Campanha e série de conteúdo continuam sendo montadas manualmente. Dentro da pasta escolhida, criar
`briefing.md` com o que saiu da entrevista e um `AGENTS.md` local com o conteúdo abaixo.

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
- Nunca completar placeholders da spec por suposição; lacuna vira pergunta ou decisão em aberto
