# Tarefas · Audrey / ABR Corretora

> Entregas em andamento e próximas ações para esse cliente.
> Atualizar sempre que uma entrega mudar de status.

---

## Em andamento

| Entrega | Responsável | Prazo | Status |
|---------|-------------|-------|--------|
| Enviar briefing de execução Amil SP e coletar respostas | José (Rocha Digital) | 2026-08-23 | Perguntas prontas em `saidas/briefing-amil-sp-2026-08-22.md` |
| Formalizar escopo por escrito (LP R$ 500 · manutenção R$ 50/mês · gestão R$ 1.500/mês) | José | 2026-08-25 | Fechado por telefone, falta documento |

---

## Próximas entregas

| Entrega | Prioridade | Prazo |
|---------|------------|-------|
| **Confirmar e corrigir na LP três afirmações que o contrato social contradiz:** o registro SUSEP 232146144 está atribuído ao administrador como "Corretora Habilitada", mas quem tem registro de corretor no documento é Lucas Allan de Morais (20.2020234.2); a fundação é atribuída a Victtor Jonathan Rosa, que não aparece no contrato social; e o tratamento está no feminino, enquanto o documento e o próprio José usam o masculino | Alta | 2026-08-27 |
| Pedir a alteração contratual posterior a 2018: o contrato social registra `AUDREY B. DA SILVA E CIA LTDA` e o contrato da Amil (2021) já usa `...CORRETORA DE SEGUROS E CIA LTDA`. Falta o documento que prova o nome atual | Média | 2026-08-28 |
| **Audrey baixar os 3 anexos do contrato Amil na área logada do corretor** (`amil.com.br`): Anexo III (Guia de Comunicação Digital, define se o domínio com a marca e o logo na LP são permitidos), Anexo I (abrangência geográfica, que a LP afirma ser todo o Estado de SP sem documento) e Anexo II (remuneração, que preenche a regra de comissão no CRM) | Alta | 2026-08-27 |
| **`leads.origem` fica vazio em todo lead vindo do site.** A rota `/api/lead` calcula a origem pela UTM e só usa o valor no espelho da planilha: a planilha mostra "Google Ads" e o CRM mostra nada, e o filtro de origem da tela de Leads não acha esses leads. Correção é uma linha no insert | Alta | 2026-08-27 |
| Aceitar texto livre em `/api/lead`, para a faixa de vidas do formulário de PME ("2 a 5 vidas") e a mensagem do formulário de contato pararem de morrer no WhatsApp. Hoje o schema não tem campo para isso | Média | 2026-08-28 |
| Corrigir o DNS do domínio: `MX .` e `v=spf1 -all` declaram que `amilspsaude.com.br` não recebe e-mail nenhum. Enquanto isso, `contato@amilspsaude.com.br` não entrega, e a política de privacidade publica só o WhatsApp como canal do titular | Média | 2026-08-28 |
| Ligar a exclusão real no expurgo do CRM (hoje roda em simulação e não apaga nada). A política publicada promete apagar o lead 365 dias depois do último contato; o lead mais antigo é de 15/07/2026, então o prazo vence em julho de 2027 | Média | 2027-06-01 |
| Preencher regra de comissão e janela de estorno da Amil na tela **Operadoras**: os dois saem do contrato de corretagem e ficaram em branco de propósito, porque comissão calculada com valor inventado vira cobrança errada | Média | 2026-08-28 |
| Landing Page Amil SP em `sites/lp-amil-sp/` (PageSpeed mobile 90+) | Alta | 2026-08-29 |
| Conectar `sites/lp-amil-sp/` a um projeto do Cloudflare Pages e ligar o domínio `amilspsaude.com.br` (aguardando propagação dos NS, iniciada em 25/08) | Alta | 2026-08-26 |
| Auditar as 5 campanhas herdadas na conta 524-461-9943 antes de reativar qualquer uma, os anúncios estão em revisão | Alta | 2026-08-26 |
| Formulário de pré-qualificação (vidas, CNPJ, cidade, idades) antes do WhatsApp | Alta | 2026-08-29 |
| Tag de conversão GA4 + Google Ads e eventos de WhatsApp (a LP está sem qualquer tag hoje; confirmar se `AW-11191172944` é mesmo da conta 524-461-9943) | Alta | 2026-08-30 |
| Mapa de palavras-chave e estrutura de campanha por praça | Alta | 2026-08-30 |
| Negativas de busca (segunda via, boleto, central de atendimento, rede credenciada) | Média | 2026-08-30 |
| LP e campanha do Plano Santa Saúde (Baixada) | Baixa | Despriorizada · retomar após Amil rodar |

---

## CRM ABR · o que falta antes de entrar dado real

Código em `A virada/CRM ABR`. Decisões em `adrs/0001-arquitetura-do-crm-abr.md`.

| # | Item | Bloqueia | Prazo |
|---|------|----------|-------|
| 1 | Criar projeto Neon **em `aws-sa-east-1` (São Paulo)**, plano Launch. A região é irreversível | tudo | antes do primeiro lead |
| 2 | Subir a Vercel para **Pro** (o Hobby proíbe uso comercial e não tem DPA) | deploy legítimo | antes de publicar |
| 3 | `npm run db:migrate` e `npm run criar-usuario` | primeiro acesso | após 1 |
| 4 | Rotina de expurgo do campo `expiraEm` e atendimento ao titular | LGPD arts. 15, 16 e 18 | antes de volume |
| 5 | DPA entre Rocha Digital Studio e ABR Corretora | responsabilidade solidária | antes do primeiro lead |
| 6 | Política de privacidade publicada, que o `versaoPolitica` referencia | prova do consentimento | antes do primeiro lead |
| 6b | Criar o CNAME `crm.amilspsaude.com.br` apontando para a Vercel, depois do deploy. Até lá o `/admin-leads` redireciona para um host que ainda não responde | acesso da Audrey ao painel | junto do deploy |
| 7 | Ligar a LP em `POST /api/lead` e definir `LEAD_ORIGENS_PERMITIDAS` | lead entrar sozinho | junto do deploy da LP |
| 8 | Puxar do contrato de corretagem: quando cai o agenciamento e como escalona o estorno, por operadora | módulo financeiro | quando a Audrey mandar |

---

## Aguardando cliente

| Item | O que precisa | Desde |
|------|---------------|-------|
| **Confirmar a Política de Privacidade (já no ar)** | Audrey ler `https://amilspsaude.com.br/politica-de-privacidade/` e confirmar que cumpre os três compromissos: apagar lead parado em 365 dias, atender pedido de exclusão pelo WhatsApp (11) 92612-0656 e não mandar contato para o Google. Discordando de algum, o texto vira versão 1.1 | 2026-08-26 |
| Registro SUSEP | Confirmar se `232146144` é registro da **pessoa jurídica** (ABR) ou do **corretor** (Audrey). `_memoria/empresa.md` afirma as duas coisas, e o site publica o número ao lado do CNPJ | 2026-08-25 |
| Titularidade do domínio | Audrey recuperar a senha do Registro.br para a transferência do `amilspsaude.com.br` (hoje no CNPJ da Rocha Digital, temporário) | 2026-08-25 |
| Respostas do briefing Amil | Produto exato, verba, praças, código de corretor, número de destino | 2026-08-22 |
| Acessos | GA4 e Search Console (o Google Ads já veio em 25/08, conta 524-461-9943) | 2026-08-22 |
| Ativos | Logo em alta, tabelas de preço, razão social e CNPJ para rodapé | 2026-08-22 |
| Equipe do CRM | Quantas pessoas de fato vão usar o painel, e quem é gestor | 2026-08-23 |
| Regras de comissão | Contrato de corretagem por operadora (agenciamento e estorno) | 2026-08-23 |

---

## Fora deste cliente, mas aberto

| Item | Onde | Desde |
|------|------|-------|
| CRM da Conplan sem nenhuma autenticação, guardando anotação de CID, em plano Vercel que proíbe uso comercial | `A virada/CRM Conplan` | 2026-08-23 |

---

## Concluídas (últimos 30 dias)

| Entrega | Concluída em |
|---------|-------------|
| Telefone errado corrigido onde estava publicado: o **JSON-LD de todas as 13 páginas** dizia `+55-13-98850-9532` enquanto o rodapé visível dizia `(11) 92612-0656`. Também no `llms.txt`, no `llms-full.txt`, no plano de campanha e na memória do cliente. O número correto é o **(11) 92612-0656** | 2026-08-26 |
| Política de Privacidade publicada em `/politica-de-privacidade/`, versão 1.0 e texto curto, com os avisos de consentimento das 13 páginas, o rodapé, o banner de cookie e o aceite do formulário apontando para ela. Antes o único aviso levava para uma âncora da própria página | 2026-08-26 |
| As 6 páginas institucionais passam a registrar o lead no CRM antes de abrir o WhatsApp, com UTM, gclid e prova de consentimento. São 7 formulários ligados, testados com POST real em produção | 2026-08-26 |
| Verificação de anunciante do Google concluída e enviada na conta 524-461-9943 (identidade e afiliação confirmadas, análise de 1 a 10 dias); pedido de liberação de marca enviado à Amil com o ID correto | 2026-08-26 |
| Busca e filtros na tela de Leads (nome, telefone, e-mail, etapa, origem, modalidade, follow-up vencido, sem responsável), com o estado na URL | 2026-08-26 |
| Exclusão de lead pelo gestor, com dupla verificação: papel conferido e nome digitado igual ao cadastro, os dois no servidor | 2026-08-26 |
| Card sobe e desce dentro da coluna do funil, com a posição gravada no banco; e Amil cadastrada como operadora | 2026-08-26 |
| CRM completado sobre a base do Codex: dossiê do lead com 7 blocos, handoff da venda para implantação, critérios por etapa, área de LGPD, paleta da ABR e 22 testes | 2026-08-26 |
| Hora de chegada do lead no card ("há 12 min") e fuso de São Paulo fixado em toda data da tela, que na Vercel sairia em UTC | 2026-08-26 |
| Histórico do formulário do site: entrada e retorno de contato conhecido passam a gerar evento, em vez de o card só subir em silêncio | 2026-08-26 |
| CRM no ar em produção: banco Neon em SP, 16 tabelas, login com sessão, usuários da Audrey e do José criados | 2026-08-26 |
| LP ligada ao CRM: formulários postam em `/api/lead` com UTM, gclid e prova de consentimento antes de abrir o WhatsApp | 2026-08-26 |
| Três defeitos que impediam qualquer login corrigidos (env do script, cadastro desligado na instância errada, coluna `issuer`) | 2026-08-26 |
| `404.html` publicado: caminho inexistente devolve 404 de verdade, e não mais 200 com a home | 2026-08-25 |
| PageSpeed mobile de 83 para **97** na home e 98 em `/contato/`: gtag adiado para a primeira interação e fontes servidas do próprio domínio. Critério de aceite de 90+ cumprido e medido | 2026-08-25 |
| Sitemap enviado e processado no Search Console, 10 páginas encontradas | 2026-08-25 |
| Tag `AW-18410292398` e conversão de WhatsApp no ar nas 10 páginas da LP, incluindo as internas que abriam o WhatsApp sem contar nada | 2026-08-25 |
| Auditoria da conta 524-461-9943 pela API: 15 anúncios reprovados por `DESTINATION_NOT_WORKING`, não por marca | 2026-08-25 |
| `git init` e primeiro commit do CRM ABR, que até hoje não tinha histórico nem backup | 2026-08-25 |
| Deploy limpo em `lp-amil-sp` no Cloudflare Pages: og:image novo no ar, `cidades.json`, `PENDENCIAS.md` e `build.mjs` tirados do público, e 301 das URLs do clone antigo | 2026-08-25 |
| Removida a logo da **Conplan**, que estava como `og:image` do site da ABR em 8 cópias de `og-image.png`, e gerado o card OG próprio da ABR (1200x630) | 2026-08-25 |
| Domínio `amilspsaude.com.br` registrado, zona criada na Cloudflare e NS apontados no Registro.br | 2026-08-25 |
| Acesso à conta Google Ads da ABR (524-461-9943) concedido à Rocha Digital | 2026-08-25 |
| CRM ABR: base do projeto, autenticação, isolamento por corretora, funil de 10 etapas, entrada de lead e verificador de guardas | 2026-08-23 |
| Diagnóstico de painel, kanban e CRM para corretora de saúde | 2026-08-23 |
| Contrato fechado por telefone (LP + manutenção + gestão de tráfego) | 2026-08-22 |
| Briefing de execução Amil SP redigido | 2026-08-22 |
| Descoberta e registro da operação Infinity Leads | 2026-08-22 |
| Auditoria técnica de PageSpeed e mapeamento de URLs da corretora | 2026-08-22 |
