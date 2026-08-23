# ADR 0004 — Exigir Git no bootstrap da distribuição comercial

- **Data:** 2026-08-23
- **Status:** aceita
- **Decidido por:** proprietário do BaseOS, com implementação Codex

## Contexto

O BaseOS é vendido também para pessoas sem ambiente de desenvolvimento. A decisão anterior deixava
o Git opcional para workspaces apenas de marketing porque o restante do sistema funciona sem ele.
Isso é tecnicamente verdadeiro, mas cria uma experiência comercial insegura: o comprador pode
começar a alterar memória e entregas sem histórico local, diff ou caminho simples de desfazer.

A release 2.5.0 introduz um launcher anterior ao Node. Esse ponto de entrada consegue diagnosticar
Node.js, npm e Git antes que qualquer arquivo do cliente seja alterado.

## Decisão

O bootstrap da distribuição comercial só encaminha para `init:cliente` quando Node.js, npm e Git
estão disponíveis. Nenhuma dessas ferramentas é instalada silenciosamente; quando falta alguma, o
launcher mostra os links oficiais e pede consentimento antes de abrir o navegador.

Python e pip continuam fora do núcleo e só são solicitados quando um projeto Python declarado os
exige.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Continuar sem Git em marketing | Instala o produto sem a rede de segurança que o manual promete ao iniciante. |
| Instalar tudo automaticamente | Exige privilégio de administrador, varia por sistema e altera globalmente a máquina sem contexto suficiente. |
| Exigir terminal antes do diagnóstico | Mantém o problema de ordem: quem não tem Node não consegue chegar ao script Node que explica a falta. |
| Exigir Python e pip sempre | O núcleo é Node; impor outra runtime aumenta suporte e superfície sem benefício para marketing ou aplicações Node. |

## Consequências

- Todo comprador começa com histórico local e capacidade de desfazer.
- O primeiro diagnóstico funciona com ferramentas nativas do sistema.
- A instalação pode parar até o comprador instalar Git, mesmo em um workspace só de marketing.
- O BaseOS passa a depender da disponibilidade dos instaladores oficiais de Node e Git.
- macOS/Linux recebem orientação, mas a instalação continua manual porque gerenciadores e políticas
  variam entre distribuições.

## Como sair daqui

Alterar os launchers para aceitar uma flag explícita de continuação sem Git e registrar no
`baseos.config.json` que o workspace opera sem histórico. O caminho é simples no código, mas exige
revisar manual, suporte e toda promessa de “desfazer”.

