'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {
  detectarGatesNode,
  resolverRoot,
  montarPlanoProjeto,
  executarPlano,
} = require('./engineering');

test('engineering adapter: módulo existe', () => {
  assert.equal(fs.existsSync(path.join(__dirname, 'engineering.js')), true);
});

test('engineering adapter: expõe descoberta, resolução, plano e execução', () => {
  assert.equal(typeof detectarGatesNode, 'function');
  assert.equal(typeof resolverRoot, 'function');
  assert.equal(typeof montarPlanoProjeto, 'function');
  assert.equal(typeof executarPlano, 'function');
});

test('detecção Node inclui somente gates que existem, na ordem estável', () => {
  const gates = detectarGatesNode({ scripts: {
    build: 'vite build', test: 'node --test', lint: 'eslint .', dev: 'vite',
  } }, 'npm');
  assert.deepEqual(Object.keys(gates), ['lint', 'test', 'build']);
  assert.deepEqual(gates.test, ['npm', 'run', 'test']);
});

test('resolverRoot mantém URL informativa e resolve caminho relativo', () => {
  assert.equal(resolverRoot('C:\\work', 'https://example.com/app').kind, 'remote');
  const local = resolverRoot('C:\\work', 'apps/app');
  assert.equal(local.kind, 'local');
  assert.equal(local.path, path.resolve('C:\\work', 'apps/app'));
});

test('plano Node detecta package scripts e comando declarado prevalece', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ scripts: {
    test: 'node --test', build: 'vite build',
  } }));
  const plano = montarPlanoProjeto(tmp, {
    id: 'app', type: 'software', root: '.', commands: { test: ['node', 'custom-test.js'] },
  }, 'linux');
  assert.equal(plano.stack, 'node');
  assert.deepEqual(plano.gates.test, ['node', 'custom-test.js']);
  assert.deepEqual(plano.gates.build, ['npm', 'run', 'build']);
});

test('projeto com dependências e lockfile ganha gate audit padrão, por último', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({
    dependencies: { express: '^4.19.0' },
    scripts: { test: 'node --test', build: 'vite build' },
  }));
  fs.writeFileSync(path.join(tmp, 'package-lock.json'), '{}');
  const plano = montarPlanoProjeto(tmp, { id: 'app', type: 'software', root: '.' }, 'linux');
  assert.deepEqual(plano.gates.audit, ['npm', 'audit', '--audit-level=high']);
  const nomes = Object.keys(plano.gates);
  assert.equal(nomes[nomes.length - 1], 'audit');
});

test('sem lockfile ou sem dependências não há gate audit', () => {
  const semLock = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(semLock, 'package.json'), JSON.stringify({
    dependencies: { express: '^4.19.0' }, scripts: { test: 'node --test' },
  }));
  assert.equal(montarPlanoProjeto(semLock, { id: 'a', type: 'software', root: '.' }, 'linux').gates.audit, undefined);

  const semDeps = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(semDeps, 'package.json'), JSON.stringify({ scripts: { test: 'node --test' } }));
  fs.writeFileSync(path.join(semDeps, 'package-lock.json'), '{}');
  assert.equal(montarPlanoProjeto(semDeps, { id: 'b', type: 'software', root: '.' }, 'linux').gates.audit, undefined);
});

test('script npm audit do projeto e commands.audit prevalecem sobre o padrão', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({
    dependencies: { express: '^4.19.0' },
    scripts: { audit: 'melhor-auditor', test: 'node --test' },
  }));
  fs.writeFileSync(path.join(tmp, 'package-lock.json'), '{}');
  const porScript = montarPlanoProjeto(tmp, { id: 'app', type: 'software', root: '.' }, 'linux');
  assert.deepEqual(porScript.gates.audit, ['npm', 'run', 'audit']);

  const porCommand = montarPlanoProjeto(tmp, {
    id: 'app', type: 'software', root: '.', commands: { audit: ['node', 'auditoria.js'] },
  }, 'linux');
  assert.deepEqual(porCommand.gates.audit, ['node', 'auditoria.js']);
});

test('GATE_ORDER termina em audit', () => {
  const { GATE_ORDER } = require('./engineering');
  assert.equal(GATE_ORDER[GATE_ORDER.length - 1], 'audit');
});

test('execução registra falha e não chama shell', () => {
  const chamadas = [];
  const runner = (cmd, args, options) => {
    chamadas.push({ cmd, args, options });
    return { status: cmd === 'falha' ? 2 : 0, stdout: 'ok', stderr: '' };
  };
  const resultado = executarPlano({
    id: 'app', cwd: 'C:\\work', gates: { test: ['node', '--test'], build: ['falha', 'build'] },
  }, runner, () => 10);
  assert.equal(resultado.ok, false);
  assert.equal(resultado.gates[1].exitCode, 2);
  assert.equal(chamadas[0].options.shell, false);
});
