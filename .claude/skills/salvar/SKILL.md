---
name: salvar
description: >
  Guarda alterações revisadas no histórico local e publica somente no destino
  autorizado. Dispare com "/salvar", "faz um commit", "guarda o que a gente fez",
  "backup" ou "sobe pro github".
---

# /salvar — Guardar trabalho e publicar com destino verificado

## Procedimento

1. Consulte o contexto de `_memoria/`, `baseos.config.json` e o estado Git. Use
   `git status --short`, `git diff` e `git diff --cached` para distinguir alterações
   desta entrega das alterações prévias do usuário. Não retire arquivos do staging
   sem autorização e não inclua alterações fora do escopo.
2. Se não houver repositório local, valide Git e a configuração antes de criar um
   com `git init`. Configure `git config --local core.hooksPath .githooks` também
   quando o histórico já existir. Não apague `.git`, não recrie histórico existente
   e não altere remotos para conseguir salvar.
3. Execute `/verificar` para o escopo da entrega e `npm run seguranca`. Examine os
   arquivos candidatos, incluindo arquivos novos, para não gravar credenciais ou
   dados privados indevidos. Falha de controle bloqueia o commit; não ignore hooks.
4. Adicione somente caminhos revisados: `git add -- <arquivo1> <arquivo2>`. Não use
   `git add -A` ou staging indiscriminado. Revise `git diff --cached --stat` e
   `git diff --cached`; o conjunto staged deve corresponder à entrega autorizada.
5. Faça commit com mensagem concreta. Se faltar identidade Git, use a identidade
   fornecida pelo usuário/configurada no ambiente; não invente autoria. Verifique
   o commit com `git show --stat --oneline HEAD`. Guardar localmente não exige URL
   de publicação.
6. Publique somente se o pedido ou a autorização anterior desta conversa cobrir o
   envio e seu destino. A mera existência de `origin` não autoriza push. Antes de
   enviar, execute o controle somente leitura, passando a URL autorizada:

   ```bash
   node scripts/publicacao.js --remote origin --expected-url <URL-autorizada>
   ```

   O preflight compara todos os destinos de push expandidos pelo Git; bloqueia um
   cliente apontando para o template mesmo com grafias HTTPS/SSH equivalentes.
   A cópia principal do template pode publicar no seu origin autorizado.
   Só após saída zero envie a branch/ref explícita para esse mesmo remoto. Não
   substitua o remoto, a URL ou a configuração Git entre o controle e o push.
7. Confirme o resultado remoto e informe separadamente commit local e publicação.
   Falha de rede não desfaz o commit e não permite afirmar que houve publicação.

## Novo remoto e restauração

- Criar repositório externo exige pedido específico. Para cliente, o padrão é privado.
  Crie primeiro sem `--push`, configure a URL confirmada, execute o preflight e então
  envie. Não presuma nome, conta ou organização nem crie substituto para remoto inacessível.
- `upstream` é referência do template, com push desabilitado. Não o habilite nem use
  outro nome de remoto para contornar a proteção. Cliente existente mantém seu origin.
- Na conversão inicial de uma cópia-modelo, `/instalar` executa o bootstrap que remove
  documentos internos, remotos e histórico herdados. Em workspace já convertido, o
  histórico do projeto é preservado. O primeiro commit acontece aqui, após revisão.
- Recuperação usa `git show <commit>:<caminho>` para examinar conteúdo e salvar cópia
  separada antes de mesclar. Nunca sobrescreva documentos atuais para restaurar um exemplo.
- Não use `reset --hard`, `clean -fd`, remoção de `.git` ou reescrita de histórico.
  Push divergente exige inspecionar diferenças e integrar sem perder trabalho; não
  force envio. Autorização já dada continua válida, sem nova confirmação automática.
