'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');

test('distribuição oferece primeiro clique para Windows e macOS/Linux', () => {
  const windows = fs.readFileSync(path.join(root, 'INICIAR-BASEOS.cmd'), 'utf8');
  const unix = fs.readFileSync(path.join(root, 'INICIAR-BASEOS.sh'), 'utf8');

  assert.match(windows, /bootstrap-windows\.ps1/i);
  assert.match(unix, /for tool in node npm git/);
  assert.match(unix, /command -v "\$tool"/);
  assert.match(unix, /npm run init:cliente/);
});

test('bootstrap Windows tem diagnóstico sem mutação e reporta os três requisitos', {
  skip: process.platform !== 'win32',
}, () => {
  const script = path.join(root, 'scripts', 'bootstrap-windows.ps1');
  const result = spawnSync('powershell.exe', [
    '-NoLogo', '-NoProfile', '-ExecutionPolicy', 'Bypass',
    '-File', script, '-CheckOnly', '-Json',
  ], { cwd: root, encoding: 'utf8', windowsHide: true });

  assert.equal(result.status, 0, result.stderr || result.stdout);
  const status = JSON.parse(result.stdout.trim());
  assert.equal(typeof status.node.available, 'boolean');
  assert.equal(typeof status.npm.available, 'boolean');
  assert.equal(typeof status.git.available, 'boolean');
  assert.equal(status.mode, 'check-only');
});

test('bootstrap orienta por fontes oficiais e não transforma Python em requisito', () => {
  const windows = fs.readFileSync(path.join(root, 'scripts', 'bootstrap-windows.ps1'), 'utf8');
  const unix = fs.readFileSync(path.join(root, 'INICIAR-BASEOS.sh'), 'utf8');
  const combined = `${windows}\n${unix}`;

  assert.match(combined, /nodejs\.org/);
  assert.match(combined, /git-scm\.com/);
  assert.doesNotMatch(combined, /pip install|python(?:3)?\s+-m\s+pip/i);
});
