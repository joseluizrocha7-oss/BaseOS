---
name: release
description: >
  Fecha uma versão da aplicação — nota de versão em linguagem de quem usa, checklist de
  deploy e registro do que foi ao ar. Dispare com "/release", "vamos subir a versão",
  "fecha a release", "o que entrou nessa versão", "monta o changelog".
---

# Skill: `/release` — Fechamento de Versão

Deploy sem registro é a origem de "funcionava ontem" sem ninguém saber o que mudou.
Esta skill fecha a versão antes de subir e deixa escrito o que foi, para quem e como
voltar atrás.

---

## Workflow

### Passo 1 — Levantar o que entrou

Da última tag ou do último arquivo em `releases/` até agora:

```bash
git log --oneline <ultima-tag>..HEAD
```

Não havendo tag, usar a data do último arquivo de `releases/` como corte.

Ler também `specs/` e `adrs/` do período: commit conta o que mudou no código, spec e
ADR contam **por que**. Nota de versão escrita só a partir de commit vira lista de
mensagem técnica, que não serve para o cliente nem para o suporte.

### Passo 2 — Separar por quem lê

Duas audiências, dois textos, no mesmo arquivo:

- **Para quem usa** — o que ficou diferente na tela, em português, sem nome de função,
  arquivo ou biblioteca. Se o usuário não percebe, não entra aqui
- **Para quem mantém** — mudança técnica, migration, variável de ambiente nova,
  dependência que subiu de versão, o que quebra compatibilidade

Mudança interna que ninguém percebe existe só na segunda lista. Inflar a primeira com
refatoração treina o cliente a não ler nota de versão.

### Passo 3 — Escrever

Criar `releases/<versao>-<YYYY-MM-DD>.md`:

```markdown
# Versão <x.y.z> — <data>

## O que mudou para quem usa

- <mudança visível, em uma linha, sem jargão>

## Correções

- <o que estava quebrado e agora não está>

## Para quem mantém

- <mudança técnica, migration, env nova, dependência>

## Antes de subir

- [ ] Testes passando localmente
- [ ] `npm run engenharia:verify -- --trilha completa` verde — produção é sempre a trilha
      completa, depois da conferência na homologação. Evidência da rápida ou da frente não vale
- [ ] Checklist de segurança percorrido (`templates/referencias/seguranca-app.md`) —
      item que não se aplica, ~~riscado~~ com o motivo
- [ ] Variáveis de ambiente novas configuradas no destino
- [ ] Migration aplicada, e testada com dado parecido com o real
- [ ] Backup do banco feito e **restauração conferida** — backup não testado não é backup
- [ ] Caminho de volta escrito abaixo

## Como voltar atrás

<comando ou passo a passo concreto. Havendo migration destrutiva, dizer aqui que a
volta não é limpa — é a informação mais cara de descobrir durante o incidente.>

## Subiu em

- **Quando:** <data e hora>
- **Por:** <quem>
- **Onde:** <ambiente/URL>
```

### Passo 4 — Fechar de verdade

O arquivo é escrito **antes** do deploy, com o bloco "Subiu em" vazio. Depois que subiu,
voltar e preencher. Nota de versão escrita depois é memória, não registro — e memória
esquece justamente o que deu errado no meio.

Sendo o workspace apontado para um repositório externo (campo `repositorio` em
`baseos.config.json`), a tag é criada lá, não aqui.

### Passo 5 — Encerrar

```
releases/<versao>-<data>.md criado
Entrou: <n> mudanças visíveis, <n> correções, <n> técnicas
Pendente: preencher "Subiu em" depois do deploy
```

---

## Desligar servidor, domínio ou projeto

Versão que aposenta ambiente (homologação antiga, domínio, projeto na hospedagem) lista antes
quem aponta para ele. Um formulário, webhook ou automação esquecida para de entregar dado sem
erro visível.

1. Procure o endereço no código e nos scripts de fora do repositório: Apps Script, webhook,
   formulário, automação. Confira também as propriedades salvas desses scripts
2. Leia o log de acesso dos últimos 7 dias. Quem ainda chama o endereço é dependência
3. Pause antes de apagar. Confira por 1 dia útil que nada parou de chegar
4. Só então apague. Apagar projeto, banco, balde ou repositório pede o "sim" do operador

Integração que traz dado de fora ganha alerta de chegada parada: avise quando a fonte passar
do tempo normal sem registro novo. Servidor no ar não prova que o dado chega.

---

## Regras

- Produção pede o "sim" do operador na conversa. Depois de publicar, avise: commit, o que
  subiu e o resultado
- A evidência da trilha completa vale só para o commit em que rodou, com a árvore limpa.
  Commit diferente roda de novo
- Produção sempre na trilha completa (`npm run engenharia:verify -- --trilha completa`). A rápida
  serve para publicar na homologação; evidência dela ou da frente não libera release
- Checklist com item não marcado **bloqueia o deploy**. Item que não se aplica vira
  `~~riscado~~` com o motivo, nunca marcado por conveniência
- "Como voltar atrás" vazio reprova a release. Não existe deploy sem volta — existe
  volta que ninguém escreveu
- Versão segue o que o projeto já usa. Não havendo padrão, propor semântico
  (`maior.menor.correção`) e registrar a escolha com `/adr`
- Nunca inventar o que entrou. Na dúvida sobre um commit, perguntar — nota de versão
  errada é pior que nota de versão curta
