# Especificação · CRM ABR operacional completo

**Data:** 2026-08-26  
**Repositório:** `../CRM ABR`  
**Status:** aprovado pelo pedido do usuário para corrigir todo o diagnóstico, revisar e testar

## Objetivo

Transformar o CRM ABR de um painel com cadastro e Kanban em ferramenta operacional completa
para a rotina da corretora, sem mudar as decisões de arquitetura do ADR 0001. O sistema deve
permitir receber, distribuir, qualificar, acompanhar, implantar e renovar uma venda dentro do
próprio CRM, com rastreabilidade, acessibilidade e verificação automatizada.

## Decisões preservadas

- Next.js 15, React 19, Drizzle, Neon e Better Auth.
- Autorização na DAL, com corretora e carteira derivadas da sessão.
- Nenhum conteúdo clínico no CRM. DPS guarda somente estado e data.
- Conteúdo do usuário validado no servidor com Zod.
- Leads de corretor permanecem isolados por `corretorId`; gestor enxerga a corretora.
- Expurgo anonimiza dados vencidos e preserva apenas o mínimo necessário para prova e métricas.
- Nenhum deploy ou alteração de variável de produção faz parte desta entrega.

## Componentes e arquivos afetados

- `package.json`, `vercel.json`
- `tests/**/*.test.ts`
- `src/lib/crm-rules.ts`, `src/lib/funil.ts`, `src/lib/dal.ts`
- `src/app/actions/leads.ts`, `post-sales.ts`, `privacidade.ts`
- `src/app/api/cron/expurgo/route.ts`
- `src/app/(app)/leads/**`, `pipeline/**`, `painel/page.tsx`
- `src/app/(app)/financeiro/page.tsx`, `renovacoes/page.tsx`
- `src/app/(app)/privacidade/page.tsx`, `src/components/Sidebar.tsx`
- `src/app/globals.css`, `src/app/layout.tsx`
- estados globais `loading.tsx`, `error.tsx`, `not-found.tsx`
- `src/db/schema.ts` e migração Drizzle quando necessária para integridade

## Critérios de aceite

1. Um lead em `fechado_ganho` consegue iniciar implantação sem desaparecer do quadro.
2. Avanços críticos de etapa são recusados no servidor quando faltam dados mínimos.
3. O gestor enxerga leads sem responsável e consegue atribuí-los a um corretor ativo.
4. A lista de leads oferece busca e filtros por etapa, responsável, origem e follow-up vencido.
5. O detalhe permite editar contato, responsável, próxima ação, qualificação, cotação,
   proposta, implantação e pós-venda.
6. Beneficiários e checklist de documentos possuem criação, atualização e exclusão controlada.
7. Formulários críticos exibem estado pendente, sucesso e erro, preservando os dados digitados.
8. Comissões aceitam valor efetivamente pago, estorno e cancelamento, com confirmação.
9. Renovações calculam a próxima ocorrência anual e nunca listam toda data histórica como futura.
10. Existe painel gerencial para solicitações do titular e execução auditável do expurgo.
11. O endpoint de expurgo exige segredo, opera em lote limitado e não anonimiza contrato vigente.
12. Navegação, modais e mudança de etapa são operáveis por teclado e possuem nomes acessíveis.
13. Tabelas não cortam conteúdo no celular; controles têm alvo mínimo e texto legível.
14. A identidade usa grafite, amarelo e tipografia Sora/Inter, sem importação duplicada de fonte.
15. Há estados locais para carregamento, erro e recurso inexistente.
16. Testes reproduzem antes da correção os bugs de implantação, renovação e expurgo.
17. `npm test`, typecheck, lint, verificador de guardas e build terminam sem erro.

## Tarefas

### T01 · Rede de testes e regras puras

**Arquivos:** `package.json`, `tests/crm-rules.test.ts`, `src/lib/crm-rules.ts`  
**Depende de:** nada

- Criar suíte com `node:test` executada por Node 24.
- Cobrir prontidão de etapa, próxima renovação, contrato protegido e anonimização.
- Executar primeiro no vermelho e registrar a falha esperada.

### T02 · Fluxo de vendas e implantação

**Arquivos:** `src/lib/funil.ts`, `src/app/actions/leads.ts`,
`src/app/(app)/pipeline/kanban.tsx`, `src/app/(app)/pipeline/acoes-card.tsx`  
**Depende de:** T01

- Tornar `fechado_ganho` visível na entrada da implantação.
- Adicionar alternativa acessível ao arrastar e validar transições críticas no servidor.
- Implementar ação explícita para iniciar implantação.

### T03 · Dossiê do lead e agenda

**Arquivos:** `src/app/actions/leads.ts`, `src/app/(app)/leads/page.tsx`,
`src/app/(app)/leads/[id]/page.tsx`, novos componentes em `src/app/(app)/leads/`  
**Depende de:** T01, T02

- Busca, filtros, paginação e leads sem responsável.
- Atribuição de carteira, dados de contato e próxima ação.
- Formulários por blocos: qualificação, cotação, proposta, implantação e pós-venda.
- CRUD de beneficiários, documentos e eventos/tarefas.

### T04 · Financeiro e renovações

**Arquivos:** `src/app/actions/post-sales.ts`, `src/app/(app)/financeiro/page.tsx`,
`src/app/(app)/renovacoes/page.tsx`  
**Depende de:** T01, T03

- Conciliação com valor pago real, estorno e cancelamento.
- Filtros, links ao lead e proteção contra duplo lançamento.
- Renovação anual calculada e ação de acompanhamento.

### T05 · Privacidade operacional

**Arquivos:** `src/app/actions/privacidade.ts`, `src/app/(app)/privacidade/page.tsx`,
`src/app/api/cron/expurgo/route.ts`, `src/components/Sidebar.tsx`, `vercel.json`  
**Depende de:** T01, T03

- Lista e atualização de solicitações do titular.
- Prévia e execução em lote do expurgo, com auditoria e segredo.
- Nunca incluir conteúdo clínico ou apagar prova mínima de atendimento.

### T06 · Hardening e acabamento

**Arquivos:** `src/app/globals.css`, `src/app/layout.tsx`, `src/components/Sidebar.tsx`,
modais e páginas alteradas, `src/app/loading.tsx`, `src/app/error.tsx`,
`src/app/not-found.tsx`  
**Depende de:** T02, T03, T04, T05

- Estados de formulário, foco, Escape, `aria-*`, alternativa ao drag, contraste e toque.
- Responsividade das tabelas e cabeçalhos.
- Identidade ABR em grafite/amarelo e Sora/Inter.
- Textos longos, vazios e falhas de rede tratados.

### T07 · Verificação final

**Arquivos:** todos os anteriores  
**Depende de:** tudo que já foi listado

- Rodar testes, typecheck, lint, guardas, detector visual e build.
- Inspecionar desktop e mobile em uma rodada limitada.
- Conferir cada critério de aceite e registrar pendência real, sem mascarar falha.

## Plano de verificação

```powershell
npm.cmd test
.\node_modules\.bin\tsc.cmd --noEmit --incremental false
.\node_modules\.bin\eslint.cmd . --no-cache
npm.cmd run verificar
npm.cmd run build
```

Além dos comandos, verificar manualmente:

- lead ganho iniciando implantação;
- lead sem responsável sendo atribuído;
- filtro de follow-up vencido;
- criação e atualização de beneficiário/documento;
- avanço recusado sem dados mínimos;
- comissão paga/estornada;
- renovação com data passada convertida para a próxima ocorrência;
- expurgo em modo de prévia e autenticação rejeitando chamada sem segredo;
- navegação por teclado e layouts desktop/mobile.
