# Painel de leads, kanban e CRM para corretora de saúde

**Documento interno. Não entregar ao cliente.**
Data: 2026-08-23 · Cliente: ABR Corretora (Audrey) · Alcance: também Conplan e Resolutiva

---

## Resumo em cinco linhas

1. O CRM já existe. Está em `A virada/CRM Conplan`, tem 2.180 linhas, modelo de dados correto de corretora de saúde e kanban funcionando. Faltam duas peças: login e entrada automática de lead.
2. Esse mesmo CRM **não tem uma linha de autenticação** e está ligado a um projeto na Vercel, guardando um campo de anotação clínica. Se o deploy estiver público, é exposição ativa. Conferir hoje, antes de qualquer discussão de produto.
3. Não existe no mercado brasileiro um CRM de plano de saúde barato, verificável e com API. Os baratos são de fornecedor não identificável; os sérios não publicam preço.
4. Há três corretoras na carteira (Conplan, Resolutiva, ABR). Isso transforma "custo de projeto" em "produto com três clientes", e é o único argumento que sustenta construir.
5. Antes de investir horas, provar em 30 dias que a dupla da ABR move card. Corretora que não preenche planilha também não preenche painel.

---

## 1. O que já existe na casa

### `A virada/CRM Conplan`

Next.js 15 + React 19 + Drizzle + Postgres (Neon), publicado na Vercel.

Módulos prontos: dashboard, leads, detalhe do lead, pipeline kanban com arrastar e soltar, operadoras, tabelas de preço, renovações, financeiro (comissões), importador CSV.

O modelo de dados está certo para o nicho, o que é a parte difícil:

| Tabela | O que guarda |
|---|---|
| `operators` | operadoras, com região |
| `plan_tables` | tabelas de preço por operadora, com tipo PME / Adesão / Individual, PDF e data de vigência |
| `leads` | contato, CNPJ, tipo de plano, operadora, **source**, **campaign**, status, vidas, início de contrato, data de renovação |
| `lead_events` | histórico e tarefas com prazo |
| `health_notes` | carência e **anotação de CID** |
| `commissions` | parcelas com valor esperado, data esperada, valor pago, data de pagamento |

Kanban atual, seis colunas: Novos Leads · Em Atendimento · Cotação/Negociação · Assinatura/Implantação · Fechado/Ativo · Perdido.

O campo `assigned_to` existe no banco e **não é usado em lugar nenhum da interface**. Ou seja, o conceito de "corretor dono do lead" ainda não existe.

### `A virada/Conplan leads`

Segunda tentativa, bem mais fina: kanban em cima de Google Sheets. Também sem login.

### Integrações de WhatsApp já escritas

`Smart Zap`, `whats intelligence`, `rocha-digital-bot` e `zapzap`. Todas em **API não oficial** (Evolution API, whatsapp-web.js, ambas sobre Baileys). Ver seção 5.

---

## 2. O problema que precisa ser resolvido hoje

O código do `CRM Conplan` não tem autenticação em lugar nenhum: não existe rota de login, não existe `middleware.ts`, e nenhuma das Server Actions verifica sessão antes de gravar. `updateLeadStatus`, `updateHealthNotes` e `getLeadDetail` são endpoints POST alcançáveis por qualquer um que tenha a URL.

Se o deploy na Vercel estiver com Deployment Protection desligada, que é o padrão para produção, a base inteira de leads da Conplan está legível e alterável por quem descobrir o endereço. E não é só nome e telefone: `health_notes.cid_notes` é anotação clínica, que a LGPD trata como dado pessoal sensível (art. 5º, II).

**Confere ainda hoje:** Vercel → projeto → Settings → Deployment Protection. Se estiver `Disabled`, ou liga a proteção, ou tira o projeto do ar até ter login.

Isso não é um achado teórico. É a mesma família das três infrações que a ANPD apurou em julho de 2026 contra o Instituto Saúde e Cidadania: ausência de medidas de segurança, falha de comunicação aos afetados e dados do encarregado indisponíveis.

---

## 3. Referências de mercado, o que a pesquisa achou

Seis frentes pesquisadas e checadas por um verificador independente. O resumo honesto: **o nicho não tem um vencedor barato e confiável.**

### Verticais de plano de saúde

| Produto | Preço | Veredito |
|---|---|---|
| **B2Cor** (AgenciaLink) | não publicado, só videochamada | O mais maduro do nicho. Kanban confirmado, app com marca do cliente, simuladores de saúde. Contra: produto fragmentado em muitas siglas, o que costuma virar cobrança modular |
| **Corretor Studio** | não publicado | Posicionamento mais exato da lista: feito só para corretor de plano de saúde, funil em kanban e tabela, WhatsApp com contexto do lead. Contra: sem multicálculo, sem comissões, fornecedor novo |
| **SixVox** | não publicado | Desenhado para o ciclo do lead até o pagamento da comissão, que é a dor real. Material público raso demais para avaliar |
| **Digital Controle** | R$ 790 o primeiro usuário mais R$ 109 por adicional | Fora da economia da conta. Cinco pessoas dá cerca de R$ 1.226/mês, quase toda a mensalidade de gestão |
| **hubtmz / Hub360** | R$ 39,90 a R$ 99,90 por usuário | No papel é o encaixe perfeito. Na prática **não tem CNPJ localizável**. Não colocar carteira de cliente nisso |
| **CRM Corretor** (.top) | R$ 59 por usuário | **CNPJ placeholder 00.000.000/0001-00 no rodapé.** Descartar |
| **Segfy, TEx, SGCOR** | vários | Não atendem saúde. O único item "saúde" da Segfy é plano de saúde **pet** |
| **Quiver EB** | Quiver IN R$ 99/usuário (release de 2022) | Ao contrário do que se diz, a Quiver tem produto de saúde: gestão de benefícios com integração por API a SulAmérica, CNU e Bradesco. Ressalva: as URLs do EB hoje dão 404, sinal de reorganização de portfólio |

### O cotador, que é outra categoria

**Painel do Corretor (Agger), R$ 79 por licença/mês**, cotações ilimitadas, mais de 750 operadoras de saúde numa tela, cobre adesão, PF e PME, envia por WhatsApp. Não é CRM: não gerencia carteira e não tem API pública. **Complementa qualquer rota, não substitui nenhuma.** A conta real da corretora é cotador MAIS CRM, e nenhum comparativo do mercado mostra essa soma.

### Generalistas, o degrau de entrada

| Produto | Preço | O furo |
|---|---|---|
| **Agendor Gratuito** | R$ 0, 3 usuários | Tem API aberta (recebe o lead da LP automaticamente). Mas 1 funil só, sem controle de privacidade: **todo mundo vê tudo** |
| **RD Station CRM Free** | R$ 0, 4 usuários | Kanban e WhatsApp nativo no plano zero. Mas **sem webhook e sem API**: o lead teria que ser digitado à mão, que é a causa número um de abandono de CRM |
| **Agendor Pro** | R$ 59/usuário | Degrau mais barato que junta multi funil, níveis de acesso por equipe, privacidade e API, sem mínimo de licenças |
| **Pipedrive Lite** | USD 14/usuário | Melhor kanban da lista, visibilidade por dono do registro e webhooks já no plano de entrada. Perde por cobrar em dólar e não ter WhatsApp nativo |
| **Kommo** | R$ 66/usuário via parceiro | Melhor integração de WhatsApp, API oficial da Meta inclusa. Bloqueio: **mínimo de 6 meses pagos adiantado** |
| **Bitrix24 Free** | 1 a 2 usuários | Não serve mais para equipe. Primeiro pago é R$ 399/mês |

### No-code, o bloco que perde inteiro

Airtable, Notion, Baserow, NocoDB, AppSheet e Glide perdem todos no mesmo requisito: **permissão por linha**. No Airtable o caminho usual é Interface com filtro, que é conveniência de visualização e não fronteira de segurança. No NocoDB o row level security só começa no Business. No Baserow o kanban nem está no gratuito.

---

## 4. O kanban que o nicho realmente pede

O funil do corretor de saúde **não termina na assinatura.** Ele fecha quando a operadora implanta, a vigência começa e a primeira mensalidade compensa, porque é esse pagamento que costuma liberar a comissão, e é o cancelamento cedo que gera estorno.

Colunas, com o critério objetivo de saída:

1. **Lead novo** · sai quando o lead responde e a origem de campanha está gravada. Três tentativas sem resposta, vai para Perdido com motivo.
2. **Qualificado e elegibilidade conferida** · idade de cada vida, número de vidas, cidade, orçamento, plano anterior. PME: CNPJ conferido na Receita. Atenção, regra dura: a RN ANS 557/2022 art. 9º exige do empresário individual regularidade cadastral por no mínimo **6 meses**, o que reprova negócio recém aberto. Pular essa checagem é o erro mais caro do funil, porque a reprovação só aparece semanas depois.
3. **Cotação enviada** · comparativo por escrito com preço por vida, rede credenciada, acomodação, coparticipação, carência e validade da tabela. Cliente compra hospital, não tabela.
4. **Negociação e follow-up** · aqui se decide entre **redução de carência** (liberalidade comercial da operadora) e **portabilidade** (direito do beneficiário, RN ANS 438/2018), porque exigem documentos diferentes. É a etapa em que mais se perde venda por desorganização.
5. **Documentação em coleta** · checklist por beneficiário. Cartão CNPJ com no máximo 90 dias, contrato social ou CCMEI, comprovante de vínculo, e no caso de redução de carência o plano anterior não pode estar cancelado há mais de 60 dias.
6. **DPS e assinatura** · **o conteúdo clínico não entra no painel.** Só o flag "DPS assinada" e a data. A RN ANS 162/2007 exige identificação, CPF e assinatura do intermediário que presenciou o preenchimento.
7. **Transmitida, em análise** · protocolo gravado. Prazo típico até 10 dias úteis após documentação completa.
8. **Pendência da operadora** (coluna de exceção) · coluna de resgate, não de espera. Sem ela, a pendência se esconde dentro de "em análise" e a venda cai por silêncio. SLA próprio de 48 horas.
9. **Aprovada, aguardando vigência** · vigências coletivas costumam ser dias 1, 10 e 20. Se veio por portabilidade, alerta obrigatório: o beneficiário tem **5 dias para cancelar o plano de origem contados do início de vigência do destino**, não da assinatura (RN 438/2018 art. 18). Errar isso faz o cliente cumprir carência nova.
10. **Vigente com primeira mensalidade paga** · só aqui existe receita previsível. Primeiro boleto não pago é a queda mais comum e mais silenciosa.

11 a 14. **Onboarding, janela de estorno, comissão a receber, renovação** · abrir depois que a disciplina existir.

**Recomendação prática: começar com as dez primeiras.** Kanban de 14 colunas numa operação de duas pessoas vira painel que ninguém preenche, e isso é pior que planilha, porque cria a ilusão de registro e as decisões passam a ser tomadas em cima de dado incompleto.

### Campos que o card precisa carregar desde o primeiro dia

Origem (utm_source, utm_medium, utm_campaign, utm_term, gclid e página de entrada, gravados pelo servidor antes de qualquer digitação) · consentimento com texto exibido, versão da política, data, hora e IP no mesmo POST · base legal do registro · telefone WhatsApp como chave de deduplicação · cidade e CEP · modalidade · número de vidas · idade de cada beneficiário · CNPJ com situação e data de abertura · plano anterior · **corretor responsável, que é a chave de permissão por linha** · data da última movimentação · motivo de perda em lista fechada · `data_expurgo` com rotina automática de descarte · log de acesso ao registro.

---

## 5. Coisas que precisam ser ditas antes de decidir

### A entrada do lead vale mais que o kanban

Hoje o lead cai no WhatsApp e morre lá. Enquanto for assim, qualquer CRM depende de alguém transcrever, e duplicação de trabalho é a causa mais comum de abandono de CRM. **A peça de maior valor e menor custo é o Worker que grava o lead no banco no mesmo POST do formulário da LP.** Ela vale independentemente de qual painel ganhar.

### WhatsApp não oficial não pode ir para produto de cliente

As quatro integrações que existem aqui usam Evolution API ou whatsapp-web.js, ambas sobre Baileys. Isso **viola literalmente os Termos de Serviço do WhatsApp Business**, que proíbem usar aplicativos que interajam com os Serviços Empresariais sem consentimento prévio por escrito da Meta. O que está em risco é o número e a base de contatos inteira da corretora. Para uso interno é escolha dele; dentro de um produto entregue e cobrado, não dá.

*(Nota de honestidade: não afirmar em proposta que o banimento é permanente e sem recurso. Isso não foi verificado, o WhatsApp opera fluxo público de contestação, e uma afirmação dessas contestada derruba a credibilidade do resto. O argumento contratual sozinho já basta.)*

### A conta do WhatsApp muda em 1º de outubro de 2026

A Meta passa a cobrar a **mensagem de serviço**, que é exatamente a resposta livre do corretor dentro da janela de 24 horas, hoje gratuita. Corretagem vive de conversa humana longa: uma negociação de 40 mensagens passa a custar 40 tarifas onde hoje custa zero. As tarifas finais por país só saem até 1º de setembro de 2026, então qualquer número fechado hoje é provisório. Continua gratuita a janela de 72 horas do free entry point, ou seja, lead que chega por anúncio Click to WhatsApp, o que favorece justamente este modelo.

### LGPD: o enquadramento do projeto muda

Não é melhoria de processo, é **regularização de uma exposição que já existe**. Controlar lead de plano de saúde em Google Sheets, com o lead caindo no WhatsApp sem registro, já é tratamento de dado que revela saúde sem controle de acesso, sem log, sem prazo de descarte e com transferência internacional sem cláusulas padrão.

Pontos que decidem arquitetura:

- **Não existe base legal de "execução de contrato" para dado sensível.** O rol do art. 11 é taxativo e não reproduz o art. 7º, V. Nem para cliente já contratado.
- **Legítimo interesse não vale para dado sensível.** Guia Orientativo da ANPD de 02/02/2024. Prospecção ativa e remarketing com informação de saúde não têm amparo.
- **Não usar "tutela da saúde" como base.** O art. 11, II, "f" é exclusivo de profissional de saúde, serviço de saúde ou autoridade sanitária. Corretora não é nenhuma das três. É o erro mais comum em política de privacidade de corretora.
- **Tratar como sensível o que revela saúde, não só o que se chama de saúde** (art. 11 §1º). Idade de cada beneficiário mais composição familiar coletadas para cálculo de preço, operadora atual e motivo da troca entram nessa leitura.
- **Art. 11 §4º:** é vedada a comunicação entre controladores de dado de saúde com objetivo de obter vantagem econômica, com exceções que não incluem intermediação comercial. Consequência de produto: o painel não pode exportar nem repassar lead com informação de saúde para outra corretora nem para uso próprio da agência. **Isso precisa de leitura jurídica antes de desenhar exportação e integração.**
- **Papéis:** a corretora é controladora; a Rocha Digital é operadora, com **responsabilidade solidária** (art. 42 §1º, I). Se a agência decidir sozinha onde hospedar, o que logar e quanto reter, ou usar a base para finalidade própria, vira controladora. Rótulo no contrato não protege quem age como controlador.
- Precisa existir **contrato de operador (DPA)** entre agência e corretora, com lista de suboperadores, prazo de notificação de incidente menor que os 3 dias úteis da corretora, e eliminação com evidência no fim do contrato.
- **Encarregado:** agente de pequeno porte é dispensado de indicar, mas quem não indica mantém canal com o titular. Alerta: a Resolução CD/ANPD 2/2022 exclui do regime simplificado quem faz tratamento de alto risco, e "utilização de dados sensíveis" é um dos critérios. Painel de lead de saúde com volume relevante tende a perder a dispensa.
- Fiscalização já apontada para o setor: a ANPD assinou acordo de cooperação técnica com a ANS, colocou dado de saúde entre as ênfases do Mapa de Temas Prioritários 2026-2027 (Resolução CD/ANPD 30/2025) e já instaurou processo sancionador por vazamento de dados de saúde.

### O custo não está no contrato

A estimativa de 25 a 45 horas é do levantamento, não de fonte. A R$ 500 por landing page, o painel equivale a várias entregas e não tem preço definido. Ou entra como projeto pago à parte, ou come a margem dos R$ 1.500/mês, que é a única receita recorrente da conta. E o painel não morre no deploy: login quebrado, backup, pedido de exclusão de titular, incidente com prazo de 3 dias úteis. Sem linha de manutenção no contrato, vira suporte de graça por tempo indeterminado.

### Aprisionamento com o fornecedor sendo a própria agência

Se o painel é da Rocha Digital e o dado é da corretora, a saída precisa estar desenhada desde o início: exportação completa em formato aberto e eliminação com evidência. Senão qualquer conversa de reajuste passa a ter um refém em cima da mesa, e isso é ruim para os dois lados.

---

## 6. Recomendação

**Não começar do zero e não alugar. Terminar o que já está escrito, em quatro passos, com um portão em cada um.**

O argumento que decide não estava na pesquisa de mercado, estava na pasta: existem **três corretoras de plano de saúde na carteira** (Conplan em Sorocaba, Resolutiva em Curitiba, ABR em Santos) e um CRM com o modelo de dados correto já construído. Isso muda "custo de projeto para um cliente" para "produto com três clientes pagando manutenção". Nenhum CRM alugado devolve isso, e nenhum resolve comissionamento e estorno, que é a dor real da corretora de saúde.

| # | Passo | Prazo | Portão para seguir |
|---|---|---|---|
| 1 | **Fechar o buraco do CRM Conplan.** Proteção de deploy ligada hoje, e Cloudflare Access ou login antes de voltar ao ar | hoje | nenhum, é obrigatório |
| 2 | **Entrada automática de lead.** Worker grava nome, telefone, email, UTMs, gclid e consentimento com data, hora e IP, no mesmo POST da LP | 1 dia | vale independentemente do resto |
| 3 | **Provar disciplina, 30 dias.** A dupla da ABR usa o kanban de verdade: move card e preenche motivo de perda | 30 dias | se não moverem, para aqui e o assunto vira só o passo 2 |
| 4 | **Transformar em produto multi cliente.** Auth com carteira por corretor, isolamento por corretora, comissões e estorno | a orçar | só depois do portão 3, e com preço próprio no contrato |

**Antes de escrever a primeira linha do passo 4, verificar duas coisas:**

- **Onde o dado vai morar.** A lista de regiões do Cloudflare D1 (wnam, enam, weur, eeur, apac, oc) não tem opção na América do Sul. Se não houver região no Brasil, dado que revela saúde fica fora do país e exige as Cláusulas Padrão da Resolução CD/ANPD 19/2024, cujo prazo de adequação terminou em 23/08/2025. Isso pode ser critério eliminatório, não perda de diferencial. O Supabase tem região São Paulo (sa-east-1) por US$ 25/mês no Pro. O CRM Conplan já roda em Neon, que também precisa ter a região conferida.
- **Quantos corretores de fato.** A memória descreve duas pessoas na ABR (Victtor e Audrey). Toda conta feita para 4, 5 ou 10 usuários é hipótese e muda a recomendação inteira.

### Se o portão 3 reprovar

Cotador **Painel do Corretor a R$ 79/mês** para a cotação, mais o passo 2 para o lead não morrer, mais planilha. Custo de ordem de R$ 80/mês e nenhuma hora de desenvolvimento. É uma saída legítima, não um fracasso.

---

## 7. Perguntas para a Audrey antes de orçar

1. Quantas pessoas de fato vão usar o painel? Só você e o Victtor, ou tem mais alguém atendendo?
2. Vocês usam algum sistema hoje além de WhatsApp e planilha?
3. Quanto tempo leva, na média, da cotação enviada até a vigência começar?
4. Quais operadoras entram no painel primeiro? (Amil, Santa Saúde, Trasmontano, GNDI, Bradesco, SulAmérica)
5. Como é o comissionamento de cada uma: quando cai o agenciamento, e qual a regra de estorno se o cliente cancela cedo? **Isso vem do contrato de corretagem, não de blog.** Sem esse dado o módulo financeiro não pode ser escrito.
6. Quantas mensagens de WhatsApp uma negociação típica consome? (medir 30 dias antes de contratar qualquer plataforma, por causa da mudança da Meta em outubro)

## 8. O que ficou por confirmar

- Região do Cloudflare D1 na América do Sul, na documentação oficial, e a região do Neon usada pelo CRM Conplan
- Se o deploy do CRM Conplan na Vercel está de fato público
- Comportamento real do controle de acesso do Agendor Pro, em conta de teste. Nome de recurso em página de preço não é prova de comportamento
- Ciclo de cobrança do Agendor: a página carrega com "Anual" já marcado e o valor mensal não é confirmável na fonte
- Tarifa exata da Meta para o Brasil, no rate card em BRL a ser reemitido até 01/09/2026
- Se o repasse de lead com informação de saúde à operadora, remunerado por comissão, cai na vedação do art. 11 §4º. Não há manifestação da ANPD sobre lead de corretor
- Percentuais de agenciamento e estorno da ABR, que só saem do contrato de corretagem com cada operadora
- Concorrentes que apareceram nas buscas e não foram avaliados: Approvita, Wellbe, Hubcare, Zoho Bigin
