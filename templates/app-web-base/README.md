# Frontend de referência

Aplicação demonstrativa de tarefas em memória, sem pacotes npm. HTML semântico, módulos JavaScript, CSS responsivo e build local. Os dados desaparecem ao recarregar; adicione persistência conforme a spec do projeto.

Copie esta pasta para `apps/<nome>/`. Declare o projeto com `validation: { "profile": "frontend" }` e execute `npm run engenharia:verify` na raiz do workspace.

## Comandos da aplicação

- `npm run lint`: confere os arquivos de entrada e a sintaxe JavaScript.
- `npm test`: valida o modelo de entrada.
- `npm run build`: copia os arquivos publicados para `dist/`.
- `npm run e2e`: abre um navegador Chromium/Chrome/Edge instalado em perfil temporário e comprova criação, conclusão e remoção de tarefa, conteúdo tratado como texto e presença de rótulos.

O E2E exige um navegador instalado e avaliado pelo operador. Não instala software automaticamente. Para caminho diferente dos padrões, configure `BASEOS_BROWSER` e libere somente esse nome em `projects[].execution.env`. O gate falha se o navegador não existir. O teste básico de rótulos não é uma certificação de acessibilidade: navegação por teclado, leitores de tela e contraste devem ser conferidos para cada produto.

Publique apenas `dist/`. O diretório `checks/` é servido somente pelo verificador local, nunca pelo build. Não há integração externa ou credencial no frontend.
