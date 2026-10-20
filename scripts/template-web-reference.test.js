'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test('frontend copia fontes verificadas e deixa o teste de navegador fora do build', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-web-reference-'));
  fs.cpSync(path.resolve(__dirname, '../templates/app-web-base'), root, { recursive: true, filter: src => path.basename(src) !== 'dist' });
  const result = spawnSync(process.execPath, ['scripts/build.js'], { cwd: root, encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
  for (const name of ['index.html', 'style.css', 'app.mjs', 'model.mjs']) {
    assert.equal(fs.readFileSync(path.join(root, 'dist', name), 'utf8'), fs.readFileSync(path.join(root, 'src', name), 'utf8'));
  }
  assert.equal(fs.existsSync(path.join(root, 'dist/checks')), false);
});
