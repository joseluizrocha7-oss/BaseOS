'use strict';

/**
 * BaseOS — funções compartilhadas pelos scripts.
 *
 * Só entra aqui o que é puro (entra string, sai string) ou leitura simples de
 * configuração. Efeito colateral — imprimir, gravar arquivo, sair com código —
 * fica em quem chama. É o que torna essas funções testáveis, e todas as que
 * moram aqui já tiveram regressão em produção pelo menos uma vez.
 */

const fs = require('fs');
const path = require('path');

// role = o que esta cópia é. profile = que tipo de trabalho ela organiza.
// São eixos independentes: um workspace de cliente pode ser de marketing ou de
// produto digital. Os nomes de perfil vêm do ROADMAP, que já os fixou — só
// entram aqui conforme ganham implementação ("consultoria" ainda não tem).
const PAPEIS = ['template', 'client', 'product'];
const PERFIS = ['marketing', 'produto-digital'];
const CAPABILITIES = ['marketing', 'engineering'];

// ---------- manifesto ----------

// Config ausente ou inválida não derruba o script: quem chama decide o que fazer
// com um objeto vazio, e papel()/perfil() caem no padrão.
function lerConfig(rootDir, options = {}) {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(rootDir, 'baseos.config.json'), 'utf8'));
    if (options.strict && (!config || typeof config !== 'object' || Array.isArray(config))) throw new Error('objeto obrigatório');
    if (options.strict) {
      if (config.schemaVersion !== undefined && (!Number.isInteger(config.schemaVersion) || config.schemaVersion < 1 || config.schemaVersion > 3)) throw new Error('schemaVersion inválido');
      if (config.schemaVersion >= 2 && (!Array.isArray(config.capabilities) || !Array.isArray(config.projects))) throw new Error('manifesto v2+ incompleto');
      if (config.role !== undefined && !PAPEIS.includes(config.role)) throw new Error('role inválido');
      if (config.profile !== undefined && !PERFIS.includes(config.profile)) throw new Error('profile inválido');
      if (config.versaoBaseOS !== undefined && (typeof config.versaoBaseOS !== 'string' || !config.versaoBaseOS.trim())) throw new Error('versaoBaseOS inválido');
      if (config.capabilities !== undefined && !Array.isArray(config.capabilities)) throw new Error('capabilities precisa ser array');
      if (config.projects !== undefined && !Array.isArray(config.projects)) throw new Error('projects precisa ser array');
      if (config.repositorio !== undefined && typeof config.repositorio !== 'string') throw new Error('repositorio precisa ser string');
      if (config.workspace !== undefined && (!config.workspace || typeof config.workspace !== 'object' || Array.isArray(config.workspace))) throw new Error('workspace precisa ser objeto');
    }
    return config;
  } catch (err) {
    if (options.strict) throw new Error('baseos.config.json ausente ou inválido');
    return {};
  }
}

// Workspace sem o campo é workspace criado antes do manifesto existir — trata
// como template/marketing, que é o comportamento que ele já tinha.
function papel(config) {
  return PAPEIS.includes(config && config.role) ? config.role : 'template';
}

function perfil(config) {
  return PERFIS.includes(config && config.profile) ? config.profile : 'marketing';
}

// Capabilities substituem profile como contrato operacional, mas workspaces antigos
// continuam legíveis. O resultado carrega erros para quem chama decidir se apenas
// reporta (doctor) ou falha (verificar).
function capacidades(config) {
  const declaradas = config && Array.isArray(config.capabilities) ? config.capabilities : null;
  if (!declaradas) {
    return {
      ativas: [perfil(config) === 'produto-digital' ? 'engineering' : 'marketing'],
      erros: [],
      origem: 'profile',
    };
  }

  const erros = [];
  const ativas = [];
  for (const valor of declaradas) {
    if (!CAPABILITIES.includes(valor)) {
      erros.push(`capability desconhecida: ${valor}`);
    } else if (!ativas.includes(valor)) {
      ativas.push(valor);
    } else {
      erros.push(`capability duplicada: ${valor}`);
    }
  }
  if (ativas.length === 0) erros.push('nenhuma capability válida foi declarada');
  return { ativas, erros, origem: 'capabilities' };
}

// Bloco `verificacao` de um projeto (verificação pelo risco, 6.0.0): `rapida`, `frente` e
// `completa` são comandos por gate, no mesmo formato de `commands` (vetor de argumentos, sem shell);
// `caminhosDeRisco` são globs que somam aos padrões. `audit` não se declara aqui: é automático.
function validarVerificacao(verificacao, id) {
  const erros = [];
  if (!verificacao || typeof verificacao !== 'object' || Array.isArray(verificacao)) {
    return [`verificacao inválido: ${id}`];
  }
  for (const chave of Object.keys(verificacao)) {
    if (!['rapida', 'frente', 'completa', 'caminhosDeRisco'].includes(chave)) erros.push(`verificacao.${chave} desconhecido: ${id}`);
  }
  for (const trilha of ['rapida', 'frente', 'completa']) {
    const comandos = verificacao[trilha];
    if (comandos === undefined) continue;
    if (!comandos || typeof comandos !== 'object' || Array.isArray(comandos)) {
      erros.push(`verificacao.${trilha} precisa ser objeto de comandos: ${id}`);
      continue;
    }
    if (trilha !== 'completa' && !Object.keys(comandos).length) erros.push(`verificacao.${trilha} vazio: ${id}`);
    for (const [gate, comando] of Object.entries(comandos)) {
      if (!/^[a-z][a-z0-9:-]*$/.test(gate)) erros.push(`verificacao.${trilha}: nome de gate inválido (${gate}): ${id}`);
      else if (gate === 'audit') erros.push(`verificacao.${trilha}: audit é automático e não pode ser declarado: ${id}`);
      if (!Array.isArray(comando) || comando.length === 0 || comando.some(a => typeof a !== 'string' || a.includes('\0')) || !comando[0].trim()) {
        erros.push(`verificacao.${trilha}.${gate} precisa ser array de strings: ${id}`);
      }
    }
  }
  const globs = verificacao.caminhosDeRisco;
  if (globs !== undefined && (!Array.isArray(globs) || globs.some(g => typeof g !== 'string' || !g.trim() || g.includes('\0')))) {
    erros.push(`verificacao.caminhosDeRisco precisa ser lista de globs: ${id}`);
  }
  return erros;
}

// Normaliza projetos de qualquer domínio. `type` é um slug operacional aberto;
// `kind` guarda a descrição humana. Blueprint é só um acelerador opcional.
// Comando é vetor de argumentos de propósito: evita shell e preserva espaços.
function projetos(config) {
  const declarados = config && Array.isArray(config.projects) ? config.projects : null;
  if (!declarados) {
    const root = (config && config.repositorio || '').trim();
    return {
      itens: root ? [{ id: 'produto', type: 'software', root, commands: {} }] : [],
      erros: [],
      origem: 'repositorio',
    };
  }

  const itens = [];
  const erros = [];
  const ids = new Set();
  for (const bruto of declarados) {
    if (!bruto || typeof bruto !== 'object') {
      erros.push('projeto inválido: cada item precisa ser um objeto');
      continue;
    }
    const id = typeof bruto.id === 'string' ? bruto.id.trim() : '';
    const type = typeof bruto.type === 'string' ? bruto.type.trim() : 'project';
    const kind = typeof bruto.kind === 'string' ? bruto.kind.trim() : '';
    const root = typeof bruto.root === 'string' ? bruto.root.trim() : '';
    const blueprint = typeof bruto.blueprint === 'string' ? bruto.blueprint.trim() : '';
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) erros.push(`id de projeto inválido: ${id || '(vazio)'}`);
    else if (ids.has(id)) erros.push(`id de projeto duplicado: ${id}`);
    else ids.add(id);
    if (!/^[a-z][a-z0-9-]*$/.test(type)) erros.push(`tipo inválido no projeto ${id || '(sem id)'}`);
    if (bruto.kind !== undefined && !kind) erros.push(`natureza inválida no projeto ${id || '(sem id)'}`);
    if (!root) erros.push(`root vazio no projeto ${id || '(sem id)'}`);

    const commands = {};
    for (const [gate, comando] of Object.entries(bruto.commands || {})) {
      if (!Array.isArray(comando) || comando.length === 0 || comando.some(a => typeof a !== 'string' || a.includes('\0')) || !comando[0].trim()) {
        erros.push(`comando ${gate} do projeto ${id || '(sem id)'} precisa ser array de strings`);
      } else {
        commands[gate] = [...comando];
      }
    }
    if (bruto.commands !== undefined && (!bruto.commands || typeof bruto.commands !== 'object' || Array.isArray(bruto.commands))) erros.push(`commands inválido: ${id}`);
    const validation = bruto.validation;
    if (validation !== undefined) {
      if (!validation || typeof validation !== 'object' || Array.isArray(validation) || !['node','backend','frontend','static','custom'].includes(validation.profile)) erros.push(`validation profile inválido: ${id}`);
      if (validation?.requiredGates !== undefined && (!Array.isArray(validation.requiredGates) || validation.requiredGates.some(g => typeof g !== 'string' || !/^[a-z][a-z0-9:-]*$/.test(g)))) erros.push(`requiredGates inválido: ${id}`);
    }
    const execution = bruto.execution;
    if (execution !== undefined) {
      if (!execution || typeof execution !== 'object' || Array.isArray(execution)) erros.push(`execution inválido: ${id}`);
      for (const [key, max] of [['timeoutMs',3600000],['maxOutputBytes',16777216]]) if (execution?.[key] !== undefined && (!Number.isInteger(execution[key]) || execution[key] < 1 || execution[key] > max)) erros.push(`${key} inválido: ${id}`);
      if (execution?.env !== undefined && (!Array.isArray(execution.env) || execution.env.some(n => typeof n !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(n)))) erros.push(`execution.env inválido: ${id}`);
    }
    const verificacao = bruto.verificacao;
    if (verificacao !== undefined) erros.push(...validarVerificacao(verificacao, id));
    itens.push({ id, type, ...(kind ? { kind } : {}), root, ...(blueprint ? { blueprint } : {}), commands, ...(validation !== undefined ? {validation} : {}), ...(execution !== undefined ? {execution} : {}), ...(verificacao !== undefined ? {verificacao} : {}) });
  }
  return { itens, erros, origem: 'projects' };
}

function validarRegistry(registry, skillsInstaladas) {
  const erros = [];
  const grupos = registry && registry.capabilities;
  if (!grupos || typeof grupos !== 'object') {
    return { ok: false, erros: ['registry sem capabilities'], skills: [] };
  }
  const vistas = new Map();
  for (const [capability, dados] of Object.entries(grupos)) {
    if (!['core', ...CAPABILITIES].includes(capability)) {
      erros.push(`grupo desconhecido no registry: ${capability}`);
    }
    if (!dados || !Array.isArray(dados.skills)) {
      erros.push(`grupo ${capability} sem lista de skills`);
      continue;
    }
    for (const skill of dados.skills) {
      if (vistas.has(skill)) erros.push(`skill ${skill} aparece em mais de uma capability`);
      else vistas.set(skill, capability);
    }
  }
  const instaladas = [...skillsInstaladas].sort();
  const registradas = [...vistas.keys()].sort();
  for (const skill of instaladas.filter(s => !vistas.has(s))) erros.push(`skill instalada fora do registry: ${skill}`);
  for (const skill of registradas.filter(s => !instaladas.includes(s))) erros.push(`skill do registry não instalada: ${skill}`);
  return { ok: erros.length === 0, erros, skills: registradas };
}

function migrarConfigV2(config) {
  const atual = config && typeof config === 'object' ? config : {};
  const migrated = { ...atual };
  migrated.$schema = './baseos.schema.json';
  migrated.schemaVersion = 2;
  if (!Array.isArray(migrated.capabilities)) migrated.capabilities = capacidades(atual).ativas;
  if (!Array.isArray(migrated.projects)) migrated.projects = projetos(atual).itens;
  return migrated;
}

function migrarConfigV3(config) {
  const migrated = migrarConfigV2(config);
  migrated.schemaVersion = 3;
  migrated.projects = migrated.projects.map(project => ({
    ...project,
    kind: typeof project.kind === 'string' && project.kind.trim() ? project.kind.trim() : project.type || 'project',
  }));
  return migrated;
}

// ---------- conteúdo de memória ----------

// Uma linha é "estrutura do template" (não conteúdo real) se, depois de remover
// título, citação, marcador de lista, rótulo em negrito e exemplo em itálico, não
// sobra nada. Cobre "**Nome:**" solto e "- **Site:** *(ex: ...)*".
// Comentário HTML e bloco de código cercado são instrução pra quem preenche —
// sem descartar os dois, o modelo de entrada do decisoes.md conta como preenchido.
function hasRealContent(conteudo) {
  const semComentarios = conteudo
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^```[\s\S]*?^```/gm, '');

  return semComentarios.split('\n').some(rawLine => {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#') || line.startsWith('>')) return false;
    if (line.startsWith('|')) return false; // linha de tabela vazia é esqueleto
    const stripped = line
      .replace(/^-\s*/, '')
      .replace(/\*\*[^*]+:\*\*/g, '')
      .replace(/\*\([^)]*\)\*/g, '')
      .replace(/[|:\-\s]/g, '')
      .trim();
    return stripped !== '';
  });
}

// Preenche um rótulo de _memoria/empresa.md só quando ele ainda está vazio.
// A âncora de fim de linha é o que impede a segunda execução de produzir
// "- **Nome:** Acme Acme"; o marcador de lista opcional é o formato real do
// template; o \r cobre arquivo com final de linha do Windows.
// Devolve { conteudo, gravado } — a mensagem é decisão de quem chama.
function preencherCampo(conteudo, rotulo, valor) {
  const vazio = new RegExp(`^([ \\t]*(?:[-*][ \\t]+)?\\*\\*${rotulo}:\\*\\*)[ \\t]*(\\r?)$`, 'm');
  if (!vazio.test(conteudo)) return { conteudo, gravado: false };
  // Função em vez de string no replace: nome de cliente pode conter "$" (R$, S&P)
  // e "$&" viraria substituição de padrão. O grupo 2 devolve o \r que veio.
  const atualizado = conteudo.replace(vazio, (_m, rot, cr) => `${rot} ${valor}${cr}`);
  return { conteudo: atualizado, gravado: true };
}

// ---------- índice de skills ----------

// Conteúdo entre <!-- BASEOS:SKILLS:INICIO --> e <!-- BASEOS:SKILLS:FIM -->.
// null = o arquivo não tem o bloco. Sem o marcador, uma menção solta a /seo na
// prosa contaria como cobertura do índice.
function extrairBloco(texto) {
  const m = texto.match(/<!--\s*BASEOS:SKILLS:INICIO\s*-->([\s\S]*?)<!--\s*BASEOS:SKILLS:FIM\s*-->/);
  return m ? m[1] : null;
}

// Nome da skill que uma linha da tabela de gatilhos referencia.
function skillDaLinha(linha) {
  const m = linha.match(/\.claude\/skills\/([a-z0-9-]+)\/SKILL\.md/);
  return m ? m[1] : null;
}

// No CLAUDE.md e no README a linha do índice não cita o caminho do arquivo —
// ela é do tipo "- `/carrossel` — Criação de carrossel". A chave ali é o
// próprio comando, não o SKILL.md.
function skillDaLinhaBarra(linha) {
  const m = linha.match(/`\/([a-z0-9-]+)`/);
  return m ? m[1] : null;
}

/**
 * Mescla o índice de skills de um documento de contexto.
 *
 * Sobrescrever o arquivo inteiro destruiria trabalho: o /mapear-rotinas manda
 * registrar cada skill criada pelo cliente no índice, então esse arquivo diverge
 * por design do sistema. Perder essas linhas apagaria as skills próprias dele e
 * ainda faria o /verificar acusar "skill fora do índice".
 *
 * `opcoes.chave` diz como reconhecer a skill numa linha: no AGENTS.md a chave é
 * o caminho do SKILL.md; no CLAUDE.md e no README a linha não cita arquivo
 * nenhum, e a chave é o próprio comando entre crases.
 *
 * `opcoes.prosa` diz de quem é o texto fora do bloco. No AGENTS.md vem do
 * template, que é documento do produto. No CLAUDE.md vem do cliente, que pode
 * ter escrito regras próprias ali e não pode perdê-las — nesse caso só o miolo
 * marcado muda, que é exatamente para isso que os marcadores existem.
 *
 * Devolve null quando não dá pra mesclar com segurança (algum lado sem marcador).
 */
function mesclarIndiceSkills(templateMd, clienteMd, skillsDoTemplate, opcoes = {}) {
  const chave = opcoes.chave || skillDaLinha;
  const blocoTemplate = extrairBloco(templateMd);
  const blocoCliente = extrairBloco(clienteMd);
  if (blocoTemplate === null || blocoCliente === null) return null;

  const doTemplate = new Set(skillsDoTemplate);
  const proprias = blocoCliente
    .split('\n')
    .filter(linha => {
      const skill = chave(linha);
      return skill !== null && !doTemplate.has(skill);
    });

  let blocoFinal = blocoTemplate;
  if (proprias.length) {
    const linhas = blocoTemplate.split('\n');
    // Depois da última linha de tabela, para as linhas do cliente não caírem
    // fora da tabela e virarem texto solto.
    let ultima = -1;
    linhas.forEach((linha, i) => {
      if (chave(linha) !== null) ultima = i;
    });
    if (ultima === -1) return null;
    linhas.splice(ultima + 1, 0, ...proprias);
    blocoFinal = linhas.join('\n');
  }

  const base = opcoes.prosa === 'cliente' ? clienteMd : templateMd;
  // O bloco vem de um arquivo e a base pode ser outro, com fim de linha
  // diferente — o ZIP entrega CRLF e a cópia de trabalho costuma estar em LF.
  // Enfiar um no outro sem ajustar deixa o arquivo do cliente misturado.
  const blocoNaBase = base.includes('\r\n')
    ? blocoFinal.replace(/\r?\n/g, '\r\n')
    : normalizarEOL(blocoFinal);

  return {
    conteudo: base.replace(
      /(<!--\s*BASEOS:SKILLS:INICIO\s*-->)[\s\S]*?(<!--\s*BASEOS:SKILLS:FIM\s*-->)/,
      (_m, abre, fecha) => `${abre}${blocoNaBase}${fecha}`
    ),
    preservadas: proprias.map(chave),
  };
}

/**
 * Um sync só pode andar do modelo para o cliente. A direção inversa escreve o
 * cliente por cima do material de onde todos os próximos clientes nascem.
 *
 * O sincronizar viaja dentro do ZIP, então toda pasta de cliente tem uma cópia
 * dele — rodar de lá, apontando para o modelo, é um acidente a um argumento de
 * distância. A checagem de caminho igual não pega esse caso: os dois caminhos
 * são diferentes, só que trocados.
 */
function checarDirecaoSync(configOrigem, configDestino) {
  const origem = papel(configOrigem);
  if (origem !== 'template') {
    return {
      ok: false,
      motivo:
        'Este comando roda a partir da cópia-modelo do BaseOS, e esta pasta está\n' +
        'marcada como "' + origem + '".\n\n' +
        '→ o que fazer: abra a pasta do modelo e rode de lá, passando o caminho do\n' +
        '  cliente que você quer atualizar.',
    };
  }
  // O destino olha o campo cru, e não o papel(), de propósito: workspace criado
  // antes do manifesto existir não tem o campo e o padrão o leria como template —
  // e é justamente esse workspace o que mais precisa receber o sync.
  if (configDestino && configDestino.role === 'template') {
    return {
      ok: false,
      motivo:
        'A pasta de destino é outra cópia-modelo do BaseOS, não um cliente.\n\n' +
        '→ o que fazer: confira o caminho. O destino tem que ser a pasta de um\n' +
        '  projeto, convertido pelo fluxo /instalar.',
    };
  }
  return { ok: true };
}

/**
 * Fim de linha não é conteúdo.
 *
 * O ZIP de distribuição sai do `git archive`, que no Windows entrega CRLF,
 * enquanto a cópia de trabalho de quem desenvolve o produto costuma estar em LF.
 * Comparado byte a byte, o mesmo arquivo dos dois lados aparece como diferente —
 * e o sync então marcava as 20 skills, o GEMINI.md, o hook e o verificar como
 * "editados pelo cliente": não entregava atualização nenhuma e ainda despejava
 * um .baseos-novo ao lado de cada um, para o cliente conferir 27 arquivos à mão.
 * Vale também para o cliente cujo editor regrava o arquivo em CRLF sem ele pedir.
 */
/**
 * Diz se um plugin está ativo, a partir do mapa `enabledPlugins` do settings.json
 * do usuário. A chave inclui o marketplace (`nome@marketplace`), que muda conforme
 * de onde foi instalado — então a comparação é pelo nome antes do "@".
 *
 * Ler o arquivo é de graça; chamar o CLI a cada `verificar` não seria.
 */
function pluginAtivo(enabledPlugins, nome) {
  if (!enabledPlugins || typeof enabledPlugins !== 'object') return false;
  return Object.entries(enabledPlugins).some(
    ([chave, ligado]) => ligado === true && chave.split('@')[0] === nome
  );
}

/**
 * Classifica para onde o campo `repositorio` aponta.
 *
 * Caminho local dá para conferir de verdade com o sistema de arquivos. URL não dá —
 * e checar rede aqui faria o /verificar falhar sem internet, que é o oposto do que
 * ele existe para fazer. Por isso a distinção é feita antes de qualquer acesso a disco.
 */
function classificarRepositorio(repo) {
  const valor = (repo || '').trim();
  if (!valor) return { tipo: 'vazio', valor: '' };
  if (/^https?:\/\//i.test(valor)) return { tipo: 'url', valor };
  return { tipo: 'caminho', valor };
}

function normalizarEOL(texto) {
  return texto.replace(/\r\n/g, '\n');
}

// Byte zero é o sinal barato de binário. Normalizar um PNG como se fosse texto
// trocaria bytes legítimos e faria dois arquivos diferentes parecerem iguais.
function ehBinario(buf) {
  const limite = Math.min(buf.length, 8000);
  for (let i = 0; i < limite; i++) if (buf[i] === 0) return true;
  return false;
}

function mesmoConteudo(bufA, bufB) {
  if (bufA.equals(bufB)) return true;
  if (ehBinario(bufA) || ehBinario(bufB)) return false;
  return normalizarEOL(bufA.toString('utf8')) === normalizarEOL(bufB.toString('utf8'));
}

module.exports = {
  PAPEIS,
  PERFIS,
  CAPABILITIES,
  skillDaLinha,
  skillDaLinhaBarra,
  mesclarIndiceSkills,
  lerConfig,
  papel,
  perfil,
  capacidades,
  projetos,
  validarRegistry,
  migrarConfigV2,
  migrarConfigV3,
  checarDirecaoSync,
  classificarRepositorio,
  pluginAtivo,
  normalizarEOL,
  mesmoConteudo,
  hasRealContent,
  preencherCampo,
  extrairBloco,
};
