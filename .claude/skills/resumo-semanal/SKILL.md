---
name: resumo-semanal
description: >
  Gera um resumo executivo da semana pronto pra mandar pro cliente (WhatsApp ou email),
  lendo o que foi feito em tarefas.md, reunioes/ e conteudo/ nos últimos 7 dias. Use quando
  o usuário disser "resumo da semana", "o que fizemos essa semana", "manda um status pro
  cliente", "/resumo-semanal", ou precisar responder rápido "o que foi feito essa semana?".
---

# /resumo-semanal — Boletim executivo da semana

Gera, em segundos, um resumo curto e direto do que aconteceu nos últimos 7 dias — pronto
pra copiar e colar numa mensagem pro cliente. Não é relatório de métricas (isso é
`/relatorio-ads` ou `relatorios/`) — é um status rápido de "o que fizemos por você essa semana".

## Workflow

### Passo 1 — Levantar a janela de 7 dias

Considerar hoje até 7 dias atrás. Ler:

- `tarefas.md` — entregas que entraram em "Concluídas" ou mudaram de status em "Em andamento" na janela
- `reunioes/<data>.md` — reuniões com data dentro da janela
- `conteudo/` — peças produzidas com data no nome dentro da janela
- `ads/` e `seo/` — só se houver algo pontual e relevante na janela (não duplicar relatório mensal)

Se uma dessas fontes não tiver nada na janela, omitir a seção correspondente — não forçar conteúdo pra preencher espaço.

### Passo 2 — Montar o boletim

```markdown
# Resumo da semana — <DD/MM> a <DD/MM>

## O que foi entregue
- <entrega concluída 1>
- <entrega concluída 2>

## Em andamento
- <entrega em progresso — status breve>

## Decisões e alinhamentos
- <decisão relevante de reunião da semana, se houver>

## Próxima semana
- <o que entra em foco>
```

Tom: direto, sem jargão de agência. O cliente deve entender em 20 segundos de leitura.

### Passo 3 — Entregar

Mostrar o boletim pronto na conversa (pra copiar e colar). Perguntar:
> "Salvo esse resumo em `saidas/resumo-semanal-<data>.md` também?"

## Regras

- Nunca inventar entrega que não está registrada em `tarefas.md`, `reunioes/` ou `conteudo/`
- Se a semana teve pouco registrado no workspace, dizer isso direto: "Essa semana teve pouco registrado — quer me contar o que foi feito antes de eu gerar o resumo?"
- Não confundir com `/diagnostico` (estratégico, aprofundado, guarda em `saidas/diagnostico-*.md`) — isso aqui é operacional, curto e de leitura rápida
