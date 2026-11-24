'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const GATE_ORDER = ['audit', 'lint', 'typecheck', 'test', 'build', 'e2e'];
const PROFILES = ['node', 'backend', 'frontend', 'static', 'custom'];
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

// Sem shell, o Windows não acha `npm` (é npm.cmd): o comando vai por node + npm-cli.js, como na
// detecção dos gates. Vale para os comandos declarados em `verificacao`; o resto fica como veio.
function comandoPortatil(comando, platform = process.platform) {
  if (platform !== 'win32' || comando[0] !== 'npm') return comando;
  return [process.execPath, path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'), ...comando.slice(1)];
}

function comandosPortateis(comandos, platform) {
  return Object.fromEntries(Object.entries(comandos || {}).map(([gate, comando]) => [gate, comandoPortatil(comando, platform)]));
}

function detectarGatesNode(pkg, npmExecutable = 'npm') {
  const prefix = Array.isArray(npmExecutable) ? npmExecutable : [npmExecutable];
  const gates = {};
  for (const gate of GATE_ORDER.filter(name => name !== 'audit')) {
    if (typeof pkg?.scripts?.[gate] === 'string' && pkg.scripts[gate].trim()) {
      gates[gate] = [...prefix, 'run', gate];
    }
  }
  return gates;
}

function detectarAuditNode(pkg, dir, npmExecutable = 'npm') {
  const dependencies = ['dependencies', 'devDependencies', 'optionalDependencies']
    .some(key => Object.keys(pkg?.[key] || {}).length);
  const prefix = Array.isArray(npmExecutable) ? npmExecutable : [npmExecutable];
  return dependencies ? [...prefix, 'audit', '--audit-level=high'] : null;
}

function resolverRoot(workspaceRoot, projectRoot) {
  if (/^https?:\/\//i.test(projectRoot)) {
    return { kind: 'remote', path: projectRoot, exists: false, executable: false };
  }
  const resolved = path.resolve(workspaceRoot, projectRoot);
  const exists = fs.existsSync(resolved);
  return { kind: 'local', path: resolved, exists, executable: exists };
}

function montarPlanoProjeto(workspaceRoot, project, platform = process.platform) {
  const root = resolverRoot(workspaceRoot, project.root);
  const errors = [];
  const plan = {
    id: project.id,
    type: project.type,
    root: project.root,
    cwd: root.kind === 'local' ? root.path : null,
    stack: root.kind === 'remote' ? 'remote' : 'unknown',
    gates: {},
    requiredGates: [],
    missingGates: [],
    execution: project.execution || {},
    executable: false,
  };
  if (!root.exists) {
    plan.error = root.kind === 'remote' ? 'repositório remoto não executável' : 'root não encontrado';
    return plan;
  }

  let pkg = {};
  const packageFile = path.join(root.path, 'package.json');
  if (fs.existsSync(packageFile)) {
    plan.stack = 'node';
    try {
      pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
      if (!pkg || Array.isArray(pkg) || typeof pkg !== 'object') throw Error();
    } catch {
      errors.push('package.json inválido');
      pkg = {};
    }
  }

  const profile = project.validation?.profile
    || (project.type === 'site' ? 'static' : plan.stack === 'node' ? 'node' : 'custom');
  plan.profile = profile;
  if (!PROFILES.includes(profile)) errors.push('profile de validação inválido');
  const npmCommand = platform === 'win32'
    ? [process.execPath, path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')]
    : ['npm'];
  const detected = detectarGatesNode(pkg, npmCommand);
  if (Object.hasOwn(pkg.scripts || {}, 'audit') || Object.hasOwn(project.commands || {}, 'audit')) {
    errors.push('audit não pode ser sobrescrito');
  }

  const audit = detectarAuditNode(pkg, root.path, npmCommand);
  if (audit) {
    plan.gates.audit = audit;
    let directory = root.path;
    let lock = false;
    while (true) {
      if (['package-lock.json', 'npm-shrinkwrap.json'].some(name => fs.existsSync(path.join(directory, name)))) {
        lock = true;
        break;
      }
      if (directory === path.resolve(workspaceRoot) || path.dirname(directory) === directory) break;
      directory = path.dirname(directory);
    }
    if (!lock) errors.push('dependências sem lockfile');
  }

  // verificacao.completa troca ou acrescenta comandos sobre os portões de hoje
  // (detectados + commands). Sem o bloco, o plano é exatamente o de antes.
  for (const [gate, command] of Object.entries({ ...detected, ...project.commands, ...comandosPortateis(project.verificacao?.completa, platform) })) {
    if (gate === 'audit') continue;
    if (!Array.isArray(command) || !command.length || command.some(arg => typeof arg !== 'string') || !command[0].trim()) {
      errors.push(`comando ${gate} inválido`);
    } else {
      plan.gates[gate] = command;
    }
  }

  if (['node', 'backend', 'frontend'].includes(profile)) {
    if (plan.stack !== 'node') errors.push('perfil Node exige package.json');
    plan.requiredGates = ['lint', 'test', 'build'];
    if (fs.existsSync(path.join(root.path, 'tsconfig.json'))) plan.requiredGates.push('typecheck');
    if (profile !== 'node') plan.requiredGates.push('e2e');
  }
  if (profile === 'static') {
    plan.stack = 'static';
    plan.requiredGates = ['static'];
    plan.gates.static = [process.execPath, __filename, '--static-check', root.path];
  }

  const extra = project.validation?.requiredGates;
  if (extra !== undefined && (!Array.isArray(extra) || extra.some(gate => typeof gate !== 'string' || !gate.trim()))) {
    errors.push('requiredGates inválido');
  } else {
    plan.requiredGates = [...new Set([...plan.requiredGates, ...extra || []])];
  }
  // Erros de estrutura (manifesto, package.json, comando inválido). A trilha rápida
  // declara os próprios gates, então herda estes e não os de "gate obrigatório ausente".
  plan.errosBase = [...errors];
  if (profile === 'custom' && !plan.requiredGates.length) errors.push('custom exige requiredGates');
  // Sensor de sintaxe sem dependência (V6.0): node --check já vem no Node. Roda
  // primeiro porque é o mais barato e porque erro de sintaxe invalida o resto.
  // Só onde ninguém mais responde pela sintaxe: site estático ou Node sem build.
  // Com build, o compilador é a autoridade (JSX e TypeScript em .js não passam no
  // node --check); em stack não Node, o .js é incidental e não pode derrubar o plano.
  const semOutraAutoridade = profile === 'static' || (plan.stack === 'node' && !plan.gates.build);
  if (semOutraAutoridade && !plan.gates.syntax && arquivosJs(root.path).next().done === false) {
    plan.gates.syntax = [process.execPath, __filename, '--syntax-check', root.path];
  }
  plan.missingGates = plan.requiredGates.filter(gate => !plan.gates[gate]);
  if (plan.missingGates.length) errors.push(`gates obrigatórios ausentes: ${plan.missingGates.join(', ')}`);
  plan.gates = Object.fromEntries(
    [...new Set(['syntax', ...GATE_ORDER, 'static', ...Object.keys(plan.gates)])]
      .filter(gate => plan.gates[gate])
      .map(gate => [gate, plan.gates[gate]])
  );
  plan.executable = !errors.length && Object.keys(plan.gates).length > 0;
  if (errors.length) plan.error = errors.join('; ');
  return plan;
}

function reducedEnvironment(names = []) {
  const defaults = [
    'PATH', 'SystemRoot', 'WINDIR', 'COMSPEC', 'PATHEXT', 'TEMP', 'TMP', 'TMPDIR',
    'HOME', 'USERPROFILE', 'ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA', 'LANG', 'LC_ALL',
  ];
  const allowed = new Set([...defaults, ...names].map(name => name.toUpperCase()));
  return Object.fromEntries(Object.entries(process.env).filter(([key]) => allowed.has(key.toUpperCase())));
}

function executarPlano(plan, runner = spawnSync, now = () => Date.now()) {
  const gates = [];
  let failed = !!plan.error;
  const execution = plan.execution || {};
  for (const [name, command] of Object.entries(plan.gates || {})) {
    if (failed) {
      gates.push({ name, command, status: 'skipped', exitCode: null, durationMs: 0 });
      continue;
    }
    const started = now();
    let result;
    try {
      result = runner(command[0], command.slice(1), {
        cwd: plan.cwd,
        encoding: 'utf8',
        shell: false,
        windowsHide: true,
        timeout: execution.timeoutMs || 120000,
        maxBuffer: execution.maxOutputBytes || 1024 * 1024,
        env: reducedEnvironment(execution.env),
      });
    } catch {
      result = { status: 1 };
    }
    const exitCode = Number.isInteger(result.status) ? result.status : 1;
    failed = exitCode !== 0 || !!result.error;
    // Untrusted output can contain credentials, so only its size is persisted.
    gates.push({
      name,
      command,
      status: failed ? 'failed' : 'passed',
      exitCode,
      durationMs: Math.max(0, now() - started),
      errorCode: result.error?.code || null,
      outputBytes: Buffer.byteLength(result.stdout || '') + Buffer.byteLength(result.stderr || ''),
    });
  }
  const ok = !failed && gates.length > 0;
  return {
    project: plan.id,
    cwd: plan.cwd,
    stack: plan.stack,
    profile: plan.profile,
    ok,
    status: plan.error ? 'invalid' : ok ? 'passed' : 'failed',
    trilha: plan.trilha || 'completa',
    decisaoTrilha: plan.decisaoTrilha || null,
    error: plan.error || null,
    isolation: 'process',
    requiredGates: plan.requiredGates || [],
    missingGates: plan.missingGates || [],
    plannedGates: Object.keys(plan.gates || {}),
    gates,
  };
}

// ---------- verificação pelo risco (6.0.0) ----------
// Três trilhas. A completa é a de sempre. A rápida roda só o que o projeto declara em
// verificacao.rapida e serve para mudança que não toca banco, autenticação, pagamento,
// integração externa, IA nem mensagem a terceiros. A frente roda só o que está em
// verificacao.frente (testes ligados aos arquivos mudados, lint, typecheck e build): é a trilha
// do executor de uma frente paralela, e a bateria inteira roda uma vez por rodada, na junção,
// por quem orquestra. Na dúvida, completa.

const TRILHAS = ['rapida', 'frente', 'completa', 'auto'];
const TRILHAS_PARCIAIS = ['rapida', 'frente'];
const rotuloTrilha = trilha => (trilha === 'rapida' ? 'rápida' : trilha);

// Globs relativos à pasta do projeto. Os do projeto (verificacao.caminhosDeRisco) somam a estes.
const CAMINHOS_DE_RISCO_PADRAO = [
  // banco
  '**/migrations/**', '**/migrate/**', '**/migracoes/**', '**/schema.prisma', '**/*.sql',
  // autenticação e pagamento
  '**/auth/**', '**/auth.*', '**/autenticacao/**',
  '**/payment/**', '**/payments/**', '**/pagamento/**', '**/pagamentos/**',
  '**/billing/**', '**/checkout/**', '**/stripe/**',
  // integração externa: ERP e API
  '**/api/**', '**/erp/**', '**/integrations/**', '**/integracoes/**', '**/webhooks/**',
  // IA, WhatsApp e e-mail
  '**/ai/**', '**/ia/**', '**/llm/**', '**/prompts/**', '**/whatsapp/**',
  '**/email/**', '**/emails/**', '**/mail/**', '**/mailer/**',
  // variáveis de ambiente de exemplo
  '.env.example', '.env.*.example', '.env.sample', '.env.template', 'env.example',
  // dependências
  'package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock',
  'bun.lock', 'bun.lockb', 'go.mod', 'go.sum', 'requirements.txt', 'pyproject.toml',
  'poetry.lock', 'Cargo.toml', 'Cargo.lock', 'composer.json', 'composer.lock',
  // infraestrutura
  'wrangler.toml', 'wrangler.json', 'wrangler.jsonc', 'vercel.json', '**/workers/**',
  '**/worker/**', 'Dockerfile', 'docker-compose*.yml', '**/.github/workflows/**',
];

// Pastas de documento do próprio BaseOS: mudança nelas, fora da pasta do projeto, não é código.
const PASTAS_DOCUMENTAIS = new Set([
  '_memoria', 'adrs', 'ads', 'conteudo', 'dados', 'identidade', 'relatorios',
  'releases', 'reunioes', 'saidas', 'seo', 'specs', 'templates',
]);

const BASES_PADRAO = ['@{upstream}', 'origin/HEAD', 'origin/main', 'origin/master', 'main', 'master'];

function converterGlob(glob) {
  let regex = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] !== '*') regex += '[^/]*';
      else if (glob[i + 2] === '/') { regex += '(?:.*/)?'; i += 2; }
      else { regex += '.*'; i += 1; }
    } else if (c === '?') {
      regex += '[^/]';
    } else if (c === '{' && glob.indexOf('}', i) !== -1) {
      const fim = glob.indexOf('}', i);
      regex += '(?:' + glob.slice(i + 1, fim).split(',').map(converterGlob).join('|') + ')';
      i = fim;
    } else {
      regex += c.replace(/[.+^$()|[\]\\{}]/g, '\\$&');
    }
  }
  return regex;
}

// Glob sem dependência: *, **, ?, {a,b} (sem aninhar). Sem barra no padrão, vale em qualquer
// profundidade, como no .gitignore. Barra no começo prende o padrão à pasta do projeto.
// Ignora maiúscula e minúscula: na dúvida, casar a mais.
function globParaRegex(glob) {
  let g = String(glob).trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (g.endsWith('/')) g += '**';
  const prendeNaRaiz = g.startsWith('/');
  if (prendeNaRaiz) g = g.slice(1);
  const qualquerNivel = !prendeNaRaiz && !g.replace(/\/\*\*$/, '').includes('/');
  return new RegExp(`^${qualquerNivel ? '(?:.*/)?' : ''}${converterGlob(g)}$`, 'i');
}

function casaGlob(glob, caminho) {
  return globParaRegex(glob).test(String(caminho).replace(/\\/g, '/'));
}

// mudancas: [{ arquivo, dentro }]. Dentro da pasta do projeto, o caminho é relativo a ela e vale
// qualquer glob. Fora, o caminho é relativo ao repositório e só valem os padrões (os do projeto
// são relativos à pasta dele) — menos as pastas de documento do BaseOS.
function primeiroCaminhoDeRisco(mudancas, globsDoProjeto = []) {
  const padrao = CAMINHOS_DE_RISCO_PADRAO.map(glob => [glob, globParaRegex(glob)]);
  const proprios = globsDoProjeto.map(glob => [glob, globParaRegex(glob)]);
  for (const { arquivo, dentro } of mudancas) {
    if (!dentro && PASTAS_DOCUMENTAIS.has(arquivo.split('/')[0])) continue;
    for (const [glob, regex] of dentro ? [...proprios, ...padrao] : padrao) {
      if (regex.test(arquivo)) return { arquivo, glob };
    }
  }
  return null;
}

function saidaGit(cwd, args) {
  const result = spawnSync('git', args, {
    cwd, encoding: 'utf8', windowsHide: true, timeout: 30000,
    maxBuffer: 64 * 1024 * 1024, env: reducedEnvironment(),
  });
  return result.status === 0 ? result.stdout : null;
}

// Arquivos mudados contra a base (commits da branch) mais a árvore de trabalho (alterados,
// apagados e novos). Qualquer falha devolve ok:false e quem chama cai na trilha completa.
function arquivosMudados(cwd, opcoes = {}) {
  if (!cwd) return { ok: false, motivo: 'pasta do projeto não encontrada' };
  if (opcoes.base !== undefined && !/^[A-Za-z0-9_][A-Za-z0-9._/@{}~^-]*$/.test(opcoes.base)) {
    return { ok: false, motivo: 'base inválida' };
  }
  const topo = saidaGit(cwd, ['rev-parse', '--show-toplevel']);
  if (topo === null) return { ok: false, motivo: 'a pasta do projeto não está num repositório Git' };
  const raiz = topo.trim();
  const prefixo = (saidaGit(cwd, ['rev-parse', '--show-prefix']) || '').trim();
  if (saidaGit(raiz, ['rev-parse', '--verify', '--quiet', 'HEAD']) === null) {
    return { ok: false, motivo: 'o repositório não tem commit' };
  }
  let base = null;
  let ancora = null;
  for (const candidata of opcoes.base ? [opcoes.base] : BASES_PADRAO) {
    const comum = saidaGit(raiz, ['merge-base', 'HEAD', candidata]);
    if (comum !== null && comum.trim()) { base = candidata; ancora = comum.trim(); break; }
  }
  if (!ancora) {
    return { ok: false, motivo: opcoes.base ? `base ${opcoes.base} não encontrada` : 'sem base para comparar (nem upstream, nem origin/main, nem main)' };
  }
  const listas = [
    ['diff', '--name-only', '--no-renames', '-z', ancora, 'HEAD'],
    ['diff', '--name-only', '--no-renames', '-z', 'HEAD'],
    ['ls-files', '--others', '--exclude-standard', '-z'],
  ].map(args => saidaGit(raiz, args));
  if (listas.some(lista => lista === null)) return { ok: false, motivo: 'o Git não listou os arquivos mudados' };
  const todos = [...new Set(listas.flatMap(lista => lista.split('\0').filter(Boolean)))].sort();
  const arquivos = todos.map(arquivo => (prefixo && !arquivo.startsWith(prefixo))
    ? { arquivo, dentro: false }
    : { arquivo: arquivo.slice(prefixo.length), dentro: true });
  return { ok: true, base, arquivos };
}

const plural = (n, singular, pluralForma) => `${n} ${n === 1 ? singular : pluralForma}`;

// Escolhe a trilha de um projeto. Sem opção (undefined) vale a completa, que é o comportamento
// de antes. A opção explícita vence o auto. Sem verificacao.rapida não há trilha rápida a rodar.
// A frente é sempre explícita: sem verificacao.frente usa a rápida, e sem as duas, a completa.
// opcoes: { trilha, cwd, base, listar } — listar existe para teste.
function decidirTrilha(project, opcoes = {}) {
  const pedida = opcoes.trilha;
  if (pedida !== undefined && !TRILHAS.includes(pedida)) {
    throw new Error(`trilha inválida: ${pedida} (use rapida, frente, completa ou auto)`);
  }
  const verificacao = project.verificacao || {};
  const declarada = nome => Object.keys(verificacao[nome] || {}).length > 0;
  const listar = opcoes.listar || arquivosMudados;
  const completa = (motivo, extra = {}) => ({ pedida: pedida || null, trilha: 'completa', motivo, ...extra });

  if (pedida === undefined) return completa('padrão: sem --trilha');
  if (pedida === 'completa') return completa('pedida com --trilha completa');
  if (pedida === 'frente' && !declarada('frente') && !declarada('rapida')) {
    return completa('o projeto não declara verificacao.frente nem verificacao.rapida');
  }
  if (pedida !== 'frente' && !declarada('rapida')) return completa('o projeto não declara verificacao.rapida');

  const mudados = listar(opcoes.cwd, { base: opcoes.base });
  const risco = mudados.ok ? primeiroCaminhoDeRisco(mudados.arquivos, verificacao.caminhosDeRisco) : null;

  if (pedida === 'rapida' || pedida === 'frente') {
    const trilha = pedida === 'frente' && declarada('frente') ? 'frente' : 'rapida';
    return {
      pedida, trilha,
      motivo: trilha === pedida ? `pedida com --trilha ${pedida}` : 'pedida com --trilha frente; sem verificacao.frente, usa a rápida',
      ...(risco ? { aviso: `arquivo de risco mudado: ${risco.arquivo} (casa com ${risco.glob})`, arquivoDecisivo: risco.arquivo, glob: risco.glob } : {}),
    };
  }

  if (!mudados.ok) return completa(`não deu para listar os arquivos mudados: ${mudados.motivo}`);
  if (!mudados.arquivos.length) return completa(`nenhum arquivo mudado contra ${mudados.base}: sem como julgar o risco`);
  if (risco) {
    return completa(`arquivo de risco mudado: ${risco.arquivo} (casa com ${risco.glob})`, { arquivoDecisivo: risco.arquivo, glob: risco.glob });
  }
  const amostra = mudados.arquivos.slice(0, 3).map(item => item.arquivo).join(', ');
  const resto = mudados.arquivos.length > 3 ? ', ...' : '';
  return {
    pedida, trilha: 'rapida',
    motivo: `${plural(mudados.arquivos.length, 'arquivo mudado', 'arquivos mudados')} contra ${mudados.base} (${amostra}${resto}), nenhum em caminho de risco`,
  };
}

// Devolve o plano que vai rodar. Completa: o plano de sempre. Rápida ou frente: só o que está em
// verificacao.<trilha>, todos obrigatórios, herdando os erros de estrutura do plano.
function aplicarTrilha(plano, project, decisao, platform = process.platform) {
  const comDecisao = { ...plano, trilha: decisao.trilha, decisaoTrilha: decisao };
  if (!TRILHAS_PARCIAIS.includes(decisao.trilha) || !plano.errosBase) return comDecisao;
  const gates = comandosPortateis(project.verificacao[decisao.trilha], platform);
  const erros = plano.errosBase;
  const parcial = { ...comDecisao, gates, requiredGates: Object.keys(gates), missingGates: [], executable: !erros.length };
  if (erros.length) parcial.error = erros.join('; '); else delete parcial.error;
  return parcial;
}

// completa, rapida, frente ou mista (projetos em trilhas diferentes no mesmo verify).
function resumoTrilha(results) {
  const trilhas = [...new Set((results || []).map(result => result.trilha || 'completa'))];
  return trilhas.length === 1 ? trilhas[0] : trilhas.length ? 'mista' : 'completa';
}

function staticCheck(directory) {
  const files = [];
  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      const file = path.join(current, entry.name);
      if (entry.isDirectory() && !['node_modules', '.git'].includes(entry.name)) walk(file);
      else if (entry.isFile() && /\.html$/i.test(entry.name)) files.push(file);
    }
  }
  walk(directory);
  if (!files.length) return false;
  return files.every(file => {
    const source = fs.readFileSync(file, 'utf8');
    return /<!doctype\s+html\s*>/i.test(source)
      && /<html\b/i.test(source)
      && /<title\b[^>]*>\s*[^<]+<\/title>/i.test(source)
      && /<body\b/i.test(source)
      && /<\/html>/i.test(source);
  });
}

// Pastas geradas ou de terceiros não são código do projeto: build minificado e
// dependência instalada têm dono próprio e não devem reprovar o gate.
const PASTAS_SEM_SINTAXE = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', 'coverage',
  '.next', '.nuxt', '.output', '.svelte-kit', '.turbo', '.cache',
]);

function* arquivosJs(directory) {
  let entries;
  try { entries = fs.readdirSync(directory, { withFileTypes: true }); } catch { return; }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isSymbolicLink()) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!PASTAS_SEM_SINTAXE.has(entry.name)) yield* arquivosJs(file);
    } else if (entry.isFile() && /\.[cm]?js$/i.test(entry.name)) {
      yield file;
    }
  }
}

function syntaxCheck(directory) {
  const failures = [];
  let checked = 0;
  for (const file of arquivosJs(directory)) {
    checked++;
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
    if (result.status === 0) continue;
    const message = (result.stderr || '').split('\n').find(line => /Error/.test(line)) || 'falha no node --check';
    failures.push({ file: path.relative(directory, file), message: message.trim() });
  }
  return { checked, failures };
}

function snapshotWorkspace(root) {
  const files = {};
  const excluded = new Set(['.git', 'node_modules', 'dist', 'coverage', '.next', '.cache']);
  const ancestors = new Set();
  function walk(directory) {
    const realDirectory = fs.realpathSync(directory);
    if (ancestors.has(realDirectory)) throw new Error('ciclo de links nas fontes');
    ancestors.add(realDirectory);
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(directory, entry.name);
      const relative = path.relative(root, file).split(path.sep).join('/');
      if (relative === 'saidas/evidencias' || excluded.has(entry.name)) continue;
      if (entry.isSymbolicLink()) {
        const target = fs.statSync(file);
        files[relative] = hash(fs.readlinkSync(file));
        if (target.isDirectory()) walk(file);
        else if (target.isFile()) files[relative] = hash(fs.readlinkSync(file) + ':' + hash(fs.readFileSync(file)));
      } else if (entry.isDirectory()) {
        walk(file);
      } else if (entry.isFile()) {
        files[relative] = hash(fs.readFileSync(file));
      }
    }
    ancestors.delete(realDirectory);
  }
  walk(root);

  // An external local project is still input; do not traverse its manifest recursively.
  const configPath = path.join(root, 'baseos.config.json');
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const projects = Array.isArray(config.projects) ? config.projects : config.repositorio ? [{ root: config.repositorio }] : [];
    for (const project of projects) {
      if (typeof project.root !== 'string' || /^https?:\/\//i.test(project.root)) continue;
      const projectRoot = path.resolve(root, project.root);
      const relative = path.relative(root, projectRoot);
      if ((relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) && fs.existsSync(projectRoot)) {
        walk(projectRoot);
      }
    }
  }
  return files;
}

function gitState(root) {
  const run = args => {
    const result = spawnSync('git', args, {
      cwd: root, encoding: 'utf8', windowsHide: true, timeout: 10000, env: reducedEnvironment(),
    });
    return result.status === 0 ? result.stdout.trim() : null;
  };
  const commit = run(['rev-parse', 'HEAD']);
  const status = run(['status', '--porcelain', '--untracked-files=all']);
  return {
    commit,
    dirty: status === null ? null : status.split('\n').some(line => line && !line.includes('saidas/evidencias/')),
  };
}

function evidenceDigest(evidence) {
  const { integrity, ...body } = evidence;
  return hash(JSON.stringify(body));
}

function toolVersions(root) {
  const npm = process.platform === 'win32'
    ? [process.execPath, path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')]
    : ['npm'];
  const version = command => {
    const result = spawnSync(command[0], [...command.slice(1), '--version'], {
      cwd: root, encoding: 'utf8', windowsHide: true, timeout: 10000,
      maxBuffer: 4096, env: reducedEnvironment(),
    });
    const value = result.stdout?.trim();
    return result.status === 0 && /^(?:git version )?[0-9][0-9A-Za-z. -]*$/.test(value) ? value : 'unavailable';
  };
  return { node: process.version, npm: version(npm), git: version(['git']), platform: process.platform };
}

function createEvidence(root, capabilities, results, inputs = snapshotWorkspace(root)) {
  const evidence = {
    schemaVersion: 2,
    generatedAt: new Date().toISOString(),
    workspace: root,
    capabilities,
    trilha: resumoTrilha(results),
    git: gitState(root),
    inputs,
    tools: toolVersions(root),
    results,
  };
  evidence.integrity = evidenceDigest(evidence);
  return evidence;
}

function checkEvidence(root, evidence) {
  const errors = [];
  if (!evidence || evidence.schemaVersion !== 2 || evidence.integrity !== evidenceDigest(evidence)) {
    errors.push('evidência alterada ou schema inválido');
  }
  if (JSON.stringify(evidence?.inputs) !== JSON.stringify(snapshotWorkspace(root))) {
    errors.push('evidência desatualizada: arquivos alterados');
  }
  if (JSON.stringify(evidence?.git) !== JSON.stringify(gitState(root))) {
    errors.push('evidência desatualizada: estado Git alterado');
  }
  const results = evidence?.results;
  // Evidência sem o campo é de antes das trilhas e vale como completa.
  const parciais = Array.isArray(results)
    ? [...new Set(results.map(result => result?.trilha).filter(trilha => trilha && trilha !== 'completa'))]
    : [];
  if (parciais.length) {
    errors.push(`evidência da trilha ${parciais.map(rotuloTrilha).join(' e ')} não vale como prova de release: rode a trilha completa`);
  }
  const successful = Array.isArray(results) && results.length > 0 && results.every(result =>
    result.ok === true && result.status === 'passed'
    && Array.isArray(result.gates) && result.gates.length > 0
    && result.gates.every(gate => gate.status === 'passed' && gate.exitCode === 0)
    && !(result.missingGates || []).length
    && Array.isArray(result.requiredGates)
    && result.requiredGates.every(name => result.gates.some(gate => gate.name === name && gate.status === 'passed'))
  );
  if (!successful) errors.push('evidência sem execução completa e verde');
  return { ok: !errors.length, errors };
}

if (require.main === module && process.argv[2] === '--static-check') {
  process.exitCode = staticCheck(process.argv[3]) ? 0 : 1;
}

if (require.main === module && process.argv[2] === '--syntax-check') {
  const { checked, failures } = syntaxCheck(process.argv[3]);
  for (const failure of failures) console.error(`${failure.file}: ${failure.message}`);
  console.log(`sintaxe: ${checked - failures.length}/${checked} arquivo(s) JavaScript válidos.`);
  process.exitCode = failures.length ? 1 : 0;
}

module.exports = {
  GATE_ORDER, PROFILES, detectarGatesNode, detectarAuditNode, resolverRoot,
  montarPlanoProjeto, executarPlano, reducedEnvironment, staticCheck, syntaxCheck,
  snapshotWorkspace, createEvidence, checkEvidence,
  TRILHAS, rotuloTrilha, comandoPortatil, CAMINHOS_DE_RISCO_PADRAO, casaGlob, primeiroCaminhoDeRisco, arquivosMudados,
  decidirTrilha, aplicarTrilha, resumoTrilha,
};
