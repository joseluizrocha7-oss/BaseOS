---
name: atualizar-baseos
description: >
  Sincroniza um workspace de cliente com a versão atual do template BaseOS — skills padrão,
  agentes e config — preservando skills customizadas e sem tocar memória nem produção.
  Dispare com "/atualizar-baseos <caminho>", "atualiza o cliente X pro baseos novo",
  "propaga o template pros clientes".
---

# /atualizar-baseos — Propagar o template para um cliente

Cada cliente é uma cópia do BaseOS congelada na data da instalação. Esta skill leva as
melhorias do template até ele — só a parte de sistema, nunca os dados.

**Escopo fechado:** `.claude/skills/` (as padrão), `.claude/agents/` e `baseos.config.json`
(este só quando ausente). Skills que só existem no cliente são preservadas. `_memoria/`,
`conteudo/`, `ads/`, `seo/`, `sites/`, `CLAUDE.md` e `tarefas.md` ficam fora do alcance
do script por construção.

---

## Workflow

### 1. Relatório primeiro, sempre

```bash
npm run sincronizar -- "<caminho do workspace>"
```

Nada é alterado nesse passo. Apresentar ao usuário o que o relatório diz: quais skills
entram, quais atualizam, quais são customizadas e ficam intocadas.

### 2. Ler o relatório com atenção a um caso

Skill marcada com `~` existe nas duas pontas com conteúdo diferente. Quase sempre é o
template que evoluiu — mas pode ser ajuste local que o cliente fez de propósito. Havendo
dúvida sobre uma skill específica, comparar antes de aplicar:

```bash
diff "<template>/.claude/skills/<nome>/SKILL.md" "<cliente>/.claude/skills/<nome>/SKILL.md"
```

Ajuste local que vale a pena não se perde: ou volta pro template (melhoria geral), ou é
registrado pra reaplicar depois da sincronização.

### 3. Aplicar só com confirmação humana

```bash
npm run sincronizar -- "<caminho do workspace>" --aplicar
```

O script faz backup de `.claude/` inteiro em `.baseos-backup/sync-<data>/` antes de copiar
qualquer coisa. Reverter é restaurar essa pasta.

### 4. Conferir e fechar

- Listar `.claude/skills/` e `.claude/agents/` do alvo — o que o relatório prometeu está lá?
- Alvo com repositório git: sugerir commit da sincronização no repo **do cliente**
- Conferido e commitado, o backup pode ser apagado

---

## Regras

- Nunca rodar `--aplicar` sem mostrar o relatório antes — a confirmação é do usuário
- Um workspace por vez; sincronização em lote só com pedido explícito, e ainda assim um
  relatório por alvo
- Alvo com alterações não commitadas: avisar antes de aplicar (o relatório acusa)
- O script não toca CLAUDE.md do cliente de propósito — versões antigas têm seções
  personalizadas. Atualização de CLAUDE.md é decisão caso a caso, manual
- Ajuste local bom encontrado no passo 2 volta pro template — o fluxo também serve pra
  colher melhoria feita na ponta
