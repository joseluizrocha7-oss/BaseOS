# ADR 0010 — Adotar intake universal e blueprints opcionais

- **Data:** 2026-09-12
- **Status:** aceita
- **Decidido por:** proprietário do BaseOS

## Contexto

O BaseOS nasceu organizando clientes de marketing e depois ganhou blueprints de site, landing page,
SaaS, ERP e automação. Essa lista passou a parecer o limite do produto, embora a intenção seja usar
uma cópia do BaseOS para qualquer projeto — jogo, CRM, aplicativo, pesquisa, campanha ou uma categoria
que ainda não exista. A entrada também ficou fragmentada entre `init:cliente`, `/instalar`,
`/novo-projeto` e `/planejar`.

## Decisão

O BaseOS aceitará qualquer projeto por descrição livre; o `/instalar` será a entrada principal,
o intake e os gates serão compostos conforme o contexto, e tipos e blueprints serão aceleradores
opcionais, nunca limites do produto.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Manter cinco tipos oficiais | Faz novos domínios parecerem adaptações indevidas e obriga o usuário a classificar antes de explicar o problema. |
| Criar um blueprint para cada domínio | O catálogo cresceria sem limite e ainda falharia para projetos híbridos ou inéditos. |
| Escolher stack antes da descoberta | Tecnologia viraria premissa sem requisitos de usuários, plataforma, operação ou risco. |
| Manter `init:cliente` como etapa manual obrigatória | Contradiz a experiência prometida de copiar, renomear e começar por `/instalar`. |

## Consequências

- Projetos inéditos começam pelo mesmo caminho que projetos conhecidos.
- Blueprints existentes continuam economizando trabalho sem controlar o domínio permitido.
- O manifesto e os validadores precisam aceitar categorias futuras sem perder validação estrutural.
- A entrevista deixa de ser uma lista única e exige módulos mantidos por natureza de projeto.
- Automação total de stack não é prometida: ecossistemas sem adaptador declaram gates `custom`.
- A conversão limpa sacrifica o histórico Git do template no workspace novo; uma cópia de segurança
  local e ignorada é necessária para tornar a operação recuperável.

## Como sair daqui

É possível voltar a exigir blueprints alterando o schema e a CLI, mas workspaces V5 com tipos livres
precisariam ser migrados ou receber um blueprint equivalente. A descrição livre em `kind` deve ser
preservada mesmo nessa reversão para não perder contexto do projeto.

