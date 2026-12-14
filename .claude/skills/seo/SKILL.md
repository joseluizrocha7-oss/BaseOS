---
name: seo
description: >
  Trabalho completo de busca em nove etapas — demanda, concorrência, perfil no Google,
  ajustes no site, pauta de conteúdo, mídia paga, rotina de acompanhamento, presença nas
  respostas de IA e experiência da página. Dispare com "/seo", "quero aparecer no google",
  "pesquisa de palavra-chave", "análise de concorrência", "google meu negócio",
  "aparecer no chatgpt", "core web vitals".
---

# /seo — Presença em buscadores e em IAs

Oito etapas encadeadas: cada uma produz um arquivo em `seo/` que alimenta a seguinte e,
em alguns casos, outras skills.

## Lê antes

`_memoria/empresa.md` (o que se vende, onde, pra quem) e `_memoria/preferencias.md` (voz).
Pesquisa é feita com WebSearch e WebFetch — nada aqui sai de estimativa de cabeça.

**`templates/referencias/seo-tecnico.md`** guarda os números e as tags: tamanho de título e
descrição, regras de canonical, tipos de dado estruturado, configuração de Search Console e
Bing, rastreadores de IA e marcação de campanha. Consultar de lá em vez de repetir aqui.

**`templates/referencias/seo/`** guarda o que a documentação oficial afirma, com a URL de cada
regra (`fundamentos-google.md`), o que cada ferramenta prova (`ferramentas.md`) e as afirmações
de mercado já conferidas (`alegacoes-seo.md`).

Ordem de precedência quando as fontes discordarem:

1. Documentação oficial do Google.
2. Medição no próprio projeto (Search Console, PageSpeed).
3. Estimativa de ferramenta de terceiro.
4. Curso, vídeo ou post — hipótese, nunca regra.

Afirmação que o cliente trouxer de vídeo ou curso entra em `alegacoes-seo.md` antes de virar
tarefa. Sem fonte primária, trate como hipótese e diga isso a ele.

## Delegação

As etapas 1, 2 e 8 são levantamento puro: dezenas de buscas cujo material bruto não deve
ocupar a conversa principal. Havendo o agente `pesquisador` disponível, delegar cada uma —
o briefing é o texto da própria etapa; serviços, região e perfil ele lê da memória sozinho.
O agente grava o arquivo de destino da etapa e devolve só a síntese, que a thread principal
valida antes de seguir. Sem o agente (outro modelo, outra ferramenta), executar inline.

---

## Etapa 1 · Demanda

Descobrir o que o público realmente digita.

Partindo dos serviços, da região e do perfil de cliente, montar de 30 a 50 termos candidatos,
separados por serviço, por intenção e por localidade. Pesquisar cada bloco para observar o que
o Google já entrega, quais buscas relacionadas aparecem e se há sazonalidade.

Classificar por volume aparente, intenção (informar, comparar, comprar) e dificuldade de disputa.

→ `seo/01-pesquisa-demanda.md`

## Etapa 2 · Concorrência

Entender quem ocupa o espaço.

Com os dez termos mais relevantes, examinar quem aparece nos resultados orgânicos, no bloco
local e nos anúncios. Abrir os concorrentes que importam e observar como estruturam título,
descrição, cabeçalhos e profundidade de conteúdo.

O que interessa registrar: onde eles são fortes, onde deixaram espaço vago e o que já é
padrão do setor.

→ `seo/02-analise-concorrencia.md`

## Etapa 3 · Perfil no Google

Buscar o nome do negócio e verificar como o perfil se apresenta hoje. Auditar contra a seção
"7. Negócio local" de `templates/referencias/seo-tecnico.md`, que traz os fatores com peso e os
limiares — aqui fica a ordem de trabalho, lá ficam os números.

Começar sempre pela **categoria primária**: é o fator isolado mais forte do pacote local, e
categoria errada é o pior fator negativo que existe. Erro de categoria invalida qualquer outro
ajuste feito depois.

Na sequência, por ordem de impacto:

1. **Categorias e cadastro** — primária correta, até 4 secundárias, descrição usando os 750
   caracteres, horário atualizado, atributos do nicho
2. **Avaliações** — volume, nota e principalmente *velocidade*: três semanas sem avaliação nova
   já derruba posição. Definir a rotina de pedido, não só o número-alvo
3. **NAP** — conferir se nome, endereço e telefone batem exatamente entre o perfil, o HTML do
   site e o JSON-LD. Divergência entre as três fontes é o achado mais comum da auditoria
4. **Fotos e publicações** — o que existe, o que falta, com que frequência
5. **Diretórios** — os do nicho, mais o Bing Places, que alimenta ChatGPT, Copilot e Alexa

Dois achados entram como alerta sempre que aparecerem, porque custam caro e passam despercebidos:

- **Link do perfil apontando para a página mais forte do site** — suprime o ranking orgânico dela
- **Pré-triagem de avaliação** ("pedir só pra quem gostou") — proibido pela política do Google e
  passível de multa

Resposta a avaliação é assunto da skill `/responder-avaliacoes` — apontar para ela em vez de
duplicar orientação aqui.

→ `seo/03-google-meu-negocio.md`

## Etapa 4 · Ajustes no site

Havendo site em `sites/`, mapear as páginas existentes. Para cada uma, definir qual termo ela
disputa e revisar, conferindo contra a referência técnica:

- Título entre 50 e 60 caracteres, único no site
- Descrição entre 25 e 160 caracteres — **a falha mais comum em auditoria é essa**, e quebra
  nas duas pontas: curta demais faz o buscador inventar o trecho, longa demais é cortada
- `rel="canonical"` autorreferente e absoluto em toda página
- Um `<h1>` por página, hierarquia de cabeçalhos coerente
- JSON-LD descrevendo apenas conteúdo visível
- `robots.txt` liberando o que importa e apontando o `sitemap.xml`

Ao final, rodar o checklist de publicação da referência técnica página por página.

→ `seo/04-otimizacao-on-page.md`

## Etapa 4.1 · Ferramentas de busca

Sem Search Console não existe medição — é a única fonte de impressão e posição real.

Registrar o site no **Google Search Console** (preferir propriedade de domínio via DNS, que
cobre www, subdomínio e os dois protocolos de uma vez), enviar o sitemap e conferir se o número
de páginas indexadas bate com o esperado.

Replicar no **Bing Webmaster Tools** — importa direto do Search Console em minutos, e o Bing
alimenta o Copilot, o que conecta essa etapa à de presença em IA. Avaliar também o IndexNow,
que avisa o Bing na hora da publicação em vez de esperar rastreamento.

Registrar os acessos e o método de verificação em `_memoria/stack.md`.

→ `seo/04-ferramentas-busca.md`

## Etapa 5 · Pauta de conteúdo

Os termos informacionais da primeira etapa viram pauta. Definir de 5 a 10 assuntos duradouros,
organizados em blocos — um conteúdo central e satélites que apontam para ele — com ordem de
prioridade e formato de cada peça.

→ `seo/05-estrategia-conteudo.md` · consumido pela skill `/publicar-tema`

## Etapa 6 · Mídia paga

Estrutura de campanhas de busca e, quando fizer sentido, de alcance local. Para cada grupo:
termos, negativas, três anúncios responsivos e extensões. Definir verba diária, estratégia de
lance e recorte geográfico.

→ `seo/06-google-ads.md` · consumido pela skill `/anuncio-google`

## Etapa 7 · Rotina de acompanhamento

O que conferir toda semana: posição nos termos principais, avaliações respondidas, publicação
no perfil do Google.
Todo mês: números de mídia paga (via `/relatorio-ads`), tráfego orgânico, revisão de negativas
e o conteúdo previsto no calendário.
A cada trimestre: refazer a leitura de concorrência e revisar a pauta.

→ `seo/07-checklist-monitoramento.md`

## Etapa 8 · Presença nas IAs

São duas superfícies diferentes. Separe as duas no relatório, porque a medição muda.

**A. IA dentro da Busca do Google** (AI Overviews e AI Mode). O Google afirma que não existe
técnica dedicada: nada de `llms.txt`, de reescrever para modelo, de "chunking" nem de schema
próprio para IA. Vale o mesmo trabalho das etapas 4 e 5. Medição: Search Console, onde o
clique vindo dessas superfícies entra no relatório de Desempenho, sem recorte próprio. A fonte
está na seção 2.9 de `templates/referencias/seo/fundamentos-google.md`.

**B. Assistentes fora do Google** (ChatGPT, Perplexity, Copilot). Não há painel. A medição é
teste manual, repetido.

Testar os dez termos principais nas duas superfícies e registrar se o negócio é citado, e em que
contexto. Ajustar o conteúdo para responder de forma direta nas primeiras linhas de cada seção
— modelo extrai trecho curto, não parágrafo de aquecimento. Usar cabeçalho em forma de pergunta
e dado concreto com número e data.

Não marque `FAQPage` nem `HowTo` para isso. Os dois foram descontinuados como resultado
aprimorado — datas e fonte em `templates/referencias/seo/alegacoes-seo.md`.

Decidir com o cliente o acesso dos rastreadores de IA no `robots.txt`: liberar aumenta a chance
de citação, bloquear preserva o conteúdo. Quem quer aparecer, libera. A lista de agentes
(`GPTBot`, `ClaudeBot`, `Google-Extended`, `PerplexityBot` e outros) está na referência técnica.

Buscar menção externa — diretório, avaliação, imprensa — porque modelo cita o que aparece em
muitos lugares, não o que está bem escrito em um só.

Repetir o teste a cada 30 dias, já que não existe painel de medição.

> Campo novo e sem consenso. Apresentar ao cliente como aposta de baixo custo, nunca como canal
> previsível — e não vender `llms.txt` como garantia: é padrão emergente, sem adoção confirmada.

→ `seo/08-geo-otimizacao-ia.md`

## Etapa 9 · Experiência e conversão

Posição sem conversão não paga a conta. Esta etapa mede a página e o caminho até a ação.

**Medir o desempenho de campo.** Use o PageSpeed Insights e o relatório de Core Web Vitals do
Search Console. Dado de campo decide onde agir. Dado de laboratório serve para depurar antes de
publicar. Limiares oficiais, no percentil 75, separados entre celular e computador:

| Métrica | Bom até | Ruim acima de |
|---|---|---|
| LCP (carregamento) | 2,5 s | 4,0 s |
| INP (resposta ao toque) | 200 ms | 500 ms |
| CLS (estabilidade visual) | 0,1 | 0,25 |

Fonte de cada número na seção 3 de `templates/referencias/seo/fundamentos-google.md`.

Dois avisos que evitam promessa errada ao cliente:

1. Nota alta não garante primeira posição. A documentação não informa o peso frente à relevância.
2. O Lighthouse não mede INP. Ele usa outra métrica de laboratório. Compare sempre com o campo.

**Revisar o caminho de conversão do tráfego orgânico.** Defina o que conta como conversão antes
de medir: envio de formulário, clique no WhatsApp, ligação, compra. Confira, em celular:

1. A ação principal aparece sem rolagem, e o texto dela diz o que acontece depois.
2. O formulário pede o mínimo. Cada campo a mais derruba envio.
3. O telefone e o WhatsApp abrem com um toque.
4. A página carrega o conteúdo principal antes de qualquer banner ou aviso.
5. A conversão registra de verdade — teste ponta a ponta, não suposição.

Em negócio local, compare com o perfil no Google: ligação e rota saem de lá, não do site.

→ `seo/09-experiencia-conversao.md`

---

## Como rodar

Em sequência, com um resumo entre uma etapa e outra. Também aceita etapa isolada:
`/seo etapa 3`, `/seo gmb`, `/seo ia`.

No fechamento, entregar as cinco maiores oportunidades encontradas, o que atacar primeiro,
uma faixa de investimento em mídia e o próximo passo concreto.

---

## Regras

- Toda afirmação sobre busca vem de pesquisa feita agora, não de memória do modelo
- Número sem fonte é apresentado como estimativa, com essa palavra escrita
- Custo por clique inventado compromete planejamento inteiro — usar faixa e dizer de onde veio
- Dados estruturados sempre em JSON-LD
- Texto de anúncio e de página respeita `_memoria/preferencias.md`
- Termo com volume alto e intenção errada não vira prioridade só por ser grande
