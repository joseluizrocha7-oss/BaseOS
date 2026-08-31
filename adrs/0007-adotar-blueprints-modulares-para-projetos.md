# ADR 0007 — Adotar blueprints modulares para iniciar projetos

- **Data:** 2026-08-31
- **Status:** aceita
- **Decidido por:** proprietário do BaseOS, nesta conversa

## Contexto

O BaseOS já separa memória, specs, ADRs, aplicações e gates, mas o início de projeto ainda depende
de instruções genéricas e de dois templates técnicos. Um prompt completo de um produto específico
mostrou um bom nível de rigor, porém também mostrou o risco de transformar stack, canais e regras de
um domínio em padrão universal. Sites, SaaS, ERPs e automações compartilham um contrato de qualidade,
mas não compartilham a mesma arquitetura.

## Decisão

Adotar um núcleo comum de especificação e blueprints modulares por categoria de projeto. O núcleo
define as perguntas e provas obrigatórias; cada blueprint acrescenta apenas requisitos próprios do
domínio. A stack permanece aberta e decisões caras de reverter continuam registradas em ADR.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Um único prompt universal e extenso | Mistura requisitos, stack e operação; contamina projetos com decisões que não pertencem ao domínio. |
| Um template de código completo por categoria | Obriga framework e infraestrutura antes de compreender o problema. |
| Manter somente pastas vazias e instruções em prosa | Não oferece um caminho reproduzível nem permite verificar se o início do projeto ficou completo. |
| Criar uma capability para cada tipo de aplicação | Capability representa domínio de trabalho; SaaS e ERP são categorias de entrega dentro de engineering. |

## Consequências

- Projetos diferentes começam com o mesmo rigor sem herdar a mesma stack.
- A criação pode ser executada por pessoas ou agentes por meio de uma CLI determinística.
- O catálogo e os templates viram mais uma superfície versionada que o sync e o verificador precisam
  manter.
- Um blueprint não entrega arquitetura pronta; decisões de banco, autenticação e deploy ainda exigem
  descoberta e, quando caras, ADR.
- Categorias novas exigem entrada no catálogo, template próprio e teste.

## Como sair daqui

Remover o catálogo, a CLI e o campo opcional `projects[].blueprint`; projetos já criados continuam
válidos porque suas specs e seus diretórios são arquivos comuns. A reversão não exige migrar código
de aplicação.
