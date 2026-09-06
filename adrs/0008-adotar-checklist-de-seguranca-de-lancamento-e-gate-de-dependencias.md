# ADR 0008 — Adotar checklist de segurança de lançamento e gate de dependências

- **Data:** 2026-09-06
- **Status:** aceita
- **Decidido por:** proprietário do BaseOS, em conversa; implementação Claude Code
- **Precedente:** ADRs 0005 e 0006 — adotar princípio de referência externa sem incorporar o material

## Contexto

Auditoria de 2026-09-06 contra um checklist externo de 20 itens de segurança pré-lançamento
("esconder API keys" a "scan de dependências") mostrou que o BaseOS protege apenas o
**workspace**: `npm run seguranca` varre segredos e permissões do harness, e o `.gitignore`
mais as regras de deny cuidam do `.env`. A **aplicação** entregue não passa por nenhuma
verificação de segurança: o `engenharia:verify` roda `lint, typecheck, test, build, e2e`,
o checklist do `/release` não tem um item de segurança, e os blueprints citam autenticação
e rate limit como seção de spec, sem conferência. Um SaaS criado pelo blueprint pode ir ao
ar sem senha hasheada e sem um header de segurança, com todos os gates verdes.

O checklist de origem é conteúdo de rede social: útil como inventário, sem profundidade de
implementação e sem relação com a arquitetura da casa.

## Decisão

Adotar o **princípio** — nenhuma aplicação vai ao ar sem conferência de segurança — em três
peças nativas:

1. referência `templates/referencias/seguranca-app.md`, com os 20 itens reescritos como
   regras objetivas de conferência, no molde do `seo-tecnico.md`;
2. seção fixa de segurança no blueprint `base.md` e item bloqueante no checklist do
   `/release`, ambos apontando para a referência;
3. gate `audit` no adapter de engenharia: projeto Node com dependências e lockfile ganha
   `npm audit --audit-level=high` automático, último da fila, sobrescrevível por script
   `audit` do projeto ou por `projects[].commands.audit`.

Só o gate de dependências é automatizado. Os demais itens são conferência humana guiada —
automatizá-los exigiria conhecer stack e infraestrutura de cada projeto, o que hoje seria
heurística frágil.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Transcrever o checklist como está | Lista de rede social sem instrução de conferência; envelhece sem dono e não fala a língua das skills. |
| Automatizar os 20 itens no `engenharia:verify` | Exige detectar stack, banco e infra de cada projeto; heurística frágil produziria vermelho falso e treinaria a ignorar o gate. |
| `npm audit` em todo projeto Node, mesmo sem lockfile | Sem lockfile o resultado não é reprodutível; o gate viraria loteria de resolução de versão. |
| `--audit-level` mais baixo que `high` | Advisory moderado crônico em dev-dependency faz o gate virar ruído aceito — pior que não ter gate. |
| Item de segurança só no `/release`, sem gate | Checklist sem verificação automatizada nenhuma repete o estado atual com mais texto. |

## Consequências

- Contrato do `engenharia:verify` muda: projetos Node com dependências passam a ter um
  gate que depende de rede e do registry npm. Sem rede, o gate falha — fail-closed
  deliberado, coerente com o empacotador.
- O gate cobre só a stack Node detectável hoje; outras stacks dependem de
  `commands.audit` declarado. A assimetria fica registrada na referência.
- O checklist adiciona atrito real ao `/release` de aplicação. O atrito é o objetivo.
- A referência precisa de revisão periódica — itens de segurança envelhecem (novos
  headers, novas classes de ataque). Fica a cargo do `/atualizar-baseos`.

## Como sair daqui

Remover `audit` de `GATE_ORDER` e a detecção por lockfile em
`scripts/lib/engineering.js` (com seus testes), apagar a referência e as seções
adicionadas em `base.md` e no `/release`. Nenhuma dependência externa entra; specs de
clientes já criadas com a seção de segurança continuam válidas como texto.
