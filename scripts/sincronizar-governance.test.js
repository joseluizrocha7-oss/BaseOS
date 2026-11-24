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

test('sync propaga hooks e alegações sem tocar permissões nem o arquivo do cliente', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-sync-hooks-'));
  fs.mkdirSync(path.join(root, '_memoria'), { recursive: true });
  fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify({ role: 'client', versaoBaseOS: '5.0.0' }, null, 2));
  const settingsFile = path.join(root, '.claude', 'settings.json');
  const permissoes = { allow: ['Bash(npm run build)'], deny: ['Read(**/.env)'] };
  fs.writeFileSync(settingsFile, JSON.stringify({ permissions: permissoes }, null, 2));
  const alegacoes = path.join(root, '_memoria', 'alegacoes.md');

  const run = () => spawnSync(process.execPath, [path.resolve(__dirname, 'sincronizar.js'), root, '--aplicar'],
    { encoding: 'utf8', windowsHide: true });
  try {
    const first = run();
    assert.equal(first.status, 0, first.stderr || first.stdout);
    const settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
    assert.deepEqual(settings.permissions, permissoes);
    const comandos = settings.hooks.PreToolUse.flatMap(entry => entry.hooks.map(hook => hook.command)).join('\n');
    assert.match(comandos, /proteger-quarentena\.js/);
    assert.match(comandos, /checkpoint-publicacao\.js/);
    const comandosStop = settings.hooks.Stop.flatMap(entry => entry.hooks.map(hook => hook.command)).join('\n');
    assert.match(comandosStop, /portao-frente\.js/, 'o sync leva o hook Stop do portão da frente');
    for (const arquivo of ['scripts/hooks/portao-frente.js', 'scripts/lib/portao-frente.js', 'scripts/lib/portao-frente.test.js']) {
      assert.equal(fs.existsSync(path.join(root, arquivo)), true, arquivo);
    }
    assert.equal(fs.existsSync(path.join(root, 'scripts', 'hooks', 'proteger-quarentena.js')), true);
    assert.equal(fs.existsSync(path.join(root, 'scripts', 'lib', 'hooks.js')), true);
    assert.equal(fs.existsSync(alegacoes), true, 'cliente antigo recebe o registro de alegações');
    assert.equal(fs.existsSync(path.join(root, '.baseos-backup')), true);

    const proprio = '# Alegações do cliente\n\n## Comprovadas\n\n| 20 anos de mercado | contrato social | 2026-09-01 |\n';
    fs.writeFileSync(alegacoes, proprio, 'utf8');
    const antes = fs.readFileSync(settingsFile, 'utf8');
    const second = run();
    assert.equal(second.status, 0, second.stderr || second.stdout);
    assert.equal(fs.readFileSync(alegacoes, 'utf8'), proprio);
    assert.equal(fs.existsSync(`${alegacoes}.baseos-novo`), false);
    assert.equal(fs.readFileSync(settingsFile, 'utf8'), antes, 'segunda passada não reescreve o settings');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
