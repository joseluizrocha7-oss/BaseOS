# Diagnóstico crítico do BaseOS V4 — 10/09/2026

**Conclusão:** o BaseOS tem uma boa fundação de contexto, método e execução local. O principal avanço necessário é transformar suas regras de qualidade e segurança em controles obrigatórios, com evidência vinculada ao código entregue. Hoje, alguns caminhos retornam sucesso sem realizar a verificação necessária.

Escopo: revisão do harness 4.0.0 no commit `4dfea957e3d5f135ada92561e945208a4e9d8688`, execução dos testes existentes e nove reproduções locais com dados artificiais. Ambiente: Windows, Node v24.18.0. Não houve instalação de dependências nas reproduções, acesso a produção ou publicação. Este documento é uma análise; as recomendações ainda não foram implementadas.

## 1. Situação atual

O manifesto está em `role=template`, com marketing e engineering ativos, sem aplicações declaradas. A memória de cliente está por preencher, sem entradas propostas; isso é esperado neste template. Não há histórico operacional de aplicações em `apps/` ou `sites/` para medir incidentes, produtividade ou qualidade em produção.

A V4 já evoluiu além do diagnóstico de agosto: há blueprints, comandos de engenharia, evidência JSON, auditoria condicional de dependências e sanitização de memória. O [ADR 0009](<C:/Users/josel/Documents/A virada/BaseOS-V4/adrs/0009-adotar-operador-tecnico-como-premissa-da-v4.md:27>) também já permite dependências externas com versão pinada, publicador avaliado e motivo registrado. Minha recomendação é implementar esse critério de forma verificável.

O mapa Graphify foi consultado, mas ainda contém arquivos removidos, como `scripts/empacotar.js`; serviu apenas para orientação. Os achados abaixo foram confirmados no código atual e, quando indicado, por execução.

## 2. O que está funcionando

- **Núcleo enxuto:** o `package.json` principal não declara dependências de produção ou desenvolvimento. Isso reduz a cadeia de pacotes do núcleo, embora Node, Git, plugins e CLIs continuem fazendo parte da confiança operacional.
- **Organização de engenharia:** specs, ADRs, blueprints por projeto, depuração, testes e rollback estão previstos. A separação entre contexto do cliente e código da aplicação é clara.
- **Memória com curadoria:** propostas ficam em quarentena; a entrada recusa padrões conhecidos de segredo e impõe limite de tamanho. Há testes reais desses comportamentos.
- **Verificação executável:** o runner registra comando, resultado e duração; usa argumentos separados com `shell: false` na chamada direta. O teste de integração do template Node executa lint, teste e build reais.
- **Atualização conservadora:** a sincronização prevê simulação, backup e preservação de arquivos locais; a suíte verifica que a fila de memória existente não é sobrescrita.

Resultado medido: **101/101 testes passaram**. A verificação geral saiu com código 0 e sete pendências esperadas de preenchimento. O scanner auditou 39 arquivos sem achados. O contexto base estimado ficou entre 3.137 e 3.390 tokens por assistente; a estimativa não representa o contexto total efetivamente consumido durante uma sessão.

## 3. O que está travado

### A. Inicialização pode remover documentação de cliente e preservar o remoto errado — prioridade imediata

O inicializador remove indiscriminadamente os arquivos `.md` diretamente em `specs/` e `adrs/`. Não distingue documentos internos do BaseOS de documentos já escritos pelo cliente e não bloqueia uma nova execução em `role=client`.

**Reprodução:** executei o inicializador em uma cópia temporária já marcada como cliente, com uma spec e um ADR artificiais. Ambos desapareceram, com saída 0. A reprodução cobre os arquivos diretamente nessas pastas, não uma exclusão recursiva de todas as specs.

No fluxo com `.git` existente, ele retorna antes de preparar o histórico. Uma cópia que simulava o clone manteve `origin` apontando para o template e não recebeu configuração local de hooks. O README afirma que o histórico é reiniciado. A skill `/instalar` manda configurar o hook posteriormente, mas não resolve a identidade do remoto. A skill `/salvar` manda enviar para `origin` quando ele existe: se o operador tiver permissão de escrita no template, há risco de enviar conteúdo do cliente ao destino errado. Nenhum envio foi realizado nesta análise.

Fontes: [remoção de documentos](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/init-cliente.js:212>), [histórico existente](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/init-cliente.js:130>) e [destino do salvamento](<C:/Users/josel/Documents/A virada/BaseOS-V4/.claude/skills/salvar/SKILL.md:39>).

### B. Verde significa que os comandos presentes passaram; não comprova a cobertura necessária — prioridade imediata

O runner considera sucesso quando existe ao menos um comando e todos os comandos executados retornam zero. Não compara o plano com uma lista de controles obrigatórios por tipo e risco de projeto.

**Reproduções confirmadas:**

| Cenário artificial | Resultado atual | Comportamento necessário |
|---|---|---|
| Dependência declarada, sem lockfile, apenas teste vazio | Código 0; auditoria ausente | Bloquear a verificação de entrega pela ausência do lockfile e dos controles exigidos |
| Auditoria substituída por comando que sempre retorna zero | Código 0 | Exigir implementação de auditoria reconhecida ou exceção revisada |
| Manifesto com JSON inválido | Código 0; engenharia considerada inativa | Erro explícito de configuração |
| Nenhum projeto declarado | Código 0; nenhum projeto verificado | Estado explícito de não aplicável; não aceitar como prova de release |
| Projeto `site` com teste que falharia, junto de software com teste verde | Código 0; site ignorado | Cobrir todos os projetos incluídos no escopo de entrega |

A ausência de auditoria sem lockfile e a possibilidade de sobrescrita são comportamentos intencionais cobertos pelos testes atuais. A crítica é ao contrato de segurança: os testes preservam essa permissividade.

O [ADR 0008](<C:/Users/josel/Documents/A virada/BaseOS-V4/adrs/0008-adotar-checklist-de-seguranca-de-lancamento-e-gate-de-dependencias.md>) corretamente evita auditoria com resolução não reproduzível. A evolução é **reprovar por lockfile ausente**, preservando esse princípio. Em monorepos, o lockfile pode estar na raiz; o controle deve resolver o workspace e o gerenciador, não exigir um arquivo artificial em cada subpasta.

Fontes: [detecção de auditoria](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/lib/engineering.js:19>), [sobrescrita e aprovação](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/lib/engineering.js:70>), [seleção de projetos](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/engenharia.js:28>) e [leitura permissiva do manifesto](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/lib/baseos.js:27>).

### C. A política de dependências ainda não cobre toda a cadeia de ferramentas

O inicializador tenta instalar `superpowers` automaticamente, sem uma versão explícita no comando. O catálogo traz exemplos `npx -y` de servidores MCP também sem versão. Isso contrasta com o critério estabelecido na V4. Não é evidência de que esses componentes sejam maliciosos; é ausência de controle reproduzível sobre o que será obtido.

O `audit` padrão é colocado depois dos outros controles detectados. Nesse momento, código de dependências já pode ter sido executado em instalação, lint, teste ou build. Além disso, `npm audit` consulta vulnerabilidades conhecidas: resultado limpo não atesta ausência de malware desconhecido. [Documentação do npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/).

Fontes locais: [instalação do plugin](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/init-cliente.js:96>), [catálogo MCP](<C:/Users/josel/Documents/A virada/BaseOS-V4/templates/ferramentas/catalogo.md:75>) e [ordem padrão](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/lib/engineering.js:7>).

### D. As proteções dependem bastante do agente e do ambiente

O scanner cobre configurações específicas, algumas superfícies de instrução e memória. Não cobre o código das aplicações, artefatos de build ou histórico Git. Mesmo dentro do harness, `.claude/agents/` não integra a lista auditada.

**Reprodução:** o mesmo marcador artificial de segredo foi ignorado em código de aplicação e em um arquivo de agente; em `_memoria/empresa.md`, foi detectado. Isso confirma alcance limitado, não um vazamento real.

O runner herda o ambiente do processo pai e não define timeout ou isolamento próprio. Uma variável artificial passou ao subprocesso. `shell: false` reduz problemas de interpretação na chamada direta, mas não limita o que os comandos executados podem ler, escrever ou acessar na rede; scripts npm ainda executam código arbitrário.

As permissões existentes estão em `.claude/settings.json`; não constituem uma barreira universal para outros assistentes ou para chamadas feitas por outro caminho. O ADR 0006, que propõe hooks adicionais, continua com status **proposta**. Hooks ajudam no fluxo, mas uma regex de comandos não substitui isolamento e autorização na ferramenta executora. A orientação atual de segurança para agentes inclui escopo mínimo de ferramentas, isolamento, proteção de memória e testes adversariais. [OWASP AI Agent Security](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html).

Fontes: [escopo do scanner](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/lib/governance.js:237>), [execução dos controles](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/lib/engineering.js:87>) e [ADR 0006 pendente](<C:/Users/josel/Documents/A virada/BaseOS-V4/adrs/0006-adotar-hooks-de-enforcement-e-registro-de-alegacoes-sem-incorporar-toolkits.md:4>).

### E. Backend e frontend têm bons roteiros, mas pouca demonstração de aplicação real

O template Node contém uma função que devolve um estado de saúde em JSON; não implementa servidor HTTP, autenticação ou persistência. Seu lint verifica sintaxe e o build copia um arquivo. Isso funciona como teste do harness, mas não comprova um ponto de partida para um backend de produção.

Para sites, a verificação geral confere a existência de `index.html`. Renderização, acessibilidade, comportamento no navegador e segurança permanecem na conferência orientada por skills. Um frontend com build precisa de um contrato compatível com sua stack.

O checklist de segurança é um começo útil, mas merece requisitos por risco. Exemplos: ele admite scrypt, mas só menciona prefixos bcrypt/Argon2 na conferência; fixa 30 tentativas para rate limit sem relação com a política do produto; e `frame-ancestors` sozinho limita incorporação em frames, sem definir uma política de execução de scripts. Evoluir para requisitos e testes vinculados ao [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) permite cobrir autorização, sessões, validação, uploads e outros controles com mais precisão.

Fontes: [template Node](<C:/Users/josel/Documents/A virada/BaseOS-V4/templates/app-node-base/src/index.js:3>), [verificação de sites](<C:/Users/josel/Documents/A virada/BaseOS-V4/scripts/verificar.js:430>) e [checklist atual](<C:/Users/josel/Documents/A virada/BaseOS-V4/templates/referencias/seguranca-app.md>).

## 4. Oportunidades não exploradas

### Política de bibliotecas: controlar a entrada e a atualização

**Não recomendo proibir todas as bibliotecas externas.** Manter poucas dependências é sensato; uma proibição geral pode incentivar implementações caseiras de autenticação, criptografia ou parsing, com risco próprio e custo de manutenção. Código nativo também precisa de revisão e testes.

Minha proposta para o BaseOS:

| Situação | Regra proposta |
|---|---|
| Recurso simples atendido pela plataforma | Preferir API nativa; justificar a necessidade de novo pacote |
| Dependência já aprovada na versão permitida | Uso automático dentro da política; sem pedir aprovação repetida |
| Novo pacote, mudança de origem ou atualização com risco | Revisar identidade, versão, manutenção, licença, dependências transitivas e necessidade; registrar a decisão |
| Instalação | Lockfile e integridade obrigatórios; instalação reproduzível; scripts de instalação bloqueados inicialmente e liberados por necessidade avaliada |
| Dependência com alerta relevante | Bloquear conforme política; exceção com responsável, justificativa, mitigação e prazo |
| Plugins, MCPs, CLIs, ações de CI e imagens de container | Aplicar inventário, revisão e fixação de versão/hash também a essas ferramentas |

A avaliação deve considerar autenticidade, manutenção e práticas de segurança; popularidade isolada é insuficiente. [OpenSSF — avaliação de software aberto](https://best.openssf.org/Concise-Guide-for-Evaluating-Open-Source-Software.html).

No npm, `npm ci` exige coerência entre manifesto e lockfile; `--ignore-scripts` permite uma primeira instalação sem os scripts de ciclo de vida. Isso não impede a execução posterior de código ao testar ou compilar. Algumas ferramentas precisam desses scripts: a exceção deve ser específica e validada com a versão escolhida do gerenciador. [Documentação do npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/).

Para a cadeia completa, combinar inventário/SBOM, análise de vulnerabilidades, verificação de integridade e origem quando disponível, atualização contínua e build isolado. Uma assinatura comprova aspectos da origem e integridade; não comprova que o código é benigno. [OWASP — segurança da cadeia de software](https://cheatsheetseries.owasp.org/cheatsheets/Software_Supply_Chain_Security_Cheat_Sheet.html).

### Evidência e perfis de engenharia como evolução do produto

O melhor próximo diferencial é oferecer poucos caminhos bem verificados: site estático, frontend com build e backend/API. Cada um deve trazer os controles aplicáveis, exemplos funcionais, testes de falha e execução em ambiente limpo. Python, Go ou outras stacks podem continuar por adaptadores declarados, com suporte anunciado conforme a evidência existente.

O JSON atual registra resultados, mas não registra commit, estado das alterações locais, hash da política/lockfile, versões das ferramentas ou controles ausentes. Associar a evidência ao artefato impede reutilizar um resultado antigo como prova do código atual. A evolução pode seguir os conceitos de proveniência da [SLSA 1.2](https://slsa.dev/spec/v1.2/), sem alegar conformidade antes de verificá-la.

Não encontrei pipeline de CI ou suíte de avaliações de comportamento do agente versionados neste checkout. Configurações remotas de proteção de branch não foram auditadas. Um pipeline deve proteger seus próprios controles: revisão de mudanças de política, permissões mínimas, segredos separados de código não confiável e ações externas fixadas por hash de commit. [GitHub — uso seguro de Actions](https://docs.github.com/en/actions/reference/security/secure-use).

O NIST SSDF fornece uma referência para incorporar segurança durante o desenvolvimento e a manutenção. Aqui, a aplicação prática é ligar requisito, implementação, teste, entrega e resposta a vulnerabilidades. [NIST SP 800-218](https://csrc.nist.gov/pubs/sp/800/218/final).

## 5. Recomendações priorizadas

As ações abaixo estão ordenadas por risco observado, impacto e facilidade relativa. Não são decisões já aprovadas.

| Ordem | Ação concreta | Por que agora | Critério de aceite |
|---|---|---|---|
| 1 — imediata | Tornar o inicializador seguro para repetição e definir a transição do remoto template → cliente | Reprodução removeu documentos de cliente; o fluxo de clone preserva o destino do template | Segunda execução preserva documentos; destino de publicação validado; falha de inicialização retorna erro; teste de clone em ambiente limpo |
| 2 — imediata | Criar contrato obrigatório de verificação por perfil e risco | Há sucesso com manifesto inválido, auditoria ausente e projeto ignorado | Casos negativos reproduzidos bloqueiam entrega; controles ausentes e não aplicáveis ficam explícitos; override de segurança exige revisão |
| 3 — próxima | Implementar política de dependências e ferramentas, começando pelo npm, plugins e MCPs | O critério da V4 está incompleto na execução | Lockfile/gerenciador resolvidos corretamente; inventário de diretas e transitivas; instalação controlada; referências sem versão e exceções vencidas detectadas |
| 4 — próxima | Criar execução isolada e CI protegido com evidência vinculada ao commit | O runner herda o ambiente e a prova atual não identifica integralmente o código verificado | Testes sem credenciais de produção; limite de execução; segredos em fonte, artefatos e instruções cobertos; CI Windows/Linux; prova inválida após alteração relevante |
| 5 — seguinte | Entregar perfis completos de frontend/backend e avaliações do agente | O exemplo atual comprova o runner, mas não fluxos reais de aplicação | API com testes negativos de autorização/validação; frontend com fluxo de navegador e acessibilidade; tarefas de avaliação medindo conclusão correta, preservação de escopo e resistência a instruções externas |

Para análise estática de aplicações, preservar a decisão do ROADMAP de não tornar uma ferramenta pesada requisito de todo template. Oferecer o controle no perfil de aplicação real: essa é justamente a condição de reconsideração registrada em agosto. Para engenharia, tornar onboarding e carregamento de contexto sensíveis à capability, evitando perguntas de marketing quando não forem necessárias ao projeto.

## 6. O que monitorar nos próximos 30 dias

1. **Aprovações indevidas:** quantos cenários negativos conseguem terminar verdes; meta inicial zero na bateria de regressão de entrega.
2. **Cobertura verificável:** percentual de projetos entregues com controles obrigatórios e evidência correspondente ao commit/artefato; meta 100% dos projetos do piloto.
3. **Governança da cadeia:** percentual de dependências e ferramentas inventariadas, com versão/origem identificadas e exceções dentro do prazo; meta 100% no piloto.
4. **Eficiência do harness:** taxa de conclusão correta de um conjunto fixo de tarefas, retrabalho, tempo e custo por execução; medir a linha de base antes de estabelecer meta de melhoria.

## Evidência local e limites

- [Log dos 101 testes](<C:/Users/josel/Documents/A virada/BaseOS-V4/saidas/evidencias/diagnostico-v4-2026-09-10-test.log>).
- [Log de integridade do template](<C:/Users/josel/Documents/A virada/BaseOS-V4/saidas/evidencias/diagnostico-v4-2026-09-10-verificar.log>).
- [Nove reproduções com resultados e caminhos temporários](<C:/Users/josel/Documents/A virada/BaseOS-V4/saidas/evidencias/diagnostico-v4-2026-09-10-reproducoes.json>).

`engenharia:doctor` e `engenharia:verify` foram executados na raiz e informaram ausência de projetos. Portanto, não validaram uma aplicação real. Os testes de integração existentes validaram o template Node. Esta revisão não é um pentest de produção nem evidência de comprometimento: os problemas relatados são falhas funcionais, limites de cobertura ou riscos arquiteturais identificados.
