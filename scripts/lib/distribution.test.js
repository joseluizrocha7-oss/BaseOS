'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  REQUIRED_FILES,
  validarConteudoDistribuicao,
  executarSmokeDistribuicao,
} = require('./distribution');

function distributionFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-dist-'));
  for (const rel of REQUIRED_FILES) {
    const target = path.join(root, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, 'fixture');
  }
  return root;
}

test('validador aceita distribuição mínima e rejeita material interno', () => {
  const root = distributionFixture();
  assert.deepEqual(validarConteudoDistribuicao(root), []);

  fs.mkdirSync(path.join(root, 'specs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'specs', 'produto-interno.md'), 'não distribuir');
  fs.mkdirSync(path.join(root, '.git'), { recursive: true });
  fs.writeFileSync(path.join(root, '.git', 'config'), 'não distribuir');

  const erros = validarConteudoDistribuicao(root);
  assert.ok(erros.some(erro => erro.includes('specs/produto-interno.md')));
  assert.ok(erros.some(erro => erro.includes('.git/config')));
});

test('smoke executa testes, verificador e preflight usando a cópia extraída', () => {
  const root = distributionFixture();
  const calls = [];
  const runner = (command, args, options) => {
    calls.push({ command, args, cwd: options.cwd });
    return { status: 0, stdout: 'ok', stderr: '' };
  };

  const result = executarSmokeDistribuicao(root, runner, 'win32');
  assert.equal(result.ok, true);
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.cwd === root));
  assert.deepEqual(calls[0].args, ['--test']);
  assert.deepEqual(calls[1].args, ['scripts/verificar.js']);
  assert.match(calls[2].args.join(' '), /bootstrap-windows\.ps1.*-CheckOnly.*-Json/);
});

test('smoke interrompe aprovação quando qualquer etapa falha', () => {
  const root = distributionFixture();
  let count = 0;
  const result = executarSmokeDistribuicao(root, () => {
    count++;
    return { status: count === 2 ? 4 : 0, stdout: '', stderr: 'falhou' };
  }, 'linux');

  assert.equal(result.ok, false);
  assert.equal(result.steps[1].exitCode, 4);
});

test('git archive exclui documentos internos da entrega comercial', () => {
  const attributes = fs.readFileSync(path.resolve(__dirname, '..', '..', '.gitattributes'), 'utf8');
  for (const rule of ['ROADMAP.md', 'specs/*.md', 'adrs/*.md', 'saidas/diagnostico-*.md', 'saidas/evidencias/']) {
    assert.match(attributes, new RegExp(rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+export-ignore'));
  }
});

