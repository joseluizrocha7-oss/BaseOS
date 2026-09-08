# ADR 0009 — Adotar operador técnico como premissa da V4

- **Data:** 2026-09-08
- **Status:** aceita — decisão do dono em conversa
- **Decidido por:** proprietário do BaseOS; implementação Claude Code
- **Precedente:** ADRs 0005, 0006 e 0008 — adotar princípio de referência externa sem incorporar o material

## Contexto

Da V1 à V3, a premissa central era "operável por quem não é desenvolvedor": manual em
HTML, lançadores de duplo clique, distribuição só por ZIP, GitHub opcional e zero
dependências externas. Várias decisões registradas derivam dela ("GitHub é opcional",
"Distribuição é só ZIP", partes do ADR 0004, vetos a dependências).

O dono decidiu que a V4 assume operador que entende IA, MCP, API e CLI. Ao mesmo tempo,
a avaliação do repositório akitaonrails/ai-memory (2026-09-08) encontrou dois furos
comprovados na nossa memória — `propor` aceita segredo e blob sem limite, e o scanner
não varre `pendentes.md`, que é versionado — além de uma integração que a premissa
antiga tornava inviável e a nova viabiliza.

## Decisão

1. **Premissa de audiência:** o operador da V4 sabe usar git, CLI e MCP. Superfícies de
   entrada (README, init, /salvar) falam com esse operador.
2. **Reversões decorrentes, com registro:** GitHub/git deixa de ser opcional e passa a
   assumido; a distribuição volta a ser `git clone` do template e o ZIP morre;
   dependência externa deixa de ser vetada por princípio e passa a exigir critério
   (versão pinada, publicador confiável, motivo registrado).
3. **ai-memory:** absorver três princípios como código nativo — sanitização na fronteira
   do `propor`, backstop de 16 KiB por entrada, lint de memória no `/atualizar` — e
   documentar a integração opcional como camada de memória **episódica** via MCP, com a
   quarentena permanecendo o portão único para `_memoria/`.
4. **Substituição descartada:** o ai-memory é uma camada de memória de transcript; não
   tem skills, vertical de marketing, blueprints, gates nem white label. Trocar o BaseOS
   por ele seria reconstruir o produto sobre um servidor Rust de terceiro.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Substituir o BaseOS pelo ai-memory e "adicionar particularidades" | Erro de categoria: cobre um subsistema (memória episódica) e nenhum dos demais; o custo é reconstruir 95% do produto. |
| Vendorizar o ai-memory dentro da V4 | Acopla build Rust e ciclo de release de terceiro ao produto; a integração via MCP dá o mesmo valor sem acoplamento. |
| Manter as duas audiências (leigo e técnico) em paralelo | Duas superfícies de entrada, dois manuais e dois caminhos de instalação para manter; a V3 fica em tag/branch para quem precisar do caminho antigo. |
| Adotar também decaimento/retensão e busca vetorial do ai-memory | Continua sendo o teto de memória descartado no ADR 0006, com gatilho de reconsideração já definido (AVISO de 6k tokens no `npm run contexto`). |
| Captura silenciosa de sessão direto em `_memoria/` | Rejeitada no ADR 0005 e reafirmada: agente com acesso à pasta do cliente + texto externo virando instrução persistente é o cenário que a quarentena existe para impedir. |

## Consequências

- A V3 é a última versão operável por leigo; quem depende dela usa a tag `v3-final`
  (criar no fechamento da V4). Suporte ao caminho antigo encerra.
- README, funil de instalação e argumento de venda mudam de "não precisa saber git"
  para "feito para quem opera IA de verdade". O material comercial precisa acompanhar.
- Remoções revertem parte do ADR 0004 (lançador com diagnóstico); o requisito de Git
  continua, agora como pré-requisito declarado em vez de bootstrap guiado.
- Duas pendências continuam sendo do dono: aceitar o ADR 0006 (hooks + alegações) e
  decidir se a instalação automática do superpowers ainda faz sentido para audiência
  técnica.
- Dependências externas passam a ser possíveis; o critério (pinagem, publicador, motivo
  em ADR) vira a proteção que o veto absoluto dava.

## Como sair daqui

`git revert` das ondas da spec `specs/v4-operador-tecnico-2026-09-08.md` restaura o
aparato-leigo — os arquivos removidos vivem no histórico e na tag `v3-final`. O
endurecimento de memória (sanitização, backstop, scanner em `pendentes.md`) não depende
da premissa de audiência e deve sobreviver a qualquer reversão.
