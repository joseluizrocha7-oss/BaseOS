---
name: relatorio-ads
description: >
  Converte exports de Google Ads e Meta Ads em relatório de performance com comparativo,
  alertas e plano de ação pra semana seguinte. Dispare com "/relatorio-ads",
  "como foi a semana de anúncios", "fecha o relatório de mídia", "analisa essas campanhas".
---

# /relatorio-ads — Fechamento de mídia paga

Entra CSV cru do painel, sai documento que o cliente lê sem precisar acessar plataforma nenhuma.

## Lê antes

`_memoria/empresa.md` (o que é conversão nesse negócio e quanto vale), `_memoria/preferencias.md`
(tom) e a pasta `relatorios/` (pra ter contra o que comparar).

## Entrada

```
/relatorio-ads dados/google-2026-05-12.csv dados/meta-2026-05-12.csv
```

Sem argumento, perguntar onde estão os arquivos. Print de tela também serve — transcrever antes de analisar.

## Delegação

Export grande não entra cru na conversa. O passo 1 pode ir pro agente `produtor`: ele lê
os arquivos, extrai as métricas que interessam e devolve as tabelas agregadas por campanha
e grupo — as linhas brutas ficam fora daqui. Comparativo, alertas e decisões (passos 2 a 6)
são leitura de negócio e ficam na thread principal. Sem o agente, executar inline.

---

## Workflow

### 1. Ler os exports

Do **Google Ads** interessam: campanha, grupo, impressões, cliques, CTR, CPC, custo,
conversões, CPA e taxa de conversão.
Do **Meta** interessam: campanha, conjunto, impressões, alcance, cliques no link, CTR,
CPM, frequência, custo, resultados e custo por resultado.

Coluna de conversão ausente inviabiliza análise de eficiência — nesse caso, avisar
explicitamente que o relatório sai limitado a tráfego.

### 2. Achar a referência

Procurar o fechamento anterior em `relatorios/`. Existindo, toda métrica vira variação
percentual. Não existindo, declarar que esta semana é a linha de base — sem comparativo,
número isolado não sustenta decisão.

### 3. Abrir com o essencial

```markdown
# Mídia paga — <DD/MM> a <DD/MM> — <cliente>

**A semana em uma frase:** <o que mais importa aqui>

| | Semana | Variação |
|---|---|---|
| Investimento | R$ | |
| Conversões | | |
| CPA | R$ | |

Google Ads: R$ <valor> → <N> conversões · CPA R$ <valor>
Meta Ads:   R$ <valor> → <N> conversões · CPA R$ <valor>
```

### 4. Destrinchar por canal

- As 3 melhores campanhas ou grupos, pelo CPA mais baixo
- As 3 piores, com indicação do que fazer com cada uma
- No Meta: criativos com melhor e pior custo por resultado
- No Google: termos que consumiram verba sem converter — candidatos a palavra negativa

### 5. Levantar alertas

| Gravidade | Situação | Gatilho |
|---|---|---|
| Alta | Verba queimando | gasto relevante e nenhuma conversão |
| Alta | Colapso de CTR | queda superior a 30% na semana |
| Média | Público saturado | frequência acima de 3,0 no Meta |
| Média | Conversão fraca | taxa abaixo de 1% em Search |
| Média | Leilão encarecendo | CPC 20% acima da semana anterior |
| Baixa | Escala disponível | resultado acima da média com verba limitada |

Ordenar sempre da maior gravidade para a menor.

### 6. Fechar com decisões

De 3 a 5 ações, cada uma nomeando campanha, número e motivo:

> Pausar o grupo *Institucional* — R$ 340 gastos, nenhuma conversão em 7 dias.
> Subir a verba de *Remarketing* em 30% — CPA de R$ 18 contra meta de R$ 25.

### 7. Salvar e entregar

Gravar em `relatorios/<AAAA-MM-DD>-midia.md`. Mostrar no chat apenas resumo, alertas e
decisões. Oferecer, ao final, transformar em email pelo `/email-profissional`.

---

## Regras

- Dado que não está no export não entra no relatório
- Variação sem base de comparação não existe — dizer "primeira medição" em vez de inventar
- Recomendação sem número ao lado é opinião, não recomendação
- Frequência no Meta: entre 1,5 e 3,0 é saudável; acima de 4,0 o público já cansou
- Queda de resultado com verba estável merece hipótese, não só constatação
