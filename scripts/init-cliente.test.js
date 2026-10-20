'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
function fixture(t, role = 'template') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-init-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(path.join(__dirname, 'lib'), path.join(root, 'scripts/lib'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'init-cliente.js'), path.join(root, 'scripts/init-cliente.js'));
  for (const dir of ['_memoria', 'specs', 'adrs', 'releases', 'saidas', '.githooks']) fs.mkdirSync(path.join(root, dir));
  fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify({ role, versaoBaseOS: '5.0.0', schemaVersion: 3, capabilities: ['marketing', 'engineering'], projects: [], repositorioTemplate: '' }));
  fs.writeFileSync(path.join(root, '_memoria/empresa.md'), '- **Nome:** *(nome)*\n- **Setor:** *(setor)*\n');
  fs.writeFileSync(path.join(root, 'tarefas.md'), '# Tarefas\n\n- [ ] trabalho\n');
  for (const file of ['specs/interno.md', 'adrs/interno.md', 'releases/interna.md', 'saidas/interna.md', 'README.md', 'ROADMAP.md']) fs.writeFileSync(path.join(root, file), 'interno');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q'); git('config', 'core.autocrlf', 'false'); git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.invalid');
  git('add', '.'); git('commit', '-qm', 'fixture');
  return { root, git, run: args => spawnSync(process.execPath, ['scripts/init-cliente.js', ...(args || [])], { cwd: root, input: 'Cliente\nSetor\n', encoding: 'utf8' }) };
}
test('init cria workspace limpo sem documentos, histórico ou remoto do template', t => {
  const f = fixture(t); f.git('remote', 'add', 'origin', 'https://github.com/example/template.git');
  assert.equal(f.run().status, 0);
  for (const file of ['specs/interno.md', 'adrs/interno.md', 'releases/interna.md', 'saidas/interna.md', 'ROADMAP.md']) assert.equal(fs.existsSync(path.join(f.root, file)), false, file);
  assert.throws(() => f.git('rev-parse', 'HEAD'));
  assert.equal(f.git('remote'), '');
  assert.equal(f.git('config', '--local', 'core.hooksPath'), '.githooks');
  const config = JSON.parse(fs.readFileSync(path.join(f.root, 'baseos.config.json'), 'utf8'));
  assert.equal(config.repositorioTemplate, '');
});

test('init não interativo cria workspace de produto com descrição livre', t => {
  const f = fixture(t);
  const result = f.run(['--nome', 'Nebulosa', '--role', 'product', '--descricao', 'Jogo cooperativo espacial']);
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(fs.readFileSync(path.join(f.root, 'baseos.config.json'), 'utf8'));
  assert.equal(config.role, 'product');
  assert.equal(config.workspace.kind, 'Jogo cooperativo espacial');
});
test('init repetido preserva arquivos do cliente e remoto', t => {
  const f = fixture(t, 'client'); f.git('remote', 'add', 'origin', 'https://github.com/example/client.git');
  const before = fs.readFileSync(path.join(f.root, 'tarefas.md'), 'utf8');
  assert.equal(f.run().status, 0); assert.equal(f.run().status, 0);
  assert.equal(fs.readFileSync(path.join(f.root, 'tarefas.md'), 'utf8'), before);
  assert.equal(f.git('remote'), 'origin'); assert.equal(f.git('config', '--local', 'core.hooksPath'), '.githooks');
});
test('configuração inválida não altera memória nem documentos e retorna erro', t => {
  const f = fixture(t); fs.writeFileSync(path.join(f.root, 'baseos.config.json'), '{bad');
  const before = fs.readFileSync(path.join(f.root, '_memoria/empresa.md'), 'utf8');
  assert.notEqual(f.run().status, 0); assert.equal(fs.readFileSync(path.join(f.root, '_memoria/empresa.md'), 'utf8'), before);
});
test('colisão upstream falha antes de qualquer escrita', t => {
  const f = fixture(t); f.git('remote', 'add', 'origin', 'https://github.com/example/template.git'); f.git('remote', 'add', 'upstream', 'https://github.com/other/repo.git');
  const before = f.git('status', '--porcelain'); assert.notEqual(f.run().status, 0);
  assert.equal(f.git('status', '--porcelain'), before); assert.equal(f.git('remote'), 'origin\nupstream');
});
test('Git ausente bloqueia init antes de escrita', t => {
  const f = fixture(t);
  const before = f.git('status', '--porcelain');
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.toLowerCase() === 'path') env[key] = f.root;
  const r = spawnSync(process.execPath, ['scripts/init-cliente.js'], { cwd: f.root, env, input: 'Cliente\nSetor\n', encoding: 'utf8' });
  assert.notEqual(r.status, 0); assert.equal(f.git('status', '--porcelain'), before);
});
test('nome vazio encerra init com erro sem escrita', t => {
  const f = fixture(t); const before = f.git('status', '--porcelain');
  const r = spawnSync(process.execPath, ['scripts/init-cliente.js'], { cwd: f.root, input: '\n\n', encoding: 'utf8' });
  assert.notEqual(r.status, 0); assert.equal(f.git('status', '--porcelain'), before);
});
