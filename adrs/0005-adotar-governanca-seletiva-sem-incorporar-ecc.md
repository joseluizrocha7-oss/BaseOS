# ADR 0005 — Adotar governança seletiva sem incorporar o ECC

- **Data:** 2026-08-23
- **Status:** aceita
- **Decidido por:** proprietário do BaseOS, com implementação Codex

## Contexto

O repositório ECC reúne padrões úteis para engenharia assistida por agentes, mas foi desenhado como
um conjunto amplo e opinativo. O BaseOS já possui arquitetura própria, memória por cliente,
capabilities de marketing e engenharia, instalação comercial e suporte a mais de um harness.
Incorporar o repositório inteiro aumentaria superfície, contexto e manutenção sem provar valor para
o público iniciante.

Três problemas, porém, são diretamente relevantes ao produto: configurações de agentes podem
conter permissões ou segredos perigosos; aprendizados inferidos podem contaminar a memória do
cliente; e instruções acumuladas podem consumir contexto sem que o operador perceba.

## Decisão

O BaseOS implementará nativamente apenas três capacidades conceituais:

1. scanner de segurança somente leitura para configurações, skills, regras, hooks e MCPs;
2. fila de memória pendente, tratada como conteúdo não confiável até aprovação explícita;
3. relatório estimado de orçamento de contexto por harness.

A implementação será escrita para a arquitetura do BaseOS, sem dependência de runtime do ECC e sem
copiar seu código. Alertas de alta confiança poderão bloquear verificação ou empacotamento; sinais
heurísticos serão avisos. A fila nunca será promovida automaticamente. Nenhuma ferramenta alterará
configurações globais do comprador.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Incorporar o ECC inteiro | Duplica orquestração, instruções e manutenção; aumenta a curva de aprendizado do comprador. |
| Instalar o ECC como dependência | Acopla disponibilidade, versões e experiência comercial a outro projeto. |
| Scanner com correção automática | Uma heurística poderia remover permissão ou integração intencional sem contexto humano. |
| Salvar todo aprendizado diretamente | Um texto malicioso ou uma inferência errada poderia virar instrução persistente. |
| Usar um limite único de contexto total | Confunde arquivos sob demanda com instruções realmente carregadas por cada harness. |

## Consequências

- O BaseOS ganha proteção específica para seu modelo de memória e distribuição.
- Resultados continuam explicáveis e auditáveis por usuários iniciantes.
- A fila cria uma pequena tarefa de revisão humana antes de consolidar aprendizados.
- O scanner pode produzir falsos positivos; por isso avisos não bloqueiam automaticamente.
- A estimativa de tokens é aproximada e deve ser usada para tendência e comparação.
- Novas superfícies de configuração precisarão ser adicionadas deliberadamente ao scanner.

## Como sair daqui

Remover os três scripts, a integração no verificador e a fila pendente. Memórias já aprovadas são
texto normal e permanecem válidas; entradas ainda pendentes podem ser arquivadas. Como não há
dependência externa nem alteração global, a reversão é local ao workspace.
