'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'scripts', 'engenharia.js');
const source = path.join(root, 'templates', 'app-node-base');

test('template Node representativo passa pelos gates reais do engineering harness', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-reference-'));
  const app = path.join(workspace, 'app');
  fs.cpSync(source, app, { recursive: true });
  fs.writeFileSync(path.join(workspace, 'baseos.config.json'), JSON.stringify({
    schemaVersion: 2,
    capabilities: ['engineering'],
    projects: [{ id: 'app-referencia', type: 'software', root: 'app' }],
  }));

  const result = spawnSync(process.execPath, [cli, '--verify'], {
    cwd: workspace,
    encoding: 'utf8',
    windowsHide: true,
  });

  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /lint, test, build, e2e/);
  assert.equal(fs.existsSync(path.join(app, 'dist', 'index.js')), true);
  const evidenceDir = path.join(workspace, 'saidas', 'evidencias');
  const evidence = JSON.parse(fs.readFileSync(
    path.join(evidenceDir, fs.readdirSync(evidenceDir)[0]),
    'utf8',
  ));
  assert.deepEqual(evidence.results[0].gates.map(gate => gate.name), ['lint', 'test', 'build', 'e2e']);
  assert.equal(evidence.results[0].ok, true);
});
