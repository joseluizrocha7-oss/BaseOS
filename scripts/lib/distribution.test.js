'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  REQUIRED_FILES,
  validarConteudoDistribuicao,
  executarSmokeDistribuicao,
  extrairZip,
  executarJornadaComprador,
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

test('distribuição exige as três governanças e a fila de memória', () => {
  for (const file of [
    '_memoria/pendentes.md',
    'scripts/seguranca.js',
    'scripts/contexto.js',
    'scripts/memoria.js',
    'scripts/lib/governance.js',
    'scripts/projeto.js',
    'scripts/lib/blueprints.js',
    'templates/project-blueprints/registry.json',
    'templates/project-blueprints/base.md',
  ]) {
    assert.ok(REQUIRED_FILES.includes(file), `${file} precisa viajar no pacote`);
  }
});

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

test('smoke executa testes, governanças, verificador e preflight usando a cópia extraída', () => {
  const root = distributionFixture();
  const calls = [];
  const runner = (command, args, options) => {
    calls.push({ command, args, cwd: options.cwd });
    return { status: 0, stdout: 'ok', stderr: '' };
  };

  const result = executarSmokeDistribuicao(root, runner, 'win32');
  assert.equal(result.ok, true);
  assert.equal(calls.length, 5);
  assert.ok(calls.every(call => call.cwd === root));
  assert.deepEqual(calls[0].args, ['--test']);
  assert.deepEqual(calls[1].args, ['scripts/seguranca.js']);
  assert.deepEqual(calls[2].args, ['scripts/contexto.js']);
  assert.deepEqual(calls[3].args, ['scripts/verificar.js']);
  assert.match(calls[4].args.join(' '), /bootstrap-windows\.ps1.*-CheckOnly.*-Json/);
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

test('jornada do comprador inicializa uma cópia descartável sem tocar o pacote extraído', () => {
  const source = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-buyer-source-'));
  fs.mkdirSync(path.join(source, '_memoria'));
  fs.writeFileSync(path.join(source, 'baseos.config.json'), JSON.stringify({ role: 'template' }));
  fs.writeFileSync(path.join(source, '_memoria', 'empresa.md'), '- **Nome:**\n- **Setor:**\n');
  fs.writeFileSync(path.join(source, '_memoria', 'pendentes.md'), '# Memória pendente\n');
  const calls = [];
  const runner = (command, args, options) => {
    calls.push({ command, args, cwd: options.cwd, input: options.input, env: options.env });
    if (args.includes('scripts/init-cliente.js')) {
      fs.writeFileSync(path.join(options.cwd, 'baseos.config.json'), JSON.stringify({ role: 'client' }));
      fs.writeFileSync(path.join(options.cwd, '_memoria', 'empresa.md'), '- **Nome:** Cliente Smoke\n- **Setor:** Serviços\n');
    }
    return { status: 0, stdout: 'ok', stderr: '' };
  };

  const result = executarJornadaComprador(source, runner);
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(calls.length, 2);
  assert.match(calls[0].input, /Cliente Smoke\nServiços/);
  assert.equal(calls[0].env.BASEOS_SKIP_OPTIONAL_SETUP, '1');
  assert.match(calls[0].args.join(' '), /init-cliente\.js.*--sem-plugin/);
  assert.notEqual(calls[0].cwd, source);
  assert.equal(JSON.parse(fs.readFileSync(path.join(source, 'baseos.config.json'))).role, 'template');
});

test('init oferece modo offline para a jornada de distribuição', () => {
  const init = fs.readFileSync(path.resolve(__dirname, '..', 'init-cliente.js'), 'utf8');
  assert.match(init, /--sem-plugin/);
  assert.match(init, /BASEOS_SKIP_OPTIONAL_SETUP/);
});

test('git archive exclui documentos internos da entrega comercial', () => {
  const attributes = fs.readFileSync(path.resolve(__dirname, '..', '..', '.gitattributes'), 'utf8');
  for (const rule of ['ROADMAP.md', 'specs/*.md', 'adrs/*.md', 'saidas/diagnostico-*.md', 'saidas/evidencias/']) {
    assert.match(attributes, new RegExp(rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+export-ignore'));
  }
});

test('extração Windows preserva caminhos com espaços e propaga erro real', {
  skip: process.platform !== 'win32',
}, () => {
  const tempBase = path.resolve(__dirname, '..', '..', 'tmp');
  fs.mkdirSync(tempBase, { recursive: true });
  const root = fs.mkdtempSync(path.join(tempBase, 'arquivo com espaços '));
  const source = path.join(root, 'origem');
  const zip = path.join(root, 'pacote com espaços.zip');
  const destination = path.join(root, 'destino com espaços');
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source, 'prova.txt'), 'ok');

  const create = spawnSync('powershell.exe', [
    '-NoLogo', '-NoProfile', '-Command',
    "$ErrorActionPreference='Stop'; Compress-Archive -Path (Join-Path $env:BASEOS_SOURCE '*') -DestinationPath $env:BASEOS_ZIP -Force",
  ], {
    encoding: 'utf8',
    windowsHide: true,
    env: { ...process.env, BASEOS_SOURCE: source, BASEOS_ZIP: zip },
  });
  assert.equal(create.status, 0, create.stderr);

  const extract = extrairZip(zip, destination);
  assert.equal(extract.status, 0, extract.stderr);
  assert.equal(fs.readFileSync(path.join(destination, 'prova.txt'), 'utf8'), 'ok');

  const missing = extrairZip(path.join(root, 'não-existe.zip'), path.join(root, 'falha'));
  assert.notEqual(missing.status, 0);
  fs.rmSync(root, { recursive: true, force: true });
});
