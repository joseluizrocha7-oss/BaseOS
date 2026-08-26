# Campanha Google Ads · Amil / Estado de SP

**Criado em:** 2026-08-22
**Status:** estrutura pronta, aguardando definição de praças e verba
**LP de destino:** `sites/lp-amil-sp/`

> Escrito para ser montado sem retrabalho quando as cidades chegarem: tudo que depende de
> praça está marcado como `[CIDADE]`. O resto já está decidido.

---

## 1. Princípio que rege tudo: separação da operação existente

Audrey já roda tráfego pago para outras páginas dele. Essa campanha **não pode se misturar**
com aquilo, e não é preciosismo:

- **Conta separada, ou no mínimo campanha isolada com nomenclatura própria.** Preferência forte
  por conta separada: relatório limpo, verba que não vaza, e nenhuma discussão sobre qual
  campanha consumiu o quê.
- **Se ficar na mesma conta:** as palavras-chave dele viram negativas nossas e as nossas viram
  negativas dele. Sem cruzar as listas, as duas campanhas disputam o mesmo leilão e o resultado
  é CPC mais alto para os dois lados, sem ganho nenhum de volume.
- **Conversão própria.** Ação de conversão exclusiva desta operação, não a que já existe. Sem
  isso o Smart Bidding aprende com dados de outra oferta e otimiza para o lead errado.
- **UTM padrão do cliente** (`_memoria/stack.md`), sempre minúsculo:
  `utm_source=google&utm_medium=cpc&utm_campaign={campaign_name}&utm_term={keyword}`
  A LP lê esses parâmetros e carimba na mensagem do WhatsApp.

---

## 2. Estrutura

**Uma campanha por praça.** Não por produto. O motivo é controle de verba: praça é a variável
que a gente vai abrir e fechar conforme o custo por lead, e verba se controla no nível da
campanha. Produto vira grupo de anúncios.

```
Campanha: SP | [CIDADE] | Search
├── G1 · Marca + cidade          → depende da autorização de marca (ver §6)
├── G2 · Empresarial / CNPJ      → carro-chefe, maior comissão
├── G3 · Sem CNPJ / adesão       → capta quem não se qualifica no G2
├── G4 · Genérico alta intenção  → mais caro, entra depois
└── G5 · Odontológico            → CPC baixo, campanha própria depois de validar
```

Começar com **G2 e G3**. G1 só com autorização escrita. G4 abre quando houver dado de
conversão para calibrar. G5 fica para a segunda fase, mistura ticket muito diferente e
distorce a otimização.

**Correspondência:** frase e exata apenas. Ampla só depois de 30 dias de dado e com estratégia
de lance manual. Ampla no dia 1, com verba pequena, é como se queima orçamento sem aprender nada.

---

## 3. Palavras-chave

### G2 · Empresarial / CNPJ
```
"plano de saude empresarial [CIDADE]"
"plano de saude para empresa [CIDADE]"
"plano de saude cnpj [CIDADE]"
"plano de saude mei [CIDADE]"
"plano de saude 2 vidas"
"plano de saude pme [CIDADE]"
[plano de saude empresarial preco]
[plano empresarial 2 vidas]
"convenio medico empresarial [CIDADE]"
"plano de saude para funcionarios"
```

### G3 · Sem CNPJ / adesão
```
"plano de saude por adesao [CIDADE]"
"plano de saude sem cnpj"
"plano de saude para autonomo"
"plano de saude coletivo por adesao"
"plano de saude para profissional liberal"
[plano de saude adesao preco]
```

### G1 · Marca + cidade · **só com autorização**
```
"plano amil [CIDADE]"
"amil [CIDADE]"
"plano de saude amil [CIDADE]"
[amil preco]
[tabela amil]
"amil empresarial"
```

### G4 · Genérico alta intenção · segunda fase
```
"plano de saude [CIDADE] preco"
"cotacao plano de saude [CIDADE]"
"quanto custa plano de saude [CIDADE]"
"melhor plano de saude [CIDADE]"
"corretora de plano de saude [CIDADE]"
```

---

## 4. Negativas · é aqui que a verba se salva

Palavra-chave boa traz clique; negativa boa impede o clique que nunca ia virar venda. Em plano
de saúde, a maior parte do desperdício vem de quem **já é cliente** procurando atendimento.

**Lista de negativas da conta (aplicar em todas as campanhas):**

```
# já é cliente · procura atendimento, não contratação
segunda via · boleto · fatura · 2 via · pagamento · desbloqueio
central de atendimento · sac · telefone · 0800 · fale conosco
login · portal · area do cliente · app · carteirinha · cartao
marcar consulta · agendar · autorizacao · resultado de exame
guia medico · rede credenciada · hospitais credenciados · onde atende
cancelar · cancelamento · rescisao · exclusao · descredenciamento

# não compra
reclamacao · reclame aqui · processo · procon · ans denuncia
e bom · vale a pena · avaliacao · opiniao · review
gratis · gratuito · sus · popular · social
trabalhe conosco · vaga · emprego · estagio · salario · concurso
como funciona · o que e · significado · wikipedia · pdf

# curioso ou concorrência
corretor de plano de saude · como ser corretor · comissao corretor
curso · treinamento · certificacao
```

**Negativas de nível de grupo (evita canibalização interna):**
- No G2, negativar `adesao`, `sem cnpj`, `autonomo`.
- No G3, negativar `empresarial`, `cnpj`, `mei`, `pme`, `funcionarios`.
- Se ficar na mesma conta da operação existente dele: negativar em cruz as marcas das outras
  páginas dele, e negativar `amil` nas campanhas dele.

**Rotina:** relatório de termos de pesquisa **de dois em dois dias** nas primeiras duas semanas,
depois semanal. É a tarefa que mais devolve dinheiro nos primeiros 30 dias.

---

## 5. Anúncios responsivos (RSA)

Regras de `_memoria/preferencias.md` valendo: nada de "o mais barato", nada de promessa de
carência ou de aceitação, nada de urgência agressiva.

### Títulos (máx. 30 caracteres)
1. Plano de Saúde Amil
2. Cotação Amil Online
3. Amil a Partir de 2 Vidas
4. Plano Amil para Empresa
5. Simule seu Plano Amil
6. Corretora Registrada SUSEP
7. Valores para Sua Cidade
8. Fale com uma Corretora
9. Cotação Sem Compromisso
10. MEI e CNPJ: 2 Vidas
11. Resposta no WhatsApp
12. Plano de Saúde em [CIDADE]
13. Sem Call Center
14. Plano Odontológico Amil
15. Atendemos Todo o Estado

**Atenção no título 12:** com o marcador `[CIDADE]` ele tem 26 caracteres, o que deixa só
18 para o nome da cidade. "São Paulo" cabe; "São Bernardo do Campo" e "Baixada Santista"
não. Nessas praças, trocar por `Cotação em [CIDADE]`. Conferir a contagem a cada praça nova.

Fixar o título 1 na posição 1 nos grupos de marca; deixar o restante rotacionar.
No G3, trocar os títulos 3, 4 e 10 por: `Plano Sem Precisar de CNPJ`, `Adesão por Entidade`,
`Para Autônomo e Liberal`.

### Descrições (máx. 90 caracteres)
1. Receba valores do plano Amil para sua cidade, idade e número de vidas. Sem compromisso.
2. Empresarial a partir de 2 vidas, inclusive MEI. Fale direto com a corretora responsável.
3. Corretora registrada na SUSEP. Carência e coparticipação explicadas antes de assinar.
4. Cotação em minutos pelo WhatsApp. Sem call center e sem cadastro.

### Extensões
- **Sitelinks:** Cotação para empresa · Não tenho CNPJ · Como funciona · Dúvidas frequentes
- **Frases de destaque:** A partir de 2 vidas · Atendimento humano · Corretora SUSEP · Todo o estado de SP
- **Snippet estruturado** (Tipos): Empresarial · Adesão · Odontológico
- **Chamada:** (11) 92612-0656, restrita ao horário de atendimento
- **Localização:** só se a praça for a Baixada; em praça distante, endereço de Santos derruba a confiança

---

## 6. Marca "Amil" · o que trava e por quê

Todo o G1 e os títulos que citam Amil dependem de **autorização escrita da operadora**. O
registro SUSEP habilita a intermediar; não autoriza usar a marca em anúncio. São coisas
separadas, e a segunda é a que derruba conta.

Enquanto não houver autorização documentada:
- Rodar apenas G2, G3 e G4, sem "Amil" no título do anúncio.
- Manter o disclaimer de não-operadora na LP (já está no rodapé e na FAQ).
- Não usar "Amil" no domínio. Domínio com marca de terceiro é o caminho mais rápido para
  notificação, e ele já tem histórico de domínio com nome de operadora nas páginas antigas.

---

## 7. Conversões

| Evento | Onde | Como |
|---|---|---|
| `clique_whatsapp` | LP, todos os botões e o formulário | GA4 → importado como conversão no Ads |
| `formulario_qualificado` | envio do formulário de 5 campos | conversão **principal** · é o lead com dado |
| Lead virou proposta | fora do site | upload offline quando houver volume |

O formulário qualificado é o que a otimização deve perseguir, não o clique cru no WhatsApp.
Clique no botão flutuante é barato de gerar e caro de atender.

**Lances:** começar em Maximizar Cliques com CPC teto, migrar para Maximizar Conversões depois
de ~30 conversões registradas. Smart Bidding sem histórico só entrega volume caro.

---

## 8. Verba

Não dá para prometer custo por lead antes do primeiro dado, o número de R$ 35 que circulava
na estratégia antiga era de outra praça e outro produto, e repetir isso agora é criar
expectativa que a conta pode não sustentar.

**Método de divisão quando a verba chegar:**
1. Reservar 60% para a praça de maior volume, 40% dividido entre as outras duas.
2. Piso operacional por praça: verba diária que permita pelo menos ~10 cliques/dia. Abaixo
   disso a campanha não junta dado suficiente para otimizar e só queima orçamento devagar.
3. Se a verba total não cobrir o piso em três praças, **abrir só duas**. Sempre.
4. Revisão no dia 14: a praça com pior custo por lead qualificado perde verba para a melhor.

---

## 9. Rotina das primeiras duas semanas

| Quando | O quê |
|---|---|
| D0 | Subir campanhas pausadas, revisar tudo, ativar de manhã |
| D1, D3, D5… | Termos de pesquisa e negativas |
| D3 | Primeira leitura de CPC e índice de qualidade por palavra-chave |
| D7 | Cortar palavra-chave sem clique e anúncio com CTR muito abaixo do grupo |
| D14 | Redistribuir verba entre praças, decidir o que abre e o que fecha |
| Mensal | Relatório para o cliente na data combinada |

---

## 9b. Exclusão de geografia · conflito interno da carteira

**Excluir Sorocaba e região (DDD 15) da segmentação, em qualquer cenário.**

`_memoria/empresa.md` registra que a operação da Conplan atua exclusivamente no interior de SP,
Sorocaba e região, e que não há conflito com a Audrey justamente porque as praças são
independentes. Uma campanha de "estado de São Paulo" sem exclusão geográfica quebra isso: as
duas contas passam a disputar o mesmo leilão, o CPC sobe para os dois lados e o prejuízo é da
casa, não do cliente.

Isso é decisão nossa de operação, não assunto de negociação com ele. Entra como exclusão de
local na campanha, sem virar tema de conversa.

---

## 10. Como avaliar as praças que ele responder

Quando as cidades chegarem, checar cada uma antes de subir:

- **Volume de busca** no Planejador para os termos do G2 naquela cidade.
- **Rede credenciada da operadora** existe e é boa ali? Anunciar onde a rede é fraca gera lead
  que não fecha, e queima a verba duas vezes, no clique e no tempo do time comercial.
- **Ele atende bem essa praça?** Argumento local vale mais que verba na conversa do WhatsApp.
- **Concorrência de corretora nacional**, quanto maior a cidade, mais caro o clique.

Se ele responder "o estado inteiro", a resposta é a do §8, item 3: começa por duas.
