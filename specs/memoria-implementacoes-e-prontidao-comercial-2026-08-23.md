# Memória das implementações e prontidão comercial — 2026-08-23

> Nota interna do produto BaseOS. Este arquivo existe para que alterações futuras partam do estado
> real alcançado nesta rodada, sem repetir o diagnóstico original. O `init:cliente` remove documentos
> internos de `specs/`, portanto esta memória não viaja para o workspace do comprador.

## Veredito atual

O BaseOS 2.5.0 está **tecnicamente pronto para distribuição comercial**. O ZIP foi gerado a partir
de árvore limpa, extraído em cópia temporária e aprovado nas jornadas automatizadas. A abertura das
vendas ainda depende apenas da operação externa do proprietário: confirmar checkout, entrega do
arquivo e canal oficial usado para distribuir atualizações.

## O que foi implementado nesta rodada

- Manifesto v2 com capabilities combináveis `marketing` e `engineering`.
- Lista `projects` para aplicações locais, automações e projetos externos.
- Schema do manifesto e registry cobrindo exatamente as 27 skills.
- Compatibilidade e migração dos campos legados `profile` e `repositorio`.
- App Adapter Node com descoberta dos gates `lint`, `typecheck`, `test`, `build` e `e2e`.
- CLI `engenharia:doctor` para inspeção e `engenharia:verify` para execução dos gates.
- Evidência JSON com comandos, exit codes, duração e saída resumida, sem uso de shell.
- Padrão de aplicações colocalizadas em `apps/<nome>`; projeto externo continua suportado.
- Integração das novas estruturas com `verificar`, `sincronizar`, `init:cliente`, README, manual,
  instruções dos agentes e skills operacionais.
- Política de publicação externa em duas camadas: aprovação explícita do conteúdo/canais na mesma
  conversa e `permissions.ask` para os scripts de Instagram e Facebook.
- Decisão de não alterar `~/.claude/settings.json` durante a instalação.
- Preflight técnico no `/instalar`: Node/npm e Git obrigatórios no fluxo comercial, e Python/pip
  somente para projetos Python.
- Launcher anterior ao Node: `INICIAR-BASEOS.cmd` no Windows e `INICIAR-BASEOS.sh` no macOS/Linux.
- Git obrigatório no fluxo comercial para que todo comprador tenha histórico e desfazer.
- Template `templates/app-node-base` validado com lint, teste e build reais, sem dependências.
- Empacotador autocertificado: extrai o ZIP e testa o conteúdo entregue, não só o repositório.
- Jornada descartável de comprador: preflight, `init:cliente`, criação do workspace e verificação.
- Documento de suporte e atualizações com canal, escopo, segurança e procedimento de sync.

## Evidências coletadas

- `npm test`: **83 testes aprovados, 0 falhas**.
- `npm run verificar`: **0 alertas de integridade**; sete pendências são os campos vazios esperados
  do template e os valores White Label de exemplo.
- Os testes de jornada do adapter cobrem doctor, gate verde, gate vermelho, evidência e propagação
  de exit code.
- `npm run empacotar`: `dist/BaseOS-v2.5.0.zip`, 101 arquivos e aproximadamente 179 KB.
- Smoke do ZIP: testes, verificador, bootstrap, `init:cliente` e verificador do cliente aprovados.
- O pacote não contém `.git`, permissões locais, backups, dados de cliente, roadmap, specs, ADRs,
  diagnósticos ou evidências internas.

## Pendências externas antes de abrir vendas

1. Confirmar qual checkout recebe o pagamento.
2. Confirmar onde o comprador recebe `BaseOS-v2.5.0.zip` e como recupera o download depois.
3. Confirmar qual canal oficial avisa sobre versões novas; o procedimento técnico de atualização já
   está documentado em `SUPORTE-E-ATUALIZACOES.md`.
4. Se a oferta prometer prazo de suporte, escrever o SLA no checkout ou contrato. O produto já
   informa o canal `contato@rochadigitalstudio.com.br`, mas não inventa prazo de resposta.

A publicação Meta continua condicional a adaptadores e credenciais configurados. A promessa correta
é geração + aprovação + checkpoint seguro; não integração turnkey sem configuração.

## Instalação para iniciantes — resolvido na 2.5.0

O problema de ordem foi removido. O comprador começa por um launcher que usa PowerShell nativo no
Windows ou shell no macOS/Linux, antes de depender do Node. Ele diagnostica Node.js, npm e Git,
mostra fontes oficiais e não instala nem abre páginas sem consentimento.

Python/pip permanecem fora do bootstrap padrão e só aparecem para um projeto Python real.

## Critério para mudar o status para pronto

O lado técnico está verde. Considerar a venda pública aberta quando checkout, entrega e canal de
atualização externos estiverem confirmados pelo dono do produto. Esses itens não podem ser deduzidos
nem configurados apenas a partir deste repositório.
