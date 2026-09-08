# Referência técnica — Memória episódica opcional (ai-memory)

Integração **opcional e desligada por padrão** do [ai-memory](https://github.com/akitaonrails/ai-memory)
como camada de memória de sessão, decidida no ADR 0009. Ela resolve um problema que o
`_memoria/` não cobre por design: o que aconteceu **dentro das sessões** — o que falhou,
o que ficou aberto, por onde o trabalho passou — pesquisável entre harnesses e máquinas.

As duas camadas não competem:

| Camada | Guarda | Portão |
|---|---|---|
| `_memoria/*.md` (BaseOS) | Fatos curados do negócio: quem é o cliente, decisões, voz | Aprovação humana via quarentena |
| ai-memory (opcional) | Memória episódica de sessão: observações, resumos, handoffs | Captura automática, local |

## A regra que não se negocia

**Nada migra do ai-memory para `_memoria/` sem passar pela quarentena.** Um achado da
memória episódica que mereça virar fato do cliente entra por
`npm run memoria -- propor --destino <arquivo> --texto "..." --fonte "ai-memory"` e
aguarda `aprovar`. A fronteira sanitiza segredo e limita tamanho; captura automática
direto na memória autoritativa foi rejeitada no ADR 0005 e segue rejeitada — texto de
transcript é conteúdo não confiável até aprovação.

## Quando vale ligar

- Mais de um harness ou máquina no mesmo cliente e o custo de recontar contexto virou real.
- Sessões longas de engenharia em `apps/` onde o "onde paramos, o que falhou" se perde.

Um operador, uma máquina, trabalho de marketing curto: `tarefas.md` + `/abrir` já cobrem.
Não ligar por completude.

## Instalação (pinada, sempre)

Requisitos: Rust (cargo) para compilar, ou pacote da distribuição quando houver. Pinar
**sempre** em tag ou commit — o projeto é jovem e o contrato dos hooks pode mudar:

```bash
git clone https://github.com/akitaonrails/ai-memory
cd ai-memory && git checkout <tag-ou-commit-escolhido>
cargo build --release
```

Registrar em `_memoria/stack.md` a tag/commit usado e o diretório de dados escolhido.
O servidor funciona sem chave de LLM (captura, busca e handoff são "zero LLM calls");
consolidação com resumo por LLM é opcional e, se ligada, usa chave própria — nunca a do
cliente sem registro em `stack.md`.

## Ligando num workspace

1. Subir o servidor com diretório de dados **fora do workspace do cliente** (o transcript
   bruto não deve entrar no git do cliente): por exemplo `~/.ai-memory/<cliente>/`.
2. Configurar o MCP no harness (`.mcp.json` na raiz do workspace) apontando para o
   servidor, e os lifecycle hooks de captura conforme `hooks/` do projeto para o harness
   em uso (matriz de suporte em `docs/support-matrix.md` do repositório).
3. Rodar `npm run seguranca` depois de editar `.mcp.json` — servidor MCP é superfície
   auditada pelo scanner.
4. Conferir a sanitização deles na fronteira de captura (`[capture] ignore_paths` no
   `.ai-memory.toml`): no mínimo `.env*`, `dados/` e `_memoria/pendentes.md`.

## O que não fazer

- Não versionar o diretório de dados do ai-memory no git do cliente.
- Não apontar dois clientes para o mesmo diretório de dados — memória episódica também é
  dado de cliente, e mistura é vazamento entre contas.
- Não adotar as camadas de decaimento/busca vetorial como requisito do BaseOS — segue
  sendo o descarte do ADR 0006, com gatilho de reconsideração próprio.
