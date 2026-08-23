# Aplicação Node base

Template mínimo para uma aplicação Node sem dependências externas. Copie esta pasta para
`apps/<nome>` e registre o caminho em `baseos.config.json` antes de adaptar o domínio.

Gates disponíveis:

- `npm run lint` — valida a sintaxe do código e dos testes;
- `npm test` — executa a suíte com `node:test`;
- `npm run build` — gera uma cópia executável em `dist/`.

O objetivo é provar e demonstrar a integração com o engineering harness. Ele não escolhe framework,
banco, autenticação ou deploy pela aplicação real.

