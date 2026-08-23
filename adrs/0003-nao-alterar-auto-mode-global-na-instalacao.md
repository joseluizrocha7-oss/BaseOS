# ADR 0003 — Não alterar o auto mode global na instalação

- **Data:** 2026-08-23
- **Status:** aceita
- **Decidido por:** dono do BaseOS, após revisão das fronteiras do auto mode

## Contexto

O classificador do auto mode aceita regras semânticas em linguagem natural, mas não lê o bloco
`autoMode` dos arquivos de configuração do projeto. Regras pessoais vivem em
`~/.claude/settings.json` e afetam todos os projetos da máquina. Fazer `init:cliente` editar esse
arquivo ampliaria silenciosamente o alcance da instalação para fora do workspace.

O BaseOS precisa proteger ações externas em nome do cliente, especialmente publicação em redes
sociais, sem assumir controle sobre a configuração pessoal ou corporativa do operador.

## Decisão

O `init:cliente` nunca escreve configurações globais do Claude Code. A política semântica de
publicação fica no `CLAUDE.md`/`AGENTS.md` do projeto e no procedimento `/aprovar-post`. Os comandos
automatizados de publicação ficam em `permissions.ask` no `.claude/settings.json`, criando um
checkpoint local que continua ativo no auto mode.

Configurações pessoais ou gerenciadas de `autoMode` poderão ser oferecidas depois como opção
explícita, com prévia, crítica e consentimento separado; nunca como efeito colateral da instalação.

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Escrever `soft_deny` no arquivo global durante o init | Afeta projetos que não pertencem ao BaseOS e mistura instalação com política pessoal |
| Colocar `autoMode` em `.claude/settings.json` | O classificador ignora esse bloco no escopo do projeto |
| Depender apenas da confirmação textual da skill | Não cria uma segunda barreira no momento em que o comando externo é executado |

## Consequências

- O ZIP continua autocontido e não modifica estado fora da pasta sem consentimento específico.
- A proteção local combina instrução semântica e prompt obrigatório no comando de publicação.
- A política acompanha cada cliente e pode ser auditada no repositório.
- Uma organização que queira garantia centralizada ainda precisa usar managed settings.

## Como sair daqui

Remover os checkpoints locais e adotar managed settings quando o BaseOS passar a ser distribuído
por uma organização que controle formalmente as máquinas e as políticas de todos os operadores.

