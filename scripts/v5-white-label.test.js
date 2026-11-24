'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const files = [
  'baseos.config.json',
  'README.md',
  'scripts/publicacao.js',
  'releases/4.0.0-2026-09-08.md',
  'specs/v4.1-controles-executaveis-2026-09-10.md',
];

test('superfícies distribuíveis não carregam identidade pessoal nem staging fictício ativo', () => {
  const text = files.map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
  const identidadePessoal = new RegExp(
    [['jose', 'luiz'].join(''), ['rocha', 'digital', 'studio'].join(' '), ['@', 'gmail', '\\.com'].join('')].join('|'),
    'i',
  );
  assert.doesNotMatch(text, identidadePessoal);
  const config = JSON.parse(fs.readFileSync(path.join(root, 'baseos.config.json'), 'utf8'));
  assert.equal(config.dominioStagingPadrao, '');
});

test('versão final é consistente nas fontes principais', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const config = JSON.parse(fs.readFileSync(path.join(root, 'baseos.config.json'), 'utf8'));
  assert.equal(pkg.version, '6.0.0');
  assert.equal(config.versaoBaseOS, '6.0.0');
  assert.equal(config.schemaVersion, 3);
});
