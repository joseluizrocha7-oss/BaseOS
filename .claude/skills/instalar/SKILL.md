---
name: instalar
description: >
  Transforma uma cópia limpa do BaseOS em workspace de qualquer projeto — jogo, SaaS,
  CRM, campanha, site, pesquisa, automação ou combinação inédita. É a entrada única após
  copiar e renomear a pasta.
---

# /instalar — Intake universal do BaseOS

O usuário não precisa conhecer `init:cliente`, manifesto, capability ou blueprint. Conduza uma
conversa, uma pergunta por vez. Tipo conhecido acelera; descrição livre sempre funciona.

## Fase 0 — Preflight do computador

Confira sem instalar:

```bash
node --version
npm --version
git --version
```

- **Node.js LTS + npm — obrigatórios para o núcleo.** Executam bootstrap, verificadores e sync;
  isso não significa que o projeto usará Node. Ausentes, explique como instalar pelo site oficial,
  peça para reabrir o terminal e retome o próprio `/instalar`.
- **Git — obrigatório.** Ausente, oriente a instalação e retome o `/instalar`.
- **Python e pip — condicionais, nunca requisito do BaseOS Core.** .NET, Java, Go, Rust, PHP,
  engines de jogo e outras ferramentas também são condicionais.
- **Assistente — fornecedor livre.** Claude Code, Codex, Gemini ou agente compatível.

Nunca instalar ferramenta global silenciosamente. Detectar, explicar finalidade, versão/origem e
impacto; executar somente depois de autorização explícita.

## Fase 1 — Começar pelo projeto

Primeira pergunta, exatamente:

> O que você quer criar ou realizar?

Aceite resposta livre. ERP, jogo, SaaS, CRM, aplicativo, campanha, conteúdo, pesquisa e automação
são exemplos, não opções fechadas. Depois pergunte:

1. Qual nome curto identifica este workspace?
2. Quem usa ou recebe o resultado?
3. Que resultado verificável significa que deu certo?
4. O que já existe e precisa ser preservado ou integrado?
5. Quais restrições de prazo, orçamento, plataforma, operação ou regulação importam?

Com essas respostas, proponha `marketing`, `engineering` ou ambas e confirme. A capability escolhe
procedimentos e verificações; não limita o tipo de projeto.

## Fase 2 — Converter a cópia automaticamente

Leia `baseos.config.json`. Se `role` for `template`, explique em uma frase que o bootstrap começa
um histórico local limpo, remove documentos internos e remotos do modelo e preserva templates,
scripts e instruções do BaseOS. Confirmada a cópia, execute o bootstrap automaticamente:

```bash
npm run init:workspace -- --nome "<nome>" --role <client|product> --descricao "<descrição livre>"
```

Use `product` quando o resultado principal é um artefato/produto construído; use `client` quando
o workspace acompanha continuamente um negócio, marca ou operação. Projetos híbridos podem usar
qualquer role e ambas as capabilities. Nunca obrigue o usuário a rodar outro comando antes de
continuar a entrevista.

Se `role` já for `client` ou `product`, preserve história, remotos, documentos e memória. Confirme
`git config core.hooksPath .githooks`.

## Fase 3 — Descoberta modular

Pergunte apenas o que muda a solução. Acrescente módulos conforme a resposta inicial:

### Engenharia

- fluxos principais, erros, cancelamento e retomada;
- plataforma, dispositivos, volume, concorrência e latência;
- dados, permissões, privacidade, integrações e fronteiras de confiança;
- distribuição/deploy, observabilidade, backup e rollback;
- stack existente, restrições da equipe e critérios de aceite.

Para jogos, adapte para engine, plataformas, gameplay, arte, áudio, multiplayer e performance. Para
CRM/SaaS, adapte para usuários, organizações, funil, permissões, cobrança e integrações. Para outro
domínio, derive perguntas equivalentes sem forçar um desses modelos.

### Marketing

- oferta, público, jornada, concorrência e prova disponível;
- voz, identidade, canais, orçamento, prazo e aprovação;
- conversão, atribuição, métricas e rotina de otimização;
- ferramentas atuais e restrições de publicação;
- o que o negócio pode provar hoje, com a fonte (número, documento, URL);
- o que ele gostaria de afirmar mas ainda não tem prova — registrar os dois em
  `_memoria/alegacoes.md` (comprovadas e a comprovar), nunca deduzir a prova por conta própria.

### Híbrido

Defina primeiro o resultado principal. Separe produto e aquisição em frentes conectadas, com
critérios próprios e uma única fonte de contexto.

## Fase 4 — Propor stack depois dos requisitos

Somente agora apresente alternativas. Separe:

- ferramentas do núcleo BaseOS;
- ferramentas já presentes no computador/projeto;
- ferramentas recomendadas para esta entrega;
- opcionais que melhoram conforto, mas não são requisito.

Justifique cada escolha com requisito levantado. Decisão cara vira `/adr`. Se uma stack não tiver
detecção nativa, declare comandos seguros em `projects[].commands` e gates em
`validation.requiredGates` com profile `custom`.

Caveman não é padrão: ele altera a forma de comunicação, não a capacidade do projeto. Só oferecer
como modo compacto opcional quando o usuário pedir concisão persistente; instalar apenas com
consentimento e sem escrever regras globais ou no repositório silenciosamente.

## Fase 5 — Materializar

Preencha `_memoria/projeto.md` para todo workspace. Preencha os demais arquivos somente quando
aplicáveis:

| Arquivo | Conteúdo |
|---|---|
| `_memoria/projeto.md` | natureza, público/usuários, resultado, estado atual, restrições e riscos |
| `_memoria/empresa.md` | negócio e compradores quando houver organização/cliente |
| `_memoria/mercado.md` | concorrência e contexto de mercado quando relevantes |
| `_memoria/preferencias.md` | comunicação, colaboração e restrições de formato |
| `_memoria/estrategia.md` | objetivo, prazo, prioridade e definição de sucesso |
| `_memoria/stack.md` | ferramentas detectadas, escolhidas e pendentes |
| `_memoria/alegacoes.md` | comprovadas (com fonte) e a comprovar, quando houver capability `marketing` |
| `identidade/design-guide.md` | identidade visual quando a entrega tiver interface ou comunicação |

Crie a frente principal sem blueprint quando nenhum acelerador se encaixar:

```bash
npm run projeto -- criar --nome <slug> --natureza "<descrição>" --objetivo "<resultado>"
```

Use `--tipo site|landing-page|saas|erp|automation` apenas quando o complemento economizar trabalho.
Depois complete a spec e registre ADRs antes de instalar stack ou implementar.

## Fase 6 — Conferir e guardar

Execute `/verificar`; com engenharia, rode `npm run engenharia:doctor` e os gates disponíveis.
Corrija alertas antes de salvar. `/salvar` cria o primeiro commit revisado. Cópia na nuvem é opcional
e nunca presume GitHub, conta, organização ou URL.

Feche com a prioridade concreta extraída da entrevista e uma próxima ação.

## Regras

- Uma pergunta por vez; entrevista completa em até 15 minutos, salvo domínio de alto risco.
- Não inventar requisito, stack, identidade ou conta.
- Blueprint nunca é obrigatório.
- Ferramenta é proposta depois dos requisitos e instalada somente com autorização.
- Ação externa em nome da marca mantém aprovação específica de conteúdo e canal.
