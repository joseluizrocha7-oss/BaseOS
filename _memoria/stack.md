# Stack

> Ferramentas, integrações e serviços ativos nesse projeto.
> O BaseOS lê esse arquivo antes de sugerir soluções técnicas — evita recomendar
> o que já existe ou o que é incompatível com a infraestrutura atual.

## Deploy e hospedagem

- **Site/LPs:** Cloudflare Pages (`sites/santa-saude/`)
- **Backend/Workers:** Cloudflare Workers (quando necessário para proxy de leads/formulários)
- **Domínio:** `vendasonlinesantacasasaude.com.br` / subdomínio dedicado de alta conversão
- **Repositório:** Git local (BaseOS v2.4.0)

## Pagamentos e checkout

- N/A (Contratação via proposta digital da operadora / corretora)

## Email e comunicação

- **WhatsApp Business:** `(13) 98850-9532` (Audrey / Só Planos Corretora)

## CRM e leads

- **Canal de Entrada:** WhatsApp Business com formulário de pré-qualificação
- **Planilhas:** Google Sheets para controle de cotações e leads gerados

## Anúncios pagos

- **Google Ads:** Ativo na conta da corretora (Tag `AW-11191172944`)
- **Meta Ads:** Planejado para fase posterior de retargeting e captação PME
- **Conversão principal:** Clique para cotação no WhatsApp e envio de formulário de contato
- **Padrão de UTM:** `utm_source=google&utm_medium=cpc&utm_campaign={campaign_name}&utm_term={keyword}` (sempre minúsculas)

## Busca e indexação

- **Google Search Console:** A configurar no novo domínio/deploy
- **Sitemap:** `/sitemap.xml` gerado para a LP principal
- **Rastreadores de IA:** Liberados no robots.txt

## Analytics e monitoramento

- **Google Analytics 4 (GA4):** Integrado via Google Tag Manager ou tag nativa
- **Google Tag Manager:** Para disparo de eventos de conversão no WhatsApp

## IA e automação

- **BaseOS:** Orquestração de campanhas, redação de anúncios e código web
