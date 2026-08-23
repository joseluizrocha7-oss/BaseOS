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
