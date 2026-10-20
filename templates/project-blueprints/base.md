# Especificação — {{PROJECT_NAME}}

- **Blueprint:** {{BLUEPRINT_LABEL}}
- **Natureza:** {{PROJECT_KIND}}
- **Aberto em:** {{DATE}}
- **Status:** descoberta

## Objetivo

{{OBJECTIVE}}

## Resultado mensurável

<!-- Métrica, condição e prazo que demonstram valor entregue. -->

## Atores e permissões

<!-- Quem usa, quem administra, quem aprova e o que cada papel pode fazer. -->

## Escopo

### Incluído

### Fora do escopo

## Regras do domínio

<!-- Regras que continuam verdadeiras independentemente de interface ou tecnologia. -->

## Dados, entidades e estados

<!-- Fonte de verdade, dados sensíveis, ciclo de vida e regras de retenção. -->

## Fluxos críticos

<!-- Caminho feliz, exceções, cancelamento, retomada e comportamento sem integração. -->

## Integrações e fronteiras de confiança

<!-- Sistemas externos, credenciais, limites, timeout, retry e comportamento degradado. -->

## Requisitos não funcionais

- **Segurança e privacidade:**
- **Acessibilidade:**
- **Desempenho:**
- **Disponibilidade e recuperação:**
- **Observabilidade:**

## Critérios de aceite

<!-- Cada item deve ser verificável por comando, inspeção objetiva ou fluxo demonstrável. -->

## Gates obrigatórios

- lint ou validação equivalente;
- typecheck quando a stack oferecer tipos estáticos;
- testes automatizados das regras críticas;
- build ou empacotamento reproduzível;
- fluxo ponta a ponta dos critérios de maior risco;
- auditoria de dependências quando houver lockfile (automática na stack Node; outras
  stacks declaram `commands.audit` no `baseos.config.json`).

## Segurança de lançamento

<!-- Percorrer templates/referencias/seguranca-app.md antes do primeiro deploy e registrar
     aqui o resultado: item que não se aplica fica ~~riscado~~ com o motivo; item crítico
     para este projeto sobe para os critérios de aceite. -->

## Decisões de arquitetura em aberto

<!-- Framework, banco, autenticação, hospedagem e integrações caras viram ADR antes do código. -->

## Plano de entrega e rollback

<!-- Marcos pequenos, migração, lançamento gradual, evidência e caminho de volta. -->
