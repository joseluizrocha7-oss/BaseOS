# ADR 0001 — Usar núcleo estável e capabilities combináveis

- **Data:** 2026-08-23
- **Status:** aceita
- **Decidido por:** dono do BaseOS, a partir do diagnóstico técnico aprovado

## Contexto

O BaseOS atende marketing e produto digital, mas `profile` não altera o comportamento de forma
consistente. A instalação diz que o perfil governa o verificador, enquanto o código ignora o campo.
Ao mesmo tempo, instalar tudo sempre simplifica índices, mas aumenta contexto irrelevante e impede
que dependências específicas sejam declaradas.

## Decisão

Manter um núcleo obrigatório e representar domínios de trabalho como capabilities combináveis:
`marketing` e `engineering`. Um workspace pode ativar uma ou ambas.

As capabilities vivem no manifesto e têm um registry versionado que declara quais skills pertencem
a cada domínio. `profile` permanece apenas para migração de workspaces antigos.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Um perfil exclusivo por workspace | Não representa agências que desenvolvem e divulgam o mesmo produto |
| Instalar todas as skills sem declarar domínio | Mantém o estado atual: manifesto sem consequência e dependências invisíveis |
| Um plugin separado por skill | Fragmenta distribuição, atualização e verificação antes de haver escala que justifique |

## Consequências

- O verificador passa a validar capabilities e registry.
- O índice pode ser gerado por domínio numa etapa posterior sem mudar novamente o manifesto.
- Workspaces antigos continuam válidos por migração de `profile`.
- Durante a transição, todas as skills continuam fisicamente instaladas; capability ainda não reduz o ZIP.
- Há mais uma fonte estruturada (`baseos.registry.json`) que precisa ter schema e testes.

## Como sair daqui

Remover `capabilities` e o registry, restaurar `profile` como campo operacional e manter todas as
skills sempre ativas. A migração é barata enquanto a instalação física ainda não for seletiva.

