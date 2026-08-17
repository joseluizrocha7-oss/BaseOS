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

### 2. Ler o bloco de arquivos com versão local diferente

O relatório separa o que é seguro do que precisa de decisão. Arquivo que existe nas duas
pontas com conteúdo diferente **não é tocado**: não há como o script saber se a diferença
é edição do cliente ou avanço do template, e ele não decide sozinho.

Nada se perde nesse caso — a versão do template é gravada ao lado, com final
`.baseos-novo`. Comparar e resolver é trabalho humano:

```bash
diff "<cliente>/<arquivo>" "<cliente>/<arquivo>.baseos-novo"
```

Três desfechos possíveis, e vale dizer qual foi:

- a diferença era só o template evoluindo → substituir pelo `.baseos-novo`
- era ajuste local que ainda importa → apagar o `.baseos-novo` e manter o do cliente
- os dois importam → juntar à mão, e avaliar se o ajuste local não deveria voltar pro
  template como melhoria geral

Resolvido, apagar os `.baseos-novo` que sobraram — arquivo de conflito esquecido confunde
na próxima rodada.

### 3. Aplicar só com confirmação humana

```bash
npm run sincronizar -- "<caminho do workspace>" --aplicar
```

Backup de tudo que vai ser escrito vai para `.baseos-backup/sync-<data>/` antes de
qualquer alteração. Reverter é copiar de volta o conteúdo dessa pasta.

Existe `--sobrescrever-editados`, que substitui também os arquivos com versão local
diferente. **Não usar por conta própria**: só quando o usuário disser explicitamente que
as alterações locais daquele cliente podem ser descartadas.

### 4. Conferir e fechar

- Listar `.claude/skills/` e `.claude/agents/` do alvo — o que o relatório prometeu está lá?
- Rodar `npm run verificar` dentro do alvo: tem que sair com código 0
- Sobrou algum `.baseos-novo` sem resolver? Apontar antes de encerrar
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
