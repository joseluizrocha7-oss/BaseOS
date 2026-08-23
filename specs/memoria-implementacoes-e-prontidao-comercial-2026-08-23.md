# Memória das implementações e prontidão comercial — 2026-08-23

> Nota interna do produto BaseOS. Este arquivo existe para que alterações futuras partam do estado
> real alcançado nesta rodada, sem repetir o diagnóstico original. O `init:cliente` remove documentos
> internos de `specs/`, portanto esta memória não viaja para o workspace do comprador.

## Veredito atual

O BaseOS está em estado de **release candidate para beta assistido**, mas **ainda não está pronto
para comercialização aberta**. O núcleo passou nos testes e na verificação de integridade, porém o
artefato comercial ainda não pode ser gerado: `npm run empacotar` bloqueia corretamente porque as
implementações desta rodada ainda não foram commitadas nem fechadas em uma release.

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
- Preflight técnico no `/instalar`: Node/npm obrigatórios, Git recomendado ou obrigatório conforme
  capability, e Python/pip somente para projetos Python.

## Evidências coletadas

- `npm test`: **71 testes aprovados, 0 falhas**.
- `npm run verificar`: **0 alertas de integridade**; sete pendências são os campos vazios esperados
  do template e os valores White Label de exemplo.
- Os testes de jornada do adapter cobrem doctor, gate verde, gate vermelho, evidência e propagação
  de exit code.
- `npm run empacotar`: bloqueio correto por árvore Git suja; nenhum ZIP desatualizado foi produzido.

## Bloqueadores antes de vender publicamente

1. Revisar o diff completo e consolidar as alterações em commit.
2. Decidir e aplicar a próxima versão; hoje manifesto e pacote ainda anunciam `2.4.0`.
3. Executar `/release`, gerar changelog, critérios de rollback e ZIP pelo empacotador.
4. Extrair o ZIP em pasta limpa e testar a jornada de comprador: abrir manual, preparar ferramenta,
   `npm run init:cliente`, `/instalar`, `/abrir`, `/verificar` e atualização por sync.
5. Validar o engineering harness com uma aplicação Node representativa fora das fixtures de teste.
6. Manter a promessa de marketing precisa: geração e aprovação estão prontas; publicação Meta é
   condicional aos adaptadores e credenciais, não uma integração turnkey do template atual.
7. Confirmar fora do repositório checkout, entrega, política de suporte e canal de atualização. A
   licença comercial existe, mas esses quatro itens não têm evidência neste workspace.

## Bloqueador específico para iniciantes

O `/instalar` agora diagnostica Node, npm, Git e dependências condicionais. Isso melhora a orientação,
mas não elimina o problema de ordem: `npm run init:cliente` exige Node antes que o usuário consiga
chegar ao `/instalar`. Para uma experiência realmente “começar do zero”, criar um bootstrap anterior
ao Node — por exemplo um launcher Windows e um script macOS/Linux — que faça preflight, explique o
que falta e só instale ferramentas globais com consentimento explícito.

Python/pip não devem entrar no bootstrap padrão. Só aparecem quando a capability engineering aponta
para um projeto Python.

## Critério para mudar o status para pronto

Considerar pronto para comercialização aberta somente quando todos os bloqueadores 1–5 estiverem
verdes e os itens comerciais do bloqueador 7 estiverem confirmados pelo dono do produto. Até lá, o
uso adequado é beta assistido com poucos compradores e acompanhamento próximo da instalação.
