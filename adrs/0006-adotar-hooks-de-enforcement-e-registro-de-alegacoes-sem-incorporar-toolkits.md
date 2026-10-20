# ADR 0006 — Adotar hooks de enforcement e registro de alegações verificadas, sem incorporar o vibe-coding-toolkit nem o buscandomilhao

- **Data:** 2026-08-27
- **Status:** aceita em 2026-09-19
- **Decidido por:** proprietário do BaseOS (aceite em 2026-09-19, na abertura do V6.0); redação Claude Code a pedido dele
- **Precedente:** ADR 0005 (governança seletiva sem incorporar o ECC) e o registro de 2026-08-21
  no `ROADMAP.md` sobre o vibe-coding-toolkit

## Contexto

Em 2026-08-21 o BaseOS já avaliou o `soumatheusgomes/vibe-coding-toolkit` e absorveu o que valia:
ondas paralelas e painel de revisão (`/paralelizar`, agente `revisor`), marcação `Arquivos:` /
`Depende de:` (`/planejar`). Ponytail, Caveman, Obsidian e o desenho de memória do toolkit foram
descartados com motivo registrado. O documento de hooks foi conferido apenas contra o
`.githooks/pre-commit`, que já era fail-open — na época não havia mais nada para um hook proteger.

Dois dias depois, a ADR 0005 criou as superfícies de governança: a quarentena
`_memoria/pendentes.md`, o scanner `npm run seguranca`, o orçamento `npm run contexto` e a regra
de que publicação em nome da marca exige aprovação explícita com checkpoint em `permissions.ask`.
Todas vivem em prosa nos arquivos de instrução e em permissões declarativas. Conferido em
2026-08-27: `.claude/settings.json` não tem nenhum hook. Nada estrutural impede um agente de
escrever direto em `_memoria/pendentes.md`, e o checkpoint de publicação casa só com a forma
exata `node --env-file=.env scripts/postar-*.js` — qualquer variação do comando passa sem
perguntar.

Em 2026-08-27 o autor do toolkit publicou a série "Buscando o Milhão" e o repositório
`soumatheusgomes/buscandomilhao`: um único `PROMPT.md` que gera um agente autônomo de
prospecção por DM no Instagram, com a primeira mensagem enviada pelo Chrome logado do operador
via Playwright/CDP. Desse prompt, um mecanismo é diretamente relevante ao BaseOS:
`VERIFIED_CLAIMS` / `UNVERIFIED_CLAIMS` — a IA só afirma o que o negócio comprova; o resto fica
bloqueado até virar prova. O BaseOS produz texto em nome de clientes em seis skills
(`/carrossel`, `/publicar-tema`, `/anuncio-google`, `/proposta`, `/responder-avaliacoes`,
`/email-profissional`), todas lendo `empresa.md` e `preferencias.md`, e nenhuma tem fonte de
verdade sobre o que o cliente pode prometer. O próprio `CLAUDE.md` nomeia o furo — "texto que
promete o que o cliente não cumpre" — e a lente "Entrega ao cliente" do `revisor` procura isso
sem ter contra o que conferir.

## Decisão

O BaseOS implementa nativamente duas capacidades, sem instalar, copiar ou depender de nenhum dos
dois repositórios:

1. **Hooks de enforcement** em `.claude/settings.json`, com scripts próprios em português em
   `scripts/hooks/`: um `PreToolUse` que bloqueia escrita direta em `_memoria/pendentes.md`
   fora do `npm run memoria`, e um `PreToolUse` que reconhece qualquer invocação dos scripts de
   publicação e exige o checkpoint independentemente da forma do comando. Esses dois falham
   **fechado** (são trava de segurança, a exceção declarada à política fail-open); qualquer
   hook futuro de conveniência falha aberto. Os hooks entram no `npm run seguranca` como
   esperados e continuam auditados.
2. **Registro de alegações por cliente** em `_memoria/alegacoes.md`, com duas listas:
   *comprovadas* (com a fonte da prova) e *a comprovar* (bloqueadas). O `/instalar` preenche na
   entrevista; as seis skills de conteúdo só afirmam o que está em *comprovadas* e, ao esbarrar
   em algo de *a comprovar*, pedem a prova em vez de parafrasear; o `revisor` confere contra o
   arquivo. Distribuição e sincronização tratam o arquivo como aditivo, igual ao
   `pendentes.md`: criado onde não existe, nunca sobrescrito.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Incorporar o vibe-coding-toolkit (hoje 31 arquivos) | É documentação, não código; o que valia entrou em 21/08 e o resto tem motivo registrado. A reavaliação de 27/08 não encontrou item novo além dos dois desta ADR. |
| Usar ou adaptar o buscandomilhao, mesmo "só o fluxo" | A primeira DM automatizada pela sessão do navegador viola os termos de uso do Instagram, ainda que com ritmo humanizado; o risco recai sobre **conta de cliente**; há exposição LGPD na coleta de perfis para prospecção; e contraria a regra da casa de aprovação explícita para ação externa em nome da marca. O Claude Code não constrói essa camada. |
| Contribuir com o BaseOS para os repositórios do autor | Não melhora o produto. Eventual ganho de visibilidade é decisão de marketing da agência, não de arquitetura. |
| Hook bloqueando toda escrita em `_memoria/` | Escrita confirmada em conversa é legítima pelo `CLAUDE.md`; bloquear tudo quebra `/instalar`, `/atualizar` e `/salvar`. Só a quarentena tem escrita exclusiva por CLI. |
| Registro de alegações como seção dentro de `empresa.md` | Mistura descrição com prova; o sync não toca memória de cliente existente e não conseguiria semear a seção. Arquivo próprio entra como aditivo sem violar essa regra. |
| Hook fail-open também para as duas travas | Um hook de segurança que não consegue avaliar e libera é pior que atrapalhar — exceção explícita do próprio material de referência. |
| Teto e migração de memória (doc 09 do toolkit) | Descartado em 21/08 ("o BaseOS é isso"). Reconsiderar quando um cliente cruzar o AVISO (6.000 tokens) do `npm run contexto`; aí o `/atualizar` ganha a rotina de migração confirmada em cinco passos. Sem cliente nessa condição, é solução sem problema. |
| Ponytail, Caveman, Obsidian, proxy RTK como hook | Mantidos os descartes de 17/08 e 21/08. |

## Consequências

- Regras críticas da governança passam de prosa a trava estrutural no Claude Code; um agente
  que tente contornar recebe o motivo e para.
- Conteúdo em nome do cliente só afirma o comprovado; o `revisor` ganha fonte de verdade para a
  lente "Entrega ao cliente".
- **Assimetria declarada:** hooks só existem no Claude Code. Codex e Gemini continuam com a
  regra em prosa em `AGENTS.md` e `GEMINI.md` — a trava não é universal.
- Trava fail-closed produz falso positivo em fluxo legítimo raro; o operador precisa saber
  desligar o hook de forma consciente, e o scanner continua avisando quando isso acontece.
- A entrevista do `/instalar` fica mais longa: mais um arquivo de memória para preencher.
- Alegação "a comprovar" trava texto que o cliente queria ver publicado. O atrito é deliberado
  e vai gerar conversa comercial — é o custo de não prometer o que não se cumpre.
- Superfície nova para manter: mudança nos scripts de publicação ou na fila de memória exige
  atualizar o hook correspondente e o seu teste.
- **Fica travado:** publicar por caminho alternativo sem passar pelo checkpoint. Quem quiser
  "só dessa vez" precisa editar a configuração conscientemente, e isso fica visível.

## Como sair daqui

Remover o bloco `hooks` de `.claude/settings.json` e a pasta `scripts/hooks/`; as regras em
prosa continuam valendo como antes desta ADR. Remover `_memoria/alegacoes.md` dos arquivos
obrigatórios da distribuição, da lista de aditivos do sync e das seis skills; o arquivo já
semeado em clientes vira texto comum e permanece válido. Reversão local ao workspace, sem
dependência externa a desfazer.
