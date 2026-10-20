'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const cli = path.join(__dirname, 'engenharia.js');

function fixture(script) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-cli-'));
  fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify({
    schemaVersion: 2,
    capabilities: ['engineering'],
    projects: [{ id: 'app', type: 'software', root: 'app' }],
  }));
  fs.mkdirSync(path.join(root, 'app'));
  fs.writeFileSync(path.join(root, 'app', 'package.json'), JSON.stringify({ scripts: { lint: 'node -e "process.exit(0)"', build: 'node -e "process.exit(0)"', test: script } }));
  return root;
}

test('engenharia CLI: doctor descobre projeto Node sem executar gate', () => {
  const root = fixture('node -e "process.exit(0)"');
  const result = spawnSync(process.execPath, [cli, '--doctor'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /app.*node.*test/s);
  assert.equal(fs.existsSync(path.join(root, 'saidas', 'evidencias')), false);
});

test('verify rejeita manifesto inválido e nenhum projeto', () => {
  const root = fixture('node --version');
  fs.writeFileSync(path.join(root,'baseos.config.json'), '{broken');
  assert.equal(spawnSync(process.execPath,[cli,'--verify'],{cwd:root}).status,1);
  fs.writeFileSync(path.join(root,'baseos.config.json'), JSON.stringify({capabilities:['engineering'],projects:[]}));
  assert.equal(spawnSync(process.execPath,[cli,'--verify'],{cwd:root}).status,1);
});

test('engenharia CLI: verify grava evidência e propaga gate vermelho', () => {
  const verde = fixture('node -e "process.exit(0)"');
  const ok = spawnSync(process.execPath, [cli, '--verify'], { cwd: verde, encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  const evidencias = fs.readdirSync(path.join(verde, 'saidas', 'evidencias'));
  assert.equal(evidencias.length, 1);
  const prova = JSON.parse(fs.readFileSync(path.join(verde, 'saidas', 'evidencias', evidencias[0]), 'utf8'));
  assert.equal(prova.results[0].ok, true);

  const vermelho = fixture('node -e "process.exit(3)"');
  const fail = spawnSync(process.execPath, [cli, '--verify'], { cwd: vermelho, encoding: 'utf8' });
  assert.equal(fail.status, 1);
});

test('verify recusa fonte alterada durante gates', () => {
 const root=fixture('node mutate.js');
 fs.writeFileSync(path.join(root,'app','mutate.js'),"require('node:fs').writeFileSync('source.js','changed')");
 const result=spawnSync(process.execPath,[cli,'--verify'],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,1,result.stdout);
});
test('verify static executa gates adicionais e grava resultado vermelho', () => {
 const root=fixture('node --version');
 fs.writeFileSync(path.join(root,'app','index.html'),'<!doctype html><html><head><title>Site</title></head><body></body></html>');
 fs.writeFileSync(path.join(root,'baseos.config.json'),JSON.stringify({capabilities:['engineering'],projects:[{id:'site',type:'site',root:'app',commands:{smoke:[process.execPath,'-e','process.exit(1)']}}]}));
 assert.equal(spawnSync(process.execPath,[cli,'--verify'],{cwd:root}).status,1);
});
