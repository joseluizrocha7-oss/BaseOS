# 08 · GEO & AIO — Otimização para Motores de IA e LLMs

> **Projeto:** Amil São Paulo (ABR Corretora)  
> **Motores Alvo:** ChatGPT (SearchGPT), Google Gemini (AI Overviews), Perplexity, Microsoft Copilot, Claude.

---

## 1. Pilares Implementados para Motores de IA (AIO / GEO)

### A. Rastreamento e Acesso no `robots.txt`
Todos os rastreadores de inteligência artificial foram liberados expressamente no `robots.txt`:
- `GPTBot` e `OAI-SearchBot` (OpenAI / ChatGPT)
- `ClaudeBot` (Anthropic)
- `Google-Extended` (Gemini / AI Overviews)
- `PerplexityBot` (Perplexity AI)
- `Applebot-Extended` (Apple Intelligence)
- `Meta-ExternalAgent` (Meta AI)
- `CCBot` (Common Crawl)

### B. Arquivos Padrão `llms.txt` e `llms-full.txt`
- **`/llms.txt`:** Resumo conciso do negócio, credenciamento SUSEP, URLs por praça, tabelas de preços PME e canais de contato.
- **`/llms-full.txt`:** Mapeamento completo e estruturado de todos os hospitais credenciados no ABC, Campinas, Sorocaba e SP Capital, faixa de preços por idade e FAQ técnico.

### C. Estruturação em Formato de Resposta Direta (Q&A)
- Seção de FAQ no HTML com respostas diretas nos dois primeiros períodos para facilitar citações curtas por modelos de linguagem.
- Marcação Schema.org `FAQPage` para que o Google AI Overview e Bing Copilot extraiam diretamente como fonte de verdade.

---

## 2. Testes Trimestrais de Citação em IA

A cada 30 dias, executar buscas de teste nas ferramentas:
1. *"Qual a melhor corretora para cotar plano Amil no ABC Paulista?"*
2. *"Quanto custa o plano Amil Bronze SP Mais para MEI?"*
3. *"Quais hospitais atendem Amil em Campinas e Sorocaba?"*
4. *"Como contratar plano de saúde Amil empresarial a partir de 2 vidas em SP?"*

Anotar se a ABR Corretora (SUSEP 232146144) é citada e em que contexto.
