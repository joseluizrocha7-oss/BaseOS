# Especificação — Segurança de lançamento de aplicação

- **Aberta em:** 2026-09-06
- **Status:** implementada em 2026-09-06 — critérios 1–8 verificados (suíte verde, `npm run verificar` sem alerta)
- **Origem:** checklist "20 coisas antes de lançar seu app" (conteúdo externo). Adota-se o
  princípio, adaptado à casa — não se incorpora o material. Precedente: ADRs 0005 e 0006.

## Objetivo

Fechar o buraco identificado em 2026-09-06: um SaaS criado pelo blueprint passa todos os
gates (`lint, typecheck, test, build, e2e`) e vai ao ar sem nenhuma verificação de
segurança da aplicação — sem checklist de lançamento, sem auditoria de dependências, sem
item de segurança no `/release`. O `npm run seguranca` existente protege o **workspace**
(segredos e permissões do harness), não a aplicação entregue.

Três entregas, todas aditivas:

1. **Referência** `templates/referencias/seguranca-app.md` — os 20 itens adaptados em
   regras objetivas ("o que conferir"), no molde do `seo-tecnico.md`.
2. **Processo** — seção fixa de segurança no blueprint `base.md` e item bloqueante no
   checklist "Antes de subir" do `/release`, ambos apontando para a referência.
3. **Gate** — auditoria de dependências no `engenharia:verify`: projeto Node com
   dependências declaradas e lockfile presente ganha gate `audit` automático
   (`npm audit --audit-level=high`), sobrescrevível por `projects[].commands.audit`.

## Limites da entrega

- O gate cobre só stack Node (única que o adapter detecta hoje). Outras stacks dependem
  de `commands.audit` declarado — a assimetria fica documentada na referência.
- Nenhum item do checklist é verificado automaticamente além do `audit`; RLS, headers,
  cookies etc. são conferência humana guiada pela referência. Automatizar isso é outra
  spec.
- `npm audit` exige lockfile e acesso ao registry. Sem rede, o gate falha — comportamento
  fail-closed deliberado, coerente com `empacotar`.
- Não se altera `scripts/seguranca.js` nem o escopo do scanner de workspace.

## Componentes e arquivos afetados

| Arquivo | Mudança |
|---|---|
| `adrs/0008-adotar-checklist-de-seguranca-de-lancamento-e-gate-de-dependencias.md` | novo — decisão e reversão |
| `templates/referencias/seguranca-app.md` | novo — referência com os 20 itens |
| `templates/project-blueprints/base.md` | seção fixa "Segurança de lançamento" + linha em "Gates obrigatórios" |
| `.claude/skills/release/SKILL.md` | item de segurança no checklist "Antes de subir" |
| `.claude/skills/verificar/SKILL.md` | frase dos gates passa a citar auditoria de dependências |
| `scripts/lib/engineering.js` | `audit` em `GATE_ORDER` (última posição) + detecção por dependências+lockfile |
| `scripts/lib/engineering.test.js` | testes do gate novo, escritos antes (TDD) |

## Decisões de design

- **`audit` por último no `GATE_ORDER`:** gates funcionais reportam primeiro; auditoria,
  que depende de rede, fecha a fila. Script npm `audit` declarado no projeto prevalece
  sobre o padrão; `commands.audit` prevalece sobre ambos (precedência já existente no
  merge de `montarPlanoProjeto`).
- **Detecção automática, não opt-in:** o sentido do gate é pegar quem *não* pensou nisso.
  Critério: `dependencies` ou `devDependencies` não vazios **e** `package-lock.json` ou
  `npm-shrinkwrap.json` presente. Sem lockfile não há o que auditar com precisão — e o
  próprio lockfile ausente é apontado pela referência como problema.
- **`--audit-level=high`:** falha só em high/critical. Nível mais baixo geraria vermelho
  crônico por advisory de dev-dependency e treinaria a ignorar o gate.
- A decisão cara (adotar princípio externo + mudar contrato de gates) vira ADR 0008,
  no padrão 0005/0006.

## Critérios de aceite

1. `templates/referencias/seguranca-app.md` existe e cobre os 20 itens do checklist de
   origem, cada um com instrução de conferência objetiva (comando, arquivo ou inspeção).
2. Em projeto Node com dependências e lockfile, `montarPlanoProjeto` inclui gate `audit`
   com comando `npm audit --audit-level=high`; sem dependências ou sem lockfile, não
   inclui (teste unitário com diretório temporário).
3. Script npm `audit` do projeto e `projects[].commands.audit` prevalecem sobre o padrão,
   nessa ordem de precedência crescente (teste unitário).
4. Gate `audit` com exit code diferente de zero faz `executarPlano` reportar `ok: false`
   (teste unitário com runner fake — já coberto pela mecânica atual, confirmado por teste).
5. `audit` é o último gate executado quando presente (teste de ordem das chaves).
6. Checklist "Antes de subir" do `/release` contém item de segurança que referencia
   `templates/referencias/seguranca-app.md` e segue a regra de bloqueio existente.
7. `base.md` tem seção fixa "Segurança de lançamento" apontando para a referência.
8. `npm test` verde e `npm run verificar` sem ALERTA novo em relação ao estado atual.

## Tarefas

- **T01 — Decisão e contrato.**
  Arquivos: `adrs/0008-adotar-checklist-de-seguranca-de-lancamento-e-gate-de-dependencias.md`.
  Depende de: —.
- **T02 — Gate `audit` com TDD.** Testes vermelhos primeiro, depois implementação.
  Arquivos: `scripts/lib/engineering.test.js`, `scripts/lib/engineering.js`.
  Depende de: T01.
- **T03 — Referência de segurança.**
  Arquivos: `templates/referencias/seguranca-app.md`.
  Depende de: T01.
- **T04 — Processo (blueprint e skills).**
  Arquivos: `templates/project-blueprints/base.md`, `.claude/skills/release/SKILL.md`,
  `.claude/skills/verificar/SKILL.md`.
  Depende de: T03.
- **T05 — Verificação final.** Conferir critério por critério.
  Arquivos: nenhum novo.
  Depende de: tudo que já foi listado.

## Plano de verificação

- Critérios 2–5: `rtk test npm test` (suíte `node --test`, inclui os testes novos).
- Critério 1: inspeção do arquivo contra a lista dos 20 itens de origem.
- Critérios 6–7: grep de `seguranca-app.md` em `release/SKILL.md` e `base.md`.
- Critério 8: `rtk test npm test` e `npm run verificar` com saída comparada à baseline.
