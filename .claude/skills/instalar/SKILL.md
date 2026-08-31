---
name: instalar
description: >
  Configura um workspace recém-copiado para um cliente específico — entrevista de descoberta
  e preenchimento de toda a memória, identidade e stack. Dispare com "/instalar",
  "vamos configurar esse cliente", "começar do zero aqui", logo após copiar o BaseOS.
---

# /instalar — Configuração inicial do cliente

Primeiro comando de um workspace novo. Conduzir como conversa, não como formulário:
uma pergunta de cada vez, ouvindo a resposta antes da próxima. O que sair daqui é a base
de tudo que o sistema vai produzir depois.

---

## Fase 0 — Proteções e parâmetros

### 0.1 — Preflight do computador

Antes de ler ou alterar o workspace, conferir as ferramentas uma por vez:

```bash
node --version
npm --version
git --version
```

Classificar o resultado sem jargão:

- **Node.js LTS + npm — obrigatórios para o núcleo.** Sem eles, os scripts `init:cliente`,
  `verificar`, `sincronizar`, `engenharia` e `empacotar` não funcionam. Se estiverem ausentes,
  interromper e orientar a instalação pelo site oficial `https://nodejs.org`, pedir para reabrir
  o terminal e então rodar `npm run init:cliente`. Não fingir que o `/instalar` consegue reparar
  isso: ele próprio acontece depois do bootstrap.
- **Git — obrigatório na instalação comercial.** É o que cria histórico, desfazer, diff, branches
  e rastreabilidade. O núcleo até executa sem Git, mas não iniciar um workspace de comprador sem a
  rede de segurança prometida pelo produto. Parar e orientar `https://git-scm.com/downloads`.
- **Python e pip — condicionais, nunca requisito do BaseOS Core.** Só conferir `python --version`
  (ou `py --version` no Windows) e `python -m pip --version` quando um projeto declarado usar Python,
  por exemplo com `pyproject.toml`, `requirements.txt` ou arquivos `.py`. Projeto Node não precisa
  instalar Python ou pip.
- **Assistente de IA — obrigatório, fornecedor livre.** Confirmar que a pessoa já está operando por
  Claude Code, Codex, Gemini CLI, Antigravity ou outro agente compatível. Não exigir Claude Code se
  outro agente já executa o BaseOS.

Nunca instalar ferramenta global silenciosamente. Pode oferecer o comando apropriado ao sistema
operacional, mas só executar depois de mostrar o que será instalado e receber autorização explícita.
Registrar em `_memoria/stack.md` as ferramentas relevantes, versões detectadas e qualquer requisito
ausente aceito pelo usuário.

### 0.2 — Estado do workspace

Conferir se o `npm run init:cliente` já rodou: `baseos.config.json` deve ter
`"role": "client"`. Ainda estando como `template`, avisar e parar:

> "Essa pasta ainda é a cópia-modelo. No Windows, execute `INICIAR-BASEOS.cmd`; no macOS/Linux,
> rode `sh INICIAR-BASEOS.sh`. O launcher confere Node, npm e Git antes de preparar a pasta."

Havendo histórico (`git rev-parse --is-inside-work-tree`), confirmar que a proteção
está ativa; não havendo, parar e corrigir a inicialização antes da entrevista.

```bash
git config core.hooksPath .githooks 2>/dev/null
```

Ler `baseos.config.json`. Se `nomeAgencia` ou `suporteEmail` estiverem vazios, esta é a primeira
instalação — perguntar os dados da agência e preencher antes de seguir. `repositorioTemplate` é
opcional e só deve ser preenchido quando o operador tiver um canal Git próprio para atualizações;
nunca inventar nem presumir uma conta. Esses valores valem para todos os clientes futuros.

Perguntar quais capabilities estarão ativas: `marketing`, `engineering` ou ambas. Gravar em
`capabilities`. `profile` é legado e não governa mais o verificador.

Havendo engineering, perguntar onde está o código. Para aplicação nova, preferir caminho relativo
`apps/<nome>` no mesmo workspace; para produto existente, aceitar caminho absoluto ou URL. Registrar
cada um em `projects` com `id`, `type`, `root` e comandos customizados apenas quando a detecção não bastar.

---

## Fase 1 — Verificar o estado

Conferir se `_memoria/empresa.md`, `mercado.md`, `preferencias.md` e `estrategia.md` já têm
conteúdo real.

Havendo conteúdo, perguntar antes de tocar em qualquer coisa:

> "Encontrei memória preenchida aqui. Recomeço do zero ou completo o que está faltando?"

Estando tudo em branco, seguir direto.

Conferir também se `_memoria/pendentes.md` existe. Se faltar, criar a partir do template. Se já
existir, preservar integralmente: a entrevista inicial não aprova nem apaga entradas anteriores.

---

## Fase 2 — Descoberta

### O negócio

1. Qual o nome do negócio?
2. Se o dono explicasse pro vizinho o que ele faz, o que diria?
3. O que ele vende, na prática?
4. Quem compra — e qual problema essa pessoa está tentando resolver?
5. Atende que região?

### O mercado

6. Quem disputa o mesmo cliente?
7. Por que alguém escolheria esse negócio e não o concorrente?
8. Tem alguma oportunidade evidente que ninguém no setor está pegando?

### A voz

9. Cola aqui algo real e recente que o negócio escreveu — legenda, mensagem, email.
10. O que te incomoda na comunicação dos concorrentes?

### O momento

11. O que está travando o crescimento hoje?
12. Nos próximos 30 a 60 dias, o que precisa acontecer?

### Marca e presença digital

13. Existe identidade visual definida? Cor principal, cor de apoio, fontes.
14. Tem logo? Colocar em `identidade/logo.png` ou `.svg`.
15. Tem site ou landing page — ou vai precisar? Quantos?

### Ferramentas

16. O que já é usado hoje: anúncios, CRM, disparo de email, automação?
17. Onde o site está hospedado, ou onde vai ficar?

---

## Fase 3 — Preencher

Distribuir o que foi levantado:

| Arquivo | O que entra |
|---|---|
| `_memoria/empresa.md` | Respostas 1 a 5 |
| `_memoria/mercado.md` | Respostas 6 a 8 |
| `_memoria/preferencias.md` | Respostas 9 e 10 — a voz sai do exemplo real, não de adjetivo genérico |
| `_memoria/estrategia.md` | Respostas 11 e 12 |
| `_memoria/stack.md` | Respostas 16 e 17 |
| `identidade/design-guide.md` | Respostas 13 e 14 |

`_memoria/decisoes.md` nasce vazio de propósito — vai sendo alimentado pelo `/reuniao`
conforme decisões forem tomadas.

`_memoria/pendentes.md` também não recebe respostas da entrevista. É uma quarentena operacional,
não uma fonte de verdade; só os comandos `memoria aprovar` e `memoria rejeitar` decidem entradas.

Sobre a identidade: preencher mesmo quando o cliente não tiver nada definido. Propor um
padrão sóbrio e registrar que está pendente de validação. Skill visual sem direção produz
peça que não se aprova.

Havendo sites a fazer (resposta 15), criar as pastas em `sites/`, copiando
`templates/site-base/` como ponto de partida de cada uma. Explicar que cada subpasta vira
um projeto independente no Cloudflare Pages, apontando só para ela.

---

## Fase 4 — Conferir

Rodar a skill `/verificar`. Todos os arquivos de memória devem passar. Sobrando alerta,
resolver antes de seguir — arquivo que ficou pela metade vira resposta ruim daqui a um mês.

---

## Fase 5 — Guardar o que foi levantado

O `init:cliente` já criou o histórico local, então basta gravar a entrevista:
rodar o `/salvar`.

Cópia na nuvem é opcional e **não se configura aqui**. Mencionar uma vez, sem insistir:

> "Isso tudo fica no seu computador. Quando quiser uma cópia na nuvem — útil se o
> notebook morrer, ou se outra pessoa for mexer no cliente — é só pedir."

Querendo na hora, o `/salvar` conduz. Não querendo, o assunto morre aqui: a memória
está gravada e o workspace funciona por completo sem isso.

---

## Fase 6 — Primeiro passo

Fechar apontando o caminho, não com mensagem de boas-vindas:

> "Pronto. A partir daqui, começa cada sessão com `/abrir` — eu carrego tudo isso antes da
> primeira resposta. Pelo que você contou, o que mais pesa agora é <prioridade da resposta 12>.
> Começamos por aí?"

---

## Regras

- Resposta vaga se registra como veio; inventar detalhe é pior que deixar impreciso
- A entrevista inteira cabe em 15 minutos — percebendo dispersão, registrar o que houver e seguir
- Nenhum arquivo termina com texto de instrução dentro ("preencher depois", "a definir pelo /instalar")
- Requisito ausente nunca vira instalação global automática; detectar, explicar e pedir consentimento
- Não acrescentar perguntas fora do roteiro sem motivo claro
- Encerrar sempre com uma próxima ação concreta, nunca com "estou à disposição"
