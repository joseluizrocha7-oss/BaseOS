# Decisões

> Registro cumulativo de decisões de negócio já tomadas pelo cliente, o que foi decidido,
> mudado ou descartado. Diferente de `estrategia.md` (retrato do foco atual, que é sobrescrito
> com o tempo), este arquivo só cresce: cada entrada fica registrada permanentemente, mesmo
> que uma decisão anterior seja revertida depois, nesse caso, marcar o status como
> "revertida" e adicionar a entrada nova, sem apagar a antiga.
>
> A IA consulta isso antes de sugerir algo, para não propor de novo uma estratégia, público,
> preço ou abordagem que já foi explicitamente descartada em conversa anterior.

---

## Como registrar

> Uma entrada por decisão, mais recente no topo:

```
### YYYY-MM-DD · Título curto da decisão
- **Decisão:** o que foi decidido, em uma frase direta
- **Motivo:** por que essa decisão foi tomada
- **Status:** ativa | revertida em YYYY-MM-DD
```

---

## Decisões registradas

### 2026-08-25 · Descoberto: `amilspsaude.com.br` é domínio usado, não domínio novo
- **Fato, apurado por RDAP do Registro.br e pelo Internet Archive:** o domínio foi operado por
  outra pessoa de pelo menos **2009 até 2025**. Em 2009 era "Amil Saúde Vendas, 11 2521-5905",
  corretora vendendo Amil em São Paulo. Em 2016 virou WordPress "Amil Planos de Saúde", com a
  expressao **"Central de Atendimento"** no topo. Caiu em algum ponto de 2025: o Bing tentou
  rastrear em 22/10/2025 e falhou no DNS. O registro atual é de **25/08/2026**.
- **Por que importa:** o domínio carrega 16 anos de URLs na memória do Google e do Bing, e
  histórico de links que ninguém auditou. O antecessor usava exatamente a linguagem de central
  de atendimento que a política de deturpação do Google proíbe, e não se sabe por que saiu do ar.
- **Medida já tomada:** `404.html` publicado. Antes disso, qualquer caminho inexistente
  respondia 200 servindo a home, o que transformaria cada URL antiga em cópia da home no índice.
- **Verificado em 25/08/2026:** Search Console mostra **nenhum problema** em Ações manuais e em
  Problemas de segurança. O passado do domínio não deixou penalidade herdada. Fica em aberto
  apenas se vale auditar o perfil de links antigo.
- **Status:** ativa

### 2026-08-25 · Domínio fica no CNPJ da Rocha Digital, em caráter temporário
- **Decisão:** `amilspsaude.com.br` permanece registrado no CNPJ **`63.772.893/0001-03`**, da
  Rocha Digital (José), e não no da ABR (`28.708.864/0001-81`) como estava previsto.
- **Motivo:** a Audrey estava com problema de senha no Registro.br e esperar destravaria o
  lançamento. Decisão do José em 25/08/2026, explicitamente temporária.
- **O que isso implica enquanto durar:**
  - Titular é dono. O domínio é ativo da Rocha Digital até a transferência, mesmo com a mídia
    paga pela cliente.
  - A renovação (vence **25/08/2027**) é responsabilidade do José. Esse domínio acabou de ser
    perdido pelo dono anterior justamente por expirar, então deixar vencer devolve ele ao mercado.
  - Quando a autorização de uso da marca Amil for pedida ao Google, ela é concedida ao
    anunciante. Titular do domínio, titular da conta 524-461-9943 e registro SUSEP contarem
    histórias diferentes é atrito a mais numa análise que já é sensível.
- **Pendente:** transferir a titularidade para o CNPJ da ABR quando a Audrey recuperar o acesso
  ao Registro.br.
- **Status:** ativa

### 2026-08-25 · CRM fora do domínio de campanha, com `/admin-leads` só apontando
- **Decisão:** o CRM da ABR vai morar em `crm.amilspsaude.com.br`, e
  `amilspsaude.com.br/admin-leads` é apenas um redirecionamento para lá, hoje 302.
- **Motivo:** o José pediu o painel no endereço `/admin-leads`. Exposto o risco de amarrar
  ferramenta interna a um domínio que carrega marca de terceiro e que tem plano B de migração
  registrado, ele escolheu a forma que entrega o endereço curto sem acoplar as duas coisas.
- **Consequência:** se o domínio precisar migrar, muda o alvo do redirecionamento e o painel
  continua de pé. Nenhuma sessão, marcador ou link salvo de corretor se perde.
- **Descartado:** proxy real no caminho (`basePath` no Next mais Worker na frente), por
  acrescentar peça móvel e refazer os dois lados no dia da migração.
- **Status:** ativa

### 2026-08-23 · Audrey opta por 1 landing page / portal unificado para todas as regiões
- **Decisão:** a campanha de tráfego pago da ABR Corretora utilizará uma única landing page / portal unificado cobrindo todo o Estado de SP (Capital, Grande ABC, Campinas, Sorocaba e Baixada Santista), sem divisão de tráfego em 3 landing pages separadas.
- **Motivo:** solicitação expressa do Audrey via WhatsApp em 23/08, preferindo centralizar todo o tráfego em uma página completa.
- **Status:** ativa

### 2026-08-23 · Marca oficial da operação: ABR Corretora e Hub Institucional
- **Decisão:** a corretora opera sob a marca e nome fantasia **ABR Corretora** (AUDREY B. DA SILVA CORRETORA DE SEGUROS E CIA LTDA, CNPJ 28.708.864/0001-81, fundada em 22/09/2017 em Santos/SP, liderada por Victtor Jonathan Rosa e Audrey B. da Silva). A página raiz (`/`) incorporará posicionamento institucional de autoridade, história e portfólio de planos.
- **Motivo:** correção de marca pelo cliente em 23/08 e fortalecimento de autoridade institucional para fechamento com empresas (PME/MEI), conformidade cadastral e posicionamento em motores de busca e IAs (GEO/AIO).
- **Status:** ativa

### 2026-08-23 · Domínio amilspsaude.com.br registrado mesmo com precedente de suspensão
- **Decisão:** registrar `amilspsaude.com.br` no CNPJ da Audrey (28.708.864/0001-81), com a
  Rocha Digital como contato técnico, e usá-lo como destino das campanhas de Amil.
- **Motivo:** decisão do José, reafirmada em 23/08 depois de exposta a evidência abaixo. A
  Audrey pediu a página com o logo da Amil e foi informada dos riscos por escrito no WhatsApp,
  com o link da política de deturpação do Google.
- **Evidência contrária, registrada para não se perder:** o projeto Corretora Saude guarda o
  arquivo `export-campanha-sorocaba-conta-suspensa.md`, da campanha `[CONPLAN] - AMIL -
  PESQUISA - SOROCABA`, conta **114-735-2259 suspensa**. A regra de compliance escrita depois
  daquela suspensão, em `ads/conplan-saude-pesquisa-sorocaba/README.md`, diz textualmente:
  *"Nunca use variações de `amil...` ou domínios não corporativos."* O domínio agora registrado
  é exatamente essa variação, na mesma operadora e na mesma praça.
- **Mitigações aplicadas na página:** logo da operadora sempre acompanhado da palavra
  "corretora credenciada", CNPJ e registro SUSEP 232146144 visíveis, disclaimer de não-vínculo
  no rodapé e na FAQ, nenhuma expressão do tipo "atendimento oficial" ou "plantão de vendas
  Amil", e nenhum ativo de outro cliente na pasta publicada.
- **Mitigação pendente, do lado do cliente:** autorização de uso de marca enviada pela Amil ao
  Google, e verificação de anunciante. Enquanto não houver, o grupo de anúncios de marca não sobe.
- **Plano B, se vier notificação ou reprovação:** as páginas são estáticas e geradas por
  template, então migrar para um domínio corporativo é trocar uma linha no `cidades.json`,
  reconstruir e configurar redirecionamento 301. Custo de horas, não de refazer o trabalho.
- **Status:** ativa

### 2026-08-22 · Escopo corrigido: cidade de São Paulo e preço por landing page
- **Decisão:** "Amil São Paulo" significa a **cidade** de São Paulo, não o estado. E cada
  landing page é uma entrega própria: R$ 500,00 mais R$ 50,00/mês de manutenção. Uma página
  para Campinas, por exemplo, custa outros R$ 500,00 mais R$ 50,00/mês.
- **Motivo:** correção do José em 22/08. A leitura anterior, de operação estadual com três
  páginas regionais inclusas no mesmo R$ 500,00, subestimava a entrega e o preço.
- **Consequência:** a gestão de R$ 1.500,00/mês cobre até três cidades sem acréscimo, então a
  expansão cobra a página e não a gestão. As páginas de ABC, Campinas, Sorocaba e Baixada ficam
  prontas no repositório e desligadas, cada uma valendo uma venda nova.
- **Status:** ativa

### 2026-08-22 · Domínio `amilspsaude.com.br` com estrutura por praça
- **Decisão:** registrar `amilspsaude.com.br` e servir a operação em subpastas por região ,
  `/`, `/abc/`, `/campinas/`, com `/sorocaba/` e `/baixada-santista/` prontas e desligadas.
- **Motivo:** decisão do José após exposição do risco. O domínio tem o termo de busca no nome
  e a estrutura por pasta concentra autoridade em um domínio só.
- **Risco assumido e registrado:** o domínio contém marca de terceiro (Amil). Exposição a
  notificação do titular, reclamação de marca registrada no Google Ads e regra da operadora.
  Mitigação adotada: nenhum logo da operadora, disclaimer de não-vínculo no rodapé e na FAQ,
  e site estático gerado por template, migração de domínio é reconstruir com uma linha
  trocada no `cidades.json` mais redirect 301.
- **Status:** ativa

### 2026-08-22 · `/sorocaba/` gerada mas desligada (conflito de carteira)
- **Decisão:** a página de Sorocaba fica pronta no repositório e fora do ar; não entra no
  sitemap nem recebe verba de mídia enquanto não houver decisão explícita.
- **Motivo:** a Conplan opera Sorocaba e região (DDD 15). Anunciar a Audrey na mesma praça
  colocaria dois clientes da casa disputando o mesmo leilão, elevando o CPC dos dois.
- **Alternativa em aberto:** se a Conplan não trabalha Amil, dá para conviver dividindo por
  camada de palavra-chave em vez de por geografia, marca para uma, genéricas para a outra.
- **Status:** ativa

### 2026-08-22 · Contrato fechado: LP + gestão de tráfego para Amil no estado de SP
- **Decisão:** Audrey fechou por telefone o pacote com a Rocha Digital, Landing Page por R$ 500,00 (entrega única), manutenção de R$ 50,00/mês e gestão de tráfego pago por R$ 1.500,00/mês. O foco da operação é **venda de Amil no estado de São Paulo**, não mais a LP do Plano Santa Saúde na Baixada.
- **Motivo:** produto de maior comissão (PME/CNPJ) e mercado estadual, muito maior que a praça da Baixada Santista. A LP do Santa Saúde sai do centro do ciclo.
- **Status:** ativa

### 2026-08-22 · Audrey também opera a Infinity Leads (agência de tráfego para corretores)
- **Decisão:** registrar que o mesmo contato (13 98850-9532) mantém a corretagem na Baixada e a **Infinity Leads** (`agenciainfinityleads.com.br` / `@infinityleads_`), assessoria de Google Ads e Meta Ads para corretores de plano de saúde em todo o Brasil.
- **Motivo:** o cliente conhece o serviço que está comprando e vende algo parecido para terceiros. Muda o tom da relação (par técnico, não leigo) e abre a possibilidade futura de entrega white-label para a carteira dele.
- **Status:** ativa

---

## 2026-08-23 · CRM proprio para a ABR, a partir do codigo da Conplan

**Decisao:** construir o CRM exclusivo da ABR primeiro; Conplan depois. A
Resolutiva (Curitiba) ainda nao fechou, entao a tese de "produto para tres
corretoras" ainda nao se sustenta: hoje e um cliente confirmado.

**Como:** `A virada/CRM ABR`, copiado de `A virada/CRM Conplan` sem credencial,
sem vinculo de deploy e sem identidade do outro cliente. Banco novo em Sao Paulo.

**Por que nao alugar:** nenhum CRM de plano de saude do mercado e barato,
verificavel e com API ao mesmo tempo. Os dois mais baratos do nicho nao tem CNPJ
localizavel. Detalhe em `saidas/painel-leads-crm-corretoras-2026-08-23.md`.

**Contra a recomendacao inicial:** eu sugeri provar em 30 dias que a dupla move
card antes de investir horas. O usuario optou por construir direto. Registrado
porque, se o painel nao for preenchido, a causa ja estava mapeada.

**Decisoes tecnicas com fonte:** `adrs/0001-arquitetura-do-crm-abr.md`.

**Ponto irreversivel:** a regiao do projeto Neon nao muda depois de criado.
Precisa nascer em `aws-sa-east-1` (Sao Paulo).

**Achado que vale para a Conplan tambem:** o CRM dela nao tem uma linha de
autenticacao (sem `middleware.ts`, nenhuma Server Action confere sessao) e guarda
`health_notes.cid_notes`, que e anotacao clinica. Alem disso o plano Hobby da
Vercel proibe uso comercial e nao tem DPA. Nao resolvido.

---

## CRM comeca so com Amil (2026-08-26)

**Decisao do usuario:** o CRM atende, por enquanto, apenas lead que quer plano
Amil. Cadastrada uma unica operadora, `Amil`, regiao Sao Paulo, PME a partir de
2 vidas.

**Por que isso e catalogo e nao codigo:** a ABR vende seis operadoras (Amil,
Santa Saude, Trasmontano, GNDI/NotreDame, Bradesco, SulAmerica, conforme
`_memoria/empresa.md`). Nada foi fixado em codigo: quando entrar a segunda
operadora, e uma linha na tela **Operadoras**, sem deploy. Fixar "Amil" no
codigo economizaria nada hoje e custaria uma refatoracao depois.

**Consequencia a vigiar:** a LP e as campanhas sao Amil, mas quem chega pedindo
outra operadora cai no mesmo funil. O lead entra normalmente; so o campo
Operadora da cotacao nao tera a opcao ate alguem cadastrar.

**Pendente com o usuario:** `regraComissao` e `janelaEstornoMeses` da Amil
ficaram em branco de proposito. Esses dois numeros saem do contrato de
corretagem, e comissao calculada com valor inventado vira cobranca errada.
Preencher em **Operadoras** quando o contrato estiver a mao.

---

## Autorizacao de marca da Amil: existe, e esta condicionada (2026-08-26)

**Documento em maos:** "Contrato de Autorizacao para Comercializacao de Produto
e Uso da Marca", v. 01-2019, assinado por DocuSign (envelope
`BFF6A4D4-BC17-4401-9692-E3EE80DAE211`).

- **Contratante:** AMIL ASSISTENCIA MEDICA INTERNACIONAL S/A, CNPJ
  `29.309.127/0001-79`
- **Contratada:** AUDREY B. DA SILVA CORRETORA DE SEGUROS E CIA LTDA, CNPJ
  `28.708.864/0001-81`, representada pelo socio administrador
- **Linhas autorizadas:** as tres marcadas, **Amil Facil**, **Amil** e
  **Amil One**

**O que o contrato NAO diz, e onde a resposta mora.** O item 3 define o uso das
marcas como "de acordo com as normativas de vendas vigentes" e o limite
geografico como "Nacional/Regional (de acordo com o produto)". O texto que vale
esta nos anexos, e **nenhum deles vem no PDF assinado**: os tres ficam na area
logada do corretor, no site da linha de produto Amil.

- **Anexo I, Produtos e Abrangencia Geografica:** e ele que diz ate onde a
  autorizacao alcanca
- **Anexo II, Remuneracao:** e a `regraComissao` que ficou em branco no cadastro
  da operadora no CRM
- **Anexo III, Guia Grupo Amil de Comunicacao Digital para Corretores:** e ele
  que governa dominio, logo e anuncio com a marca

**Exposicao concreta enquanto os anexos nao chegam:** a landing page afirma
"Corretora credenciada autorizada Amil para todo o Estado de Sao Paulo". A
parte "credenciada autorizada" o contrato sustenta; **"para todo o Estado de
Sao Paulo" nao tem documento por tras**, e quem define isso e o Anexo I. Se a
abrangencia real for menor, a frase e propaganda enganosa e descumpre o proprio
contrato que autoriza a marca.

**Correcao de um registro anterior:** a decisao de 22/08 diz, como mitigacao,
"nenhum logo da operadora". Nao e o que esta no ar: `img/amil-logo.webp`
responde 200 em producao e a marca aparece 86 vezes no template. A mitigacao
real e a de 23/08, logo sempre acompanhado de "corretora credenciada".

**Onde esta o risco de verdade:** nao e o Google. Anuncio reprovado custa uma
campanha; descumprir o guia de comunicacao da Amil custa o credenciamento, que
e o negocio inteiro. O Anexo III vem antes de qualquer discussao com o Google.

**Pagina de assinaturas (3 de 3):**

- **Vigencia por prazo indeterminado.** Nao vence e nao precisa de renovacao
- **Assinado em Sao Paulo, 30/11/2021.** Foro Sao Paulo/SP
- **Pela Amil:** Rodrigo Rosalin e Claudia Rizzo, os dois como procuradores
- **Pela ABR:** Aydrey Bernardo da Silva Rascio, cargo Socio
- **Item 8, Observacoes: em branco.** Nada foi negociado fora do formulario
  padrao, entao nao existe concessao especial de territorio no corpo do
  contrato. O que valer de abrangencia vem do Anexo I, e so dele

**Por que a data de 2021 nao tranquiliza.** O contrato se amarra as "normativas
de vendas vigentes" e a anexos descritos como a grade **vigente** na area
logada. A assinatura de 2021 nao congela as regras de 2021: vale o que a Amil
publica hoje. Copia antiga de anexo nao serve para nada, tem que ser a atual.

**Divergencia de nome a confirmar.** A empresa esta registrada como AUDREY B.
DA SILVA CORRETORA DE SEGUROS E CIA LTDA, e e assim que aparece na landing
page, nas propostas e aqui. A assinatura do contrato le **Aydrey Bernardo da
Silva Rascio**. Pode ser erro de digitacao no DocuSign ou nome civil diferente
do nome empresarial. Importa por causa da pendencia da SUSEP 232146144: se o
registro for da pessoa fisica e nao da empresa, o nome correto precisa estar
certo, e ele esta publicado na LP.

**Pendente com a Audrey:** baixar os tres anexos na area logada do corretor em
`amil.com.br` e mandar. Prioridade: III, I, II.

---

## O PDF de `dados/` sao tres documentos, e ele contradiz a LP (2026-08-26)

`CamScanner 26-08-2026 13.56.pdf` tem **10 paginas**, nao as 3 do contrato da
Amil:

- **Paginas 1 a 6:** Contrato Social, JUCESP protocolo `0.403.975/18-9`,
  registrado em 09/05/2018, assinado em Santos 06/02/2018, NIRE `3523104957-8`
- **Paginas 7 a 9:** o contrato de autorizacao de marca da Amil
- **Pagina 10:** documento de identidade do representante legal

**Serve para o que foi pedido?** Para a verificacao de anunciante do Google,
sim, e exatamente o par certo: ato constitutivo mais documento de identidade do
representante. Para a questao da marca, entrega o contrato da Amil, mas
continua **sem os tres anexos**, que e o que decide dominio e abrangencia.

**O que o contrato social diz, e que a landing page contradiz:**

1. **Nome empresarial.** O contrato social de 2018 registra
   `AUDREY B. DA SILVA E CIA LTDA`. O contrato da Amil, de 2021, e a LP usam
   `AUDREY B. DA SILVA CORRETORA DE SEGUROS E CIA LTDA`. Houve alteracao
   contratual entre 2018 e 2021 que **nao esta neste PDF**. Falta esse
   documento para provar o nome atual
2. **SUSEP.** O socio com registro de corretor de seguros e **Lucas Allan de
   Morais**, SUSEP/SP `20.2020234.2`. O socio administrador aparece no
   documento como *empresario*, nao como corretor. A LP publica
   "Responsavel Comercial e **Corretora Habilitada** SUSEP no 232146144"
   atribuindo o registro ao administrador. Ou `232146144` e o registro **da
   empresa** e a frase esta mal construida, ou a atribuicao esta errada. Em
   setor regulado, isso se confirma antes de publicar
3. **Fundadores.** A LP afirma "fundada em 2017 em Santos/SP por Victtor
   Jonathan Rosa e Audrey B. da Silva". O contrato social nao cita Victtor
   Jonathan Rosa: a empresa nasceu individual em 22/09/2017 e admitiu **Lucas
   Allan de Morais** como socio em 2018. Victtor pode ter entrado depois, mas
   nao existe documento aqui que sustente a frase publicada
4. **Genero.** O contrato social flexiona no masculino ("brasileiro, solteiro,
   empresario") e o proprio Jose escreve "o Audrey". A LP usa "Corretora
   Habilitada" e a memoria daqui vinha usando o feminino. Tratar no masculino,
   e corrigir a LP

**Cuidado com o arquivo:** o PDF contem documento de identidade, CPF e RG.
`dados/` esta no `.gitignore` e conferido: nada alem de `.gitkeep` entrou no
historico do git. Nao anexar esse PDF inteiro em e-mail para terceiro sem
necessidade; para o Google, sobem so as paginas pedidas.

---

### 2026-08-26 · Política de Privacidade publicada, versão 1.0

- **Decisão:** o site passa a ter política de privacidade em `/politica-de-privacidade/`, versão
  **1.0**, em vigor desde **26/08/2026**. Texto **curto**, no mesmo formato que a
  Conplan já usa, por escolha do José: três finalidades em lista, a promessa de não
  vender dados, o prazo de guarda e o canal de exclusão. Cerca de 300 palavras.
- **Chegou a existir uma versão longa** (10 seções, sumário, tabelas, base legal
  artigo por artigo) e ela foi **descartada**. Política que ninguém lê não informa
  ninguém, e o texto curto cobre o que a LGPD exige informar.
- **Motivo de existir:** os formulários coletavam nome, telefone e e-mail em 7
  páginas e o único aviso existente (no modal da home) apontava para
  `#diferenciais`, uma âncora da própria página, e não existia página nenhuma de política.
  O CRM já gravava, para cada lead, o texto do aceite, a versão da política, IP e
  user agent: a prova apontava para um documento inexistente.
- **O que o texto compromete a ABR a cumprir** (é obrigação, não copy):
  - **Não vender dados** e **não enviar nome, telefone e e-mail ao Google.** Hoje só
    vai o evento de conversão e cookie. Ligando *enhanced conversions*, a frase deixa
    de ser verdadeira e a política tem que mudar **antes**
  - **Apagar o lead 365 dias** depois do último contato. É o `retencao_lead_dias` que
    já está no banco, mas o expurgo do CRM **roda em simulação** e não apaga nada.
    O lead mais antigo é de 15/07/2026: o prazo só vence em julho de 2027, e até lá a
    exclusão real precisa estar ligada
  - **Atender pedido de exclusão** pelo WhatsApp (11) 92612-0656
- **O endereço é `/politica-de-privacidade/`**, e não `/privacidade/`. É o caminho que
  o visitante brasileiro tenta digitar e o que os outros sites do setor usam. O curto
  ficou como 301 em `public/_redirects`, para quem digitar não cair em 404.
- **Canal único é o WhatsApp de propósito:** o domínio publica `MX .` e `v=spf1 -all`,
  ou seja, declara que não recebe e-mail. Anunciar `contato@amilspsaude.com.br` como
  canal do titular seria publicar um endereço que não entrega.
- **Pendente com a Audrey:** ela precisa **ler e aprovar** o texto. É compromisso
  jurídico da corretora, não da agência.

### 2026-08-26 · Política publicada sem a aprovação prévia da Audrey

- **Decisão do José:** subir a política de privacidade para produção agora, sem
  esperar a Audrey ler e aprovar. Publicada em 26/08/2026, versão 1.0.
- **A recomendação era outra.** Eu havia dito que política de privacidade é
  compromisso jurídico da corretora, não da agência: o texto obriga a ABR a apagar
  lead parado em 365 dias, a atender pedido de exclusão pelo WhatsApp
  (11) 92612-0656 e a não mandar nome, telefone e e-mail para o Google.
- **Por que executar mesmo assim faz sentido:** o site já coletava contato em 7
  páginas **sem política nenhuma**, e o aviso do modal apontava para uma âncora da
  própria página. O risco de publicar o texto é menor que o de continuar coletando
  sem ele. Publicar primeiro e ajustar depois, se a Audrey pedir, é reversível: é
  editar uma página.
- **O que fica pendente mesmo com a página no ar:** a Audrey precisa ler e
  confirmar que consegue cumprir os três compromissos. Discordando de algum, o
  texto muda e a versão vira 1.1, com data nova. O aceite dos leads captados até lá
  fica guardado com a redação da versão 1.0, que é o certo.
