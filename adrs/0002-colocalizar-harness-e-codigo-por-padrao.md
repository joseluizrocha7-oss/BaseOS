# ADR 0002 — Colocalizar harness e código por padrão

- **Data:** 2026-08-23
- **Status:** aceita
- **Decidido por:** dono do BaseOS, a partir do diagnóstico técnico aprovado

## Contexto

O modelo anterior guardava specs e decisões no BaseOS e apontava para código fora do workspace.
Isso impede agentes com sandbox de ler o diff e executar testes, e o verificador só consegue provar
que o caminho existe — não que documentação e implementação continuam coerentes.

## Decisão

O padrão para novos projetos de software será um caminho local relativo ao workspace, como `.` ou
`apps/<nome>`. Caminhos absolutos e URLs continuam suportados como modo avançado e compatibilidade.

Cada projeto declara gates executáveis. O BaseOS registra comando, resultado, duração e horário como
evidência, sem executar instalação de dependências automaticamente.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Manter código sempre externo | Separa memória de execução e falha em ambientes com raiz única |
| Copiar o código para dentro do BaseOS | Cria duas fontes de verdade e risco de divergência |
| Git submodule obrigatório | Aumenta atrito para usuários leigos e não resolve repositórios ainda sem Git |

## Consequências

- O harness consegue inspecionar a stack e rodar gates no mesmo workspace.
- Projetos externos exigem permissão explícita do ambiente e podem continuar apenas informativos.
- Um workspace pode conter mais de um projeto, portanto o manifesto passa a usar uma lista `projects`.
- O BaseOS não instala dependências durante verificação; preparar ambiente continua sendo ação explícita.

## Como sair daqui

Configurar `projects[].root` com caminho absoluto ou URL. O adapter mantém esse modo, mas reporta quando
não consegue executar gates localmente.

