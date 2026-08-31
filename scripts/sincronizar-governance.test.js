'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test('sync cria fila ausente e nunca sobrescreve a fila de memória do cliente', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-sync-governance-'));
  const memoryDir = path.join(root, '_memoria');
  const queue = path.join(memoryDir, 'pendentes.md');
  fs.mkdirSync(memoryDir, { recursive: true });
  fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify({
    role: 'client',
    versaoBaseOS: '2.4.0',
  }, null, 2));

  const run = () => spawnSync(process.execPath, [
    path.resolve(__dirname, 'sincronizar.js'),
    root,
    '--aplicar',
  ], { encoding: 'utf8', windowsHide: true });

  try {
    const first = run();
    assert.equal(first.status, 0, first.stderr || first.stdout);
    assert.equal(fs.existsSync(queue), true, 'cliente antigo deve receber a fila ausente');

    const customerContent = '# Memória do cliente\n\n> conteúdo que o sync não pode substituir\n';
    fs.writeFileSync(queue, customerContent, 'utf8');
    const second = run();
    assert.equal(second.status, 0, second.stderr || second.stdout);
    assert.equal(fs.readFileSync(queue, 'utf8'), customerContent);
    assert.equal(fs.existsSync(`${queue}.baseos-novo`), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
