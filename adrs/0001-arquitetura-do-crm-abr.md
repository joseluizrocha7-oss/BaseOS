# ADR 0001 · Arquitetura do CRM da ABR Corretora

- **Data:** 2026-08-23
- **Status:** Aceita
- **Código:** `A virada/CRM ABR` (fora do workspace, conforme a regra do BaseOS)
- **Decide por:** José (Rocha Digital Studio)

---

## Contexto

A ABR quer um painel onde os leads fiquem salvos, os corretores tenham acesso e
um kanban leve o lead até o fechamento. Levantamento completo em
`saidas/painel-leads-crm-corretoras-2026-08-23.md`.

O ponto de partida não foi zero: existe `A virada/CRM Conplan`, um Next.js 15 com
Drizzle e Postgres, com o modelo de domínio correto de corretora de saúde
(operadoras, tabelas de preço, leads com origem de campanha, comissões por
parcela, renovações). Faltavam duas peças: login e entrada automática de lead.

Decisão do cliente: seguir com um CRM da ABR primeiro, e avaliar a Conplan
depois. A Resolutiva ainda não fechou.

---

## Decisões

### 1. Partir do código existente, em projeto separado

`CRM ABR` nasceu como cópia de `CRM Conplan`, **sem** `.env.local`, `.git`,
`.vercel` e identidade visual do outro cliente. Banco novo, deploy novo,
histórico novo.

**Por quê:** o modelo de domínio é a parte cara e ela já estava certa. Começar do
zero jogaria fora esse trabalho; compartilhar o projeto misturaria dado de dois
clientes.

**Defeitos herdados corrigidos na origem:** o build nunca passava limpo
(`params` como Promise no Next.js 15), dois arquivos de seed usavam estados que
não existem no schema (`prospecção`, `budget`, `closed`), a pasta de migration
criava tabelas de um SaaS de marcenaria (`crm_clients`, `projects`, `tenants`), o
botão de compartilhar dizia "nossa marcenaria" e o cliente do banco caía num
`postgres://user:pass@host/db` falso quando faltava a variável de ambiente.
**Os mesmos defeitos estão no CRM da Conplan.**

### 2. `corretora_id` desde a primeira migration, mesmo com uma corretora

Toda tabela de dado carrega `corretora_id`. Hoje há uma linha só.

**Por quê:** a coluna custa duas horas agora e uma migração de base viva com dado
sensível depois, mais a reescrita de toda regra de acesso. O cliente foi avisado
e concordou.

### 3. Banco: Neon em `aws-sa-east-1` (São Paulo)

**Por quê:** o CRM guarda dado que revela saúde. A Neon tem região em São Paulo
em disponibilidade geral desde 28/02/2025, e a documentação usa a frase "keep
your data within Brazil".

**Irreversível:** a região é escolhida na criação do projeto e não pode ser
alterada. Trocar exige recriar e migrar, com indisponibilidade proporcional ao
tamanho da base. *Criar o projeto na região certa é a única janela.*

**Plano:** entrar direto no Launch, sem passar pelo Free. O Free dá 6 horas de
janela de restauração e 0,5 GB por projeto, o que não sustenta dado de saúde. O
Launch não tem mensalidade fixa nem mínimo desde dezembro de 2025.

**Ressalva honesta:** a Neon **não declara conformidade com a LGPD** em nenhuma
página oficial. Ela oferece DPA, SOC 2, ISO 27001 e framework GDPR. A adequação à
LGPD continua sendo obrigação de quem opera o CRM, não selo do fornecedor. Não
vender ao cliente que "o banco é LGPD compliant".

**A confirmar por escrito com a Neon:** se os backups internos de continuidade
dos projetos em `sa-east-1` permanecem em `sa-east-1`. A documentação pública não
fecha esse ponto.

### 4. Hospedagem: Vercel, plano Pro

**Por quê, e isso não é otimização:** o plano Hobby **proíbe uso comercial** em
texto expresso dos Termos de Serviço, seção 4, e o **DPA da Vercel só existe a
partir do Pro**. Um CRM pago hospedado no Hobby acumula violação de termos e
ausência de contrato de operador para a LGPD ao mesmo tempo.

**Não comprar** o Advanced Deployment Protection de US$ 150/mês: entrega senha
única compartilhada, sem identidade por corretor e sem trilha de auditoria. Não
serve como autenticação de CRM nem como evidência de controle de acesso.

### 5. `vercel.json` com `regions: ["gru1"]`

Sem isso, as funções rodam em Washington enquanto o banco está em São Paulo:
cerca de 113 ms de rede por consulta, e dado de saúde atravessando fronteira sem
necessidade. Aplicado.

### 6. Autenticação: Better Auth, no mesmo Postgres

**Por quê:** o Auth.js v5 continua em beta depois de três anos, e o próprio
projeto passou a fazer parte do Better Auth, com orientação de começar projeto
novo lá. Better Auth é MIT, self-hosted, tem adapter oficial de Drizzle e mantém
a fonte da verdade dos usuários no mesmo banco.

**Descartados:** Clerk (identidade em infraestrutura nos EUA sem opção de região,
US$ 100/mês pelo add-on que dá papel customizado, MFA fora do free); Supabase
Auth (obrigaria um segundo Postgres); Cloudflare Access (exige o domínio
proxiado pela Cloudflare, a Vercel desaconselha proxy reverso na frente dela, e
entrega só perímetro: a tabela de usuários e a regra de carteira continuariam
sendo código a escrever).

**Sem cadastro público.** `disableSignUp: true`. Usuário entra por
`npm run criar-usuario`. Senha mínima de 12 caracteres, sessão de 12 horas.

**Simplificação consciente:** usamos `additionalFields` (`corretoraId`, `papel`,
`ativo`) em vez do plugin `organization`. Para duas pessoas criadas à mão, o
plugin é overhead e o isolamento resultante é o mesmo. Revisitar quando houver
auto-atendimento de múltiplas corretoras.

### 7. A autorização mora na Data Access Layer, não no middleware

`src/lib/dal.ts`, com `import "server-only"` e `verifySession` memoizado por
requisição. Toda Server Action e todo Server Component chamam `exigirSessao()` na
primeira linha.

**Por quê:** Server Action é endpoint POST público. Quem tem o id da action a
invoca com qualquer argumento. O middleware só faz checagem otimista de cookie,
sem consultar banco, e a action herda o controle de acesso da página onde vive:
liberou ler a página, liberou invocar toda action dela. O `middleware.ts` existe
só para redirecionar, e o arquivo diz isso em maiúsculas.

**Regra que não se quebra:** o `corretorId` do filtro sai **sempre da sessão**,
nunca de argumento recebido pela action. Argumento é entrada hostil.

`escopoDeLeads()` devolve sempre um `SQL`, nunca `undefined`, de propósito: uma
função que às vezes não devolve filtro torna fácil escrever a consulta que vaza
carteira sem perceber.

### 8. Conteúdo clínico não entra no painel

A Declaração Pessoal de Saúde é preenchida e assinada no sistema da operadora. O
CRM guarda `dpsAssinadaEm` e `temCpt`, nada mais.

**Por quê:** nenhuma norma da ANS cria dever de guarda desses dados pelo corretor.
Guardar é passivo puro sem contrapartida. O CRM da Conplan tem hoje um campo
`health_notes.cid_notes` com anotação de CID.

### 9. Dez colunas de funil, não catorze

`novo · qualificado · cotacao_enviada · negociacao · documentacao ·
dps_assinatura · em_analise · pendencia · aguardando_vigencia · vigente` mais
`perdido`. Onboarding, janela de estorno e renovação existem como data no card.

**Por quê:** kanban largo numa operação de duas pessoas vira painel que ninguém
preenche, e isso é pior que planilha: cria a ilusão de registro e as decisões
passam a ser tomadas em cima de dado incompleto. Cada coluna exibe o critério
objetivo de saída, porque funil sem critério vira opinião.

### 10. Perda exige motivo em lista fechada

Mover para `perdido` sem motivo é recusado no servidor, e a interface abre um
diálogo antes de soltar o card.

**Por quê:** sem motivo registrado, o funil não responde por que a campanha não
converte, e a decisão de verba passa a ser tomada no chute. É exatamente o dado
que a Rocha Digital precisa para justificar a gestão de tráfego.

### 11. LGPD como estrutura, não como política no papel

- `consentimentos`: append-only, com texto exibido, versão da política, IP e user
  agent gravados **no mesmo POST**. O art. 8 §2º põe o ônus da prova no
  controlador, e o que vale é a redação do momento do aceite.
- `leads.baseLegal`: sobe de `art7_V` para `art11_II_d` assim que entra
  informação que revele saúde. O rol do art. 11 é taxativo e **não reproduz**
  execução de contrato.
- `auditoria`: grava os **nomes** dos campos tocados, nunca os valores. Copiar o
  registro inteiro criaria uma segunda cópia dos dados pessoais, fora do expurgo,
  o que piora a exposição em vez de melhorar.
- `leads.expiraEm` e `solicitacoesTitular`: prazo de descarte e pedido do titular
  como estrutura. A rotina que executa o expurgo ainda **não** foi escrita.

### 12. Verificação mecânica, não disciplina

`npm run verificar` falha o build se qualquer Server Action exportada não chamar
uma guarda, se um schema de entrada aceitar `corretoraId`/`corretorId`, se um
componente de cliente importar a DAL ou o banco, ou se aparecer campo de conteúdo
clínico no schema. Testado com uma action sem guarda injetada de propósito:
acusa.

---

## Consequências

**Positivas:** o isolamento por corretora está no schema desde o dia zero; a
entrada de lead grava origem e consentimento sem depender de ninguém digitar; a
regra de acesso tem um ponto único; a violação da regra falha no `npm run
verificar` e não em produção.

**Negativas e assumidas:**

- Vercel Pro passa a custar US$ 20/mês, que hoje não tem linha no contrato.
- O painel é manutenção perpétua: login, backup, pedido de exclusão de titular,
  incidente com prazo de 3 dias úteis. Sem linha de manutenção, vira suporte de
  graça por tempo indeterminado.
- A Rocha Digital vira **operadora** com responsabilidade solidária (art. 42 §1º,
  I). Decidindo sozinha onde hospedar, o que logar e quanto reter, ou usando a
  base para finalidade própria, vira controladora. Rótulo em contrato não protege
  quem age como controlador. **Falta o DPA entre agência e corretora.**
- Sem WhatsApp integrado, o corretor opera duas telas. É consciente: rota não
  oficial (Evolution API, Z-API, WPPConnect) viola os Termos do WhatsApp Business
  e põe em risco o número da corretora.

---

## Pendente antes de entrar dado real

1. Criar o projeto Neon **em `aws-sa-east-1`**. Irreversível.
2. Subir a Vercel para Pro e ligar Deployment Protection até o login estar no ar.
3. Rodar `npm run db:migrate` e `npm run criar-usuario`.
4. Escrever a rotina de expurgo (`expiraEm`) e o atendimento ao titular.
5. Assinar o DPA entre Rocha Digital Studio e ABR Corretora.
6. Publicar a política de privacidade que o `versaoPolitica` referencia.
7. Ligar a landing page em `/api/lead` e definir `LEAD_ORIGENS_PERMITIDAS`.
8. Puxar do contrato de corretagem da ABR, por operadora: quando cai o
   agenciamento e como escalona o estorno. Sem isso o módulo financeiro é chute.

## A decidir com leitura jurídica

O art. 11 §4º veda comunicação de dado de saúde entre controladores com objetivo
de vantagem econômica, com exceções que não incluem intermediação comercial.
Corretora que repassa lead com informação de saúde à operadora e recebe comissão
cai exatamente nessa descrição. Não há manifestação da ANPD sobre lead de
corretor. Isso precisa ser resolvido antes de desenhar exportação e integração.
