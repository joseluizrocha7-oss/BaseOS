# Especificação — release comercial 2.5.0

## Objetivo

Transformar o BaseOS 2.4.0, hoje release candidate para beta assistido, em um artefato técnico
apto à venda: instalável por uma pessoa sem ambiente de desenvolvimento, verificável fora do
repositório de origem e acompanhado de suporte e atualização documentados.

## Escopo

### 1. Primeiro clique sem Node

- Windows: `INICIAR-BASEOS.cmd` deve abrir um preflight em PowerShell nativo.
- macOS/Linux: `INICIAR-BASEOS.sh` deve fazer o mesmo usando o shell do sistema.
- O preflight deve detectar Node.js, npm e Git antes de chamar qualquer script Node.
- Ferramenta ausente deve produzir orientação e link oficial; nenhuma instalação global pode
  acontecer silenciosamente.
- Python e pip ficam fora do bootstrap padrão e continuam condicionais a projetos Python.
- Com Node, npm e Git presentes, o launcher deve encaminhar para `npm run init:cliente`.
- Deve existir modo somente diagnóstico para suporte e testes, sem alterar a pasta.

### 2. Distribuição autocertificada

- O ZIP deve nascer apenas de uma árvore Git limpa e de uma suíte verde.
- Documentos internos de desenvolvimento não devem viajar no ZIP comercial.
- Depois de gerar o arquivo, o empacotador deve extraí-lo em diretório temporário e conferir:
  arquivos essenciais, ausência de `.git`/segredos/documentos internos, testes e verificador.
- A validação deve usar os arquivos do ZIP, não a cópia de desenvolvimento.
- Falha no smoke test deve remover o artefato inválido e devolver código diferente de zero.

### 3. Prova do engineering harness

- Um template Node representativo deve existir em `templates/app-node-base`.
- Ele deve possuir código, teste e gates reais de `lint`, `test` e `build`, sem dependências
  externas obrigatórias.
- A suíte do BaseOS deve copiar esse template para uma pasta temporária e executar o App Adapter
  contra a cópia, incluindo a evidência de execução.

### 4. Operação comercial

- A versão deve subir para 2.5.0 em todas as fontes canônicas.
- A release deve documentar mudanças, verificações, riscos e rollback.
- `SUPORTE-E-ATUALIZACOES.md` deve explicar canal, escopo e fluxo de atualização sem prometer SLA
  ou infraestrutura ainda não confirmados.
- A documentação deve separar “produto tecnicamente pronto” de checkout, entrega e área de
  membros, que dependem de configuração externa do dono do produto.

## Fora do escopo

- Escolher ou configurar checkout, processador de pagamento e área de membros sem autorização e
  credenciais do dono.
- Instalar Node, Git, Python, pip ou qualquer CLI na máquina do comprador sem consentimento.
- Prometer publicação automática em redes sociais sem adaptador e credenciais configurados.

## Critérios de aceite

1. `npm test` passa integralmente.
2. `npm run verificar` termina sem alertas de integridade.
3. Os launchers passam em modo diagnóstico e não alteram a cópia.
4. O template Node passa pelo `engenharia:verify` fora das fixtures unitárias.
5. `npm run empacotar` gera `dist/BaseOS-v2.5.0.zip` e o smoke test da cópia extraída fica verde.
6. O conteúdo do ZIP não contém `.git`, `settings.local.json`, evidências locais, `ROADMAP.md`,
   `specs/*.md`, `adrs/*.md` ou diagnósticos internos.
7. A release registra qualquer pendência externa restante sem declarar que ela foi resolvida.

