# Complemento — Automação

## Disparo e contrato

- evento ou agenda que inicia o fluxo;
- formato, origem, validação e versão da entrada;
- resultado esperado e consumidor da saída.

## Confiabilidade

- idempotência e chave de deduplicação;
- timeout, retry com limite, backoff e fila de exceções;
- retomada após reinício e tratamento de execução parcial.

## Limites de autonomia

- ações permitidas sem confirmação;
- ações externas, financeiras ou destrutivas que exigem aprovação;
- botão de pausa, limite de custo/volume e escalonamento humano.

## Operação

- log estruturado sem segredos;
- métricas, alertas e correlação por execução;
- dry-run, ambiente de teste e procedimento de reprocessamento.
