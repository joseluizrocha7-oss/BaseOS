'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const GATE_ORDER = ['audit', 'lint', 'typecheck', 'test', 'build', 'e2e'];
const PROFILES = ['node', 'backend', 'frontend', 'static', 'custom'];
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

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

  for (const [gate, command] of Object.entries({ ...detected, ...project.commands })) {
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
    error: plan.error || null,
    isolation: 'process',
    requiredGates: plan.requiredGates || [],
    missingGates: plan.missingGates || [],
    plannedGates: Object.keys(plan.gates || {}),
    gates,
  };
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
};
