'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const GATE_ORDER = ['lint', 'typecheck', 'test', 'build', 'e2e', 'audit'];

function detectarGatesNode(packageJson, npmExecutable = 'npm') {
  const scripts = packageJson && packageJson.scripts || {};
  const prefix = Array.isArray(npmExecutable) ? npmExecutable : [npmExecutable];
  const gates = {};
  for (const gate of GATE_ORDER) {
    if (typeof scripts[gate] === 'string') gates[gate] = [...prefix, 'run', gate];
  }
  return gates;
}

function detectarAuditNode(packageJson, projectDir, npmExecutable = 'npm') {
  const pkg = packageJson || {};
  const totalDeps = Object.keys(pkg.dependencies || {}).length
    + Object.keys(pkg.devDependencies || {}).length;
  if (totalDeps === 0) return null;
  const temLockfile = ['package-lock.json', 'npm-shrinkwrap.json']
    .some(nome => fs.existsSync(path.join(projectDir, nome)));
  if (!temLockfile) return null;
  const prefix = Array.isArray(npmExecutable) ? npmExecutable : [npmExecutable];
  return [...prefix, 'audit', '--audit-level=high'];
}

function resolverRoot(workspaceRoot, projectRoot) {
  if (/^https?:\/\//i.test(projectRoot)) {
    return { kind: 'remote', path: projectRoot, exists: false, executable: false };
  }
  const resolved = path.isAbsolute(projectRoot)
    ? path.normalize(projectRoot)
    : path.resolve(workspaceRoot, projectRoot);
  return { kind: 'local', path: resolved, exists: fs.existsSync(resolved), executable: fs.existsSync(resolved) };
}

function montarPlanoProjeto(workspaceRoot, project, platform = process.platform) {
  const root = resolverRoot(workspaceRoot, project.root);
  if (root.kind === 'remote') {
    return { id: project.id, type: project.type, root: project.root, cwd: null, stack: 'remote', gates: {}, executable: false };
  }
  if (!root.exists) {
    return { id: project.id, type: project.type, root: project.root, cwd: root.path, stack: 'unknown', gates: {}, executable: false, error: 'root não encontrado' };
  }

  let stack = 'unknown';
  let detectados = {};
  const packagePath = path.join(root.path, 'package.json');
  if (fs.existsSync(packagePath)) {
    stack = 'node';
    try {
      const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      const npmCommand = platform === 'win32'
        ? [process.execPath, path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')]
        : ['npm'];
      detectados = detectarGatesNode(pkg, npmCommand);
      if (!detectados.audit) {
        const auditPadrao = detectarAuditNode(pkg, root.path, npmCommand);
        if (auditPadrao) detectados.audit = auditPadrao;
      }
    } catch (err) {
      return { id: project.id, type: project.type, root: project.root, cwd: root.path, stack, gates: {}, executable: false, error: `package.json inválido: ${err.message}` };
    }
  }

  const gates = { ...detectados, ...(project.commands || {}) };
  return {
    id: project.id,
    type: project.type,
    root: project.root,
    cwd: root.path,
    stack,
    gates,
    executable: Object.keys(gates).length > 0,
  };
}

function tail(text, limit = 4000) {
  const value = text || '';
  return value.length > limit ? value.slice(-limit) : value;
}

function executarPlano(plano, runner = spawnSync, now = () => Date.now()) {
  const gates = [];
  for (const [name, command] of Object.entries(plano.gates || {})) {
    const started = now();
    const result = runner(command[0], command.slice(1), {
      cwd: plano.cwd,
      encoding: 'utf8',
      shell: false,
      windowsHide: true,
    });
    const exitCode = Number.isInteger(result.status) ? result.status : 1;
    gates.push({
      name,
      command,
      exitCode,
      durationMs: Math.max(0, now() - started),
      stdoutTail: tail(result.stdout),
      stderrTail: tail(result.stderr || result.error && result.error.message),
    });
  }
  return {
    project: plano.id,
    cwd: plano.cwd,
    stack: plano.stack,
    ok: gates.length > 0 && gates.every(g => g.exitCode === 0),
    gates,
  };
}

module.exports = {
  GATE_ORDER,
  detectarGatesNode,
  detectarAuditNode,
  resolverRoot,
  montarPlanoProjeto,
  executarPlano,
};
