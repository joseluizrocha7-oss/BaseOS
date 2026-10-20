'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { lerManifesto } = require('./bootstrap');
test('manifesto rejeita tipos inválidos antes de inicializar', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-manifest-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const config of [{ role: 'client', projects: 'bad' }, { role: 'template', capabilities: 'bad' }, { role: 'template', repositorioTemplate: 42 }]) {
    fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify(config));
    assert.throws(() => lerManifesto(root), /inválido/);
  }
});
