'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
function fixture(t, role, url) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-push-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q'); git('config', 'core.autocrlf', 'false'); git('remote', 'add', 'origin', url);
  fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify({ role, projects: [], repositorioTemplate: 'https://github.com/example/template.git' }));
  const run = expected => spawnSync(process.execPath, [path.join(__dirname, 'publicacao.js'), '--root', root, '--remote', 'origin', ...(expected ? ['--expected-url', expected] : [])], { encoding: 'utf8' });
  return { git, run };
}
test('preflight aceita origin autorizado do template sem alterar git', t => {
  const f = fixture(t, 'template', 'https://github.com/example/template.git');
  const before = f.git('config', '--local', '--list');
  assert.equal(f.run('git@github.com:example/template.git').status, 0);
  assert.equal(f.git('config', '--local', '--list'), before);
});
test('preflight recusa template por URL SSH equivalente no cliente', t => {
  const f = fixture(t, 'client', 'git@github.com:example/template.git');
  const r = f.run('https://github.com/example/template.git'); assert.notEqual(r.status, 0); assert.match(r.stderr, /destino do template/i);
});
test('preflight exige URL autorizada e rejeita destino diferente', t => {
  const f = fixture(t, 'client', 'https://github.com/example/client.git');
  assert.match(f.run().stderr, /expected-url/);
  assert.match(f.run('https://github.com/other/client.git').stderr, /autorizad/i);
});
test('preflight verifica todos os pushurls expandidos', t => {
  const f = fixture(t, 'client', 'https://github.com/example/client.git');
  f.git('config', '--add', 'remote.origin.pushurl', 'https://github.com/example/client.git');
  f.git('config', '--add', 'remote.origin.pushurl', 'ssh://git@github.com/example/template.git');
  assert.match(f.run('https://github.com/example/client.git').stderr, /template|autorizad/i);
});

test('preflight não contém conta pessoal ou repositório fixo', () => {
  const source = fs.readFileSync(path.join(__dirname, 'publicacao.js'), 'utf8');
  const identidadePessoal = new RegExp(['jose', 'luiz'].join('') + '|' + ['rocha', 'digital'].join(' '), 'i');
  const repositorioFixo = new RegExp(['github', '\\.com\\/[a-z0-9_-]+\\/baseos\\.git'].join(''), 'i');
  assert.doesNotMatch(source, identidadePessoal);
  assert.doesNotMatch(source, repositorioFixo);
});
