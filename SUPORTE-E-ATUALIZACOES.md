# Suporte e atualizações — BaseOS

Este documento acompanha o produto para deixar claro o que acontece depois da compra.

## Canal de suporte

Dúvidas de licença, instalação e integridade do BaseOS devem ser enviadas ao canal oficial usado na
compra ou ao endereço `suporteEmail` configurado em `baseos.config.json`. Ao escrever, informe:

- versão exibida em `baseos.config.json`;
- sistema operacional;
- texto ou captura do erro;
- resultado de `INICIAR-BASEOS.cmd -CheckOnly -Json` no Windows ou
  `./INICIAR-BASEOS.sh --check-only` no macOS/Linux.

O canal cobre instalação do template, funcionamento das rotinas próprias do BaseOS e aplicação de
atualizações. Customização de aplicações, contas de terceiros, APIs, campanhas, hospedagem e
credenciais do cliente não estão incluídas automaticamente. Não há promessa de prazo de resposta
neste documento; qualquer SLA comercial precisa estar escrito na oferta ou no contrato da compra.

## Como receber e aplicar atualizações

Uma versão nova é entregue pelo mesmo canal oficial usado na compra ou pela área de membros quando
ela estiver disponível. Nunca baixe uma atualização enviada por terceiro.

Para atualizar um workspace existente:

1. extraia a versão nova em uma pasta separada;
2. nessa pasta nova, rode `npm run sincronizar -- "C:\caminho\do\cliente"` para ver o relatório;
3. confira o que será alterado;
4. rode novamente com `--aplicar` para criar backup e aplicar as mudanças seguras;
5. abra o workspace do cliente e rode `/verificar`.

O sincronizador preserva `_memoria/`, identidade, conteúdo, sites, dados e arquivos exclusivos do
cliente. Arquivo de núcleo que o cliente editou não é sobrescrito silenciosamente: a versão nova
fica ao lado com sufixo `.baseos-novo` para comparação humana.

## Segurança

- O BaseOS não exige que dados de clientes sejam enviados a um servidor próprio do produto.
- Chaves e senhas devem permanecer em arquivos locais ignorados pelo Git.
- Publicação externa, pagamentos e mudanças destrutivas continuam dependendo de aprovação humana.
- Antes de uma atualização, mantenha o histórico Git local íntegro para que alterações possam ser
  desfeitas.
