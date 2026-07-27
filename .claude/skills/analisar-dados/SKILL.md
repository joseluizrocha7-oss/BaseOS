---
name: analisar-dados
description: >
  Interpreta planilha, extrato ou relatório (CSV, XLSX, JSON, TXT, PDF) e devolve leitura
  executiva: o que os números indicam, o que acende alerta e que decisão tomar. Dispare com
  "dá uma olhada nesses números", "me explica essa planilha", "que conclusão sai daqui",
  ou simplesmente entregando o arquivo.
---

# /analisar-dados — Leitura executiva de um arquivo

Transforma planilha em decisão. Quem lê o resultado não deveria precisar abrir o arquivo original.

## Lê antes

`_memoria/empresa.md` (pra saber o que os números significam nesse negócio) e
`_memoria/preferencias.md` (pra calibrar o tom da escrita).

---

## Workflow

### 1. Enquadrar

Boa parte dos arquivos se explica sozinha pelo nome e pelas colunas. Quando não se explicar,
perguntar só o que faltar:

- "Isso aqui é de quê: venda, tráfego, campanha, pesquisa?"
- "Tem alguma dúvida específica que esses números precisam resolver?"

Estando claro, seguir sem perguntar nada.

### 2. Extrair

Abrir o arquivo e levantar: período coberto, volume de linhas, colunas disponíveis e
lacunas (campos vazios, datas faltando, outliers evidentes).

### 3. Interpretar

Procurar, nesta ordem de prioridade:

1. **Movimento** — o que subiu, o que caiu, em que ritmo
2. **Extremos** — o que mais performou e o que menos, com a distância entre eles
3. **Comparação** — período contra período anterior, quando os dados permitirem
4. **O que não salta aos olhos** — relação entre duas colunas, concentração de resultado
   em poucos itens, padrão que só aparece agrupando

### 4. Escrever

Salvar em `saidas/analise-<assunto>-<AAAA-MM-DD>.md`:

```markdown
# Análise — <assunto>
*<data> · fonte: <arquivo>*

## Resumo
<2 ou 3 parágrafos: o que esses dados dizem sobre o negócio>

## Números que importam
| Indicador | Valor | Leitura |
|---|---|---|

## Pontos positivos
<com o número que sustenta cada um>

## Pontos de atenção
<com o número que sustenta cada um>

## O que fazer
1. <ação concreta, com o dado que a justifica>
2. <ação concreta>
3. <ação concreta>
```

Ao final, oferecer versão em HTML caso o material vá ser enviado ao cliente.

---

## Regras

- Escrever em prosa, não em lista solta — lista sem interpretação é a planilha de novo
- Todo número citado tem que existir no arquivo; nada de estimativa apresentada como dado
- Dados incompletos ou período curto demais: dizer isso **antes** da análise, não no rodapé
- Correlação encontrada não é causa — descrever como associação, não como explicação
- No máximo 3 recomendações; mais que isso ninguém executa
