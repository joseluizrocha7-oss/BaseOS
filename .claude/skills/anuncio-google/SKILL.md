---
name: anuncio-google
description: >
  Monta uma campanha de Search do Google Ads inteira em arquivos CSV prontos pra importação
  no Google Ads Editor — estrutura, palavras-chave, anúncios responsivos, extensões e negativas.
  Dispare com "/anuncio-google", "monta uma campanha no google", "preciso anunciar no google",
  "gera o csv do google ads".
---

# /anuncio-google — Campanha de Search pronta pra importar

Evita montar grupo por grupo na interface. O resultado é um conjunto de CSVs que o
Google Ads Editor importa de uma vez.

## Lê antes

`_memoria/empresa.md` (o que se vende e pra quem), `_memoria/preferencias.md` (como o texto
pode soar), `_memoria/alegacoes.md` (o que pode entrar no anúncio: só o que está em
*Comprovadas*; algo de *A comprovar* ou fora do arquivo pede a prova ao usuário em vez de
suavizar) e, quando existirem, `seo/01-pesquisa-demanda.md` e `seo/06-google-ads.md` —
pesquisa já feita evita refazer trabalho.

**Destino:** `ads/google-ads-<AAAA-MM-DD>/`

## Delegação

No passo 2, sem pesquisa de demanda pronta, o levantamento de termos vai pro agente
`pesquisador` — volta o agrupamento por intenção, não as buscas. Aprovada a estrutura do
passo 3, os passos 4 a 7 (anúncios, extensões, configurações e CSVs) podem ir pro agente
`produtor` — ele lê memória e esta skill sozinho e grava a pasta inteira em `ads/`.
Conferência e fechamento são daqui. Sem agentes disponíveis, executar inline.

---

## Workflow

### 1. Levantar o essencial

Já existindo material do `/seo`, partir dele. Caso contrário, perguntar:

- O que exatamente será anunciado
- Quem precisa ver esse anúncio, e que problema essa pessoa tem
- Alcance geográfico: cidade de origem e raio
- Quanto pode ser gasto por dia
- O que conta como resultado: ligação, mensagem no WhatsApp, formulário ou visita
- Para onde o clique leva

### 2. Levantar termos

Aproveitar a pesquisa de demanda quando houver. Não havendo, construir de 30 a 50 termos a
partir do briefing, conferir concorrência e sazonalidade por busca, descartar o que for apenas
informacional e agrupar o restante por intenção parecida.

Cada agrupamento vira um grupo de anúncios. Termo que não se encaixa em nenhum grupo
provavelmente não deveria ser comprado.

### 3. Desenhar a estrutura

```
<Cliente> · Search
   <Agrupamento A>
      10 a 15 termos
      3 anúncios responsivos
      negativas do grupo
   <Agrupamento B>
      ...

<Cliente> · Local          (quando fizer sentido)
Negativas válidas pra conta inteira
```

### 4. Escrever os anúncios

Três anúncios responsivos por grupo. Cada um com:

- **15 títulos**, até 30 caracteres — parte com o termo comprado, parte com diferencial,
  parte com chamada pra ação, parte com prova concreta
- **4 descrições**, até 90 caracteres — o que é, o que diferencia, por que agora, quem confia

Texto obedece `_memoria/preferencias.md`. Sem caixa alta, sem emoji, sem superlativo que
não possa ser comprovado — número ou diferencial só entra se estiver em *Comprovadas* de
`_memoria/alegacoes.md`; sem isso, pedir a prova em vez de amenizar a frase.

### 5. Extensões

De 4 a 6 sitelinks, extensão de chamada, snippets estruturados e extensão de preço quando
o serviço tiver valor divulgável.

### 6. Registrar as configurações

Em `configuracoes.md`: estratégia de lances, verba diária, recorte geográfico, dias e horários
e quais conversões precisam existir antes de qualquer ativação.

### 7. Gerar os arquivos

```
ads/google-ads-<data>/
   campanhas.csv
   grupos.csv
   keywords.csv
   keywords-negativas.csv
   anuncios.csv
   extensoes-sitelinks.csv
   extensoes-chamadas.csv
   configuracoes.md
   README.md
```

O `README.md` explica a ordem de importação e o que conferir antes de ativar.

### 8. Fechar

```
ads/google-ads-<data>/ pronto
<N> campanhas · <N> grupos · <N> termos · <N> anúncios

Importar pausado, revisar no Editor, ativar depois.
```

---

## Regras

- Tudo entra pausado. Ativação é decisão de quem paga a conta
- Estimativa de custo por clique só com faixa e fonte — número inventado vira expectativa errada
- Termo de pesquisa informacional fica para conteúdo orgânico, não para leilão
- Correspondência de frase como padrão; exata para os termos mais valiosos; ampla apenas
  depois de haver histórico
- Lista de negativas no nível da conta não é opcional
- Sem conversão configurada não existe otimização — alertar antes de qualquer ativação
