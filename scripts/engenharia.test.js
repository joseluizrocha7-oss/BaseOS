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

// ---------- verificação pelo risco: trilhas no CLI ----------

const OK = [process.execPath, '-e', 'process.exit(0)'];

// Projeto "app" dentro de um repositório Git na branch main. O script `test` do app FALHA de
// propósito: só a trilha completa chega nele, então verde numa trilha parcial prova que ela
// não rodou o test inteiro.
function fixtureTrilha({ verificacao, testeVerde = false } = {}) {
  const root = fixture(testeVerde ? 'node -e "process.exit(0)"' : 'node -e "process.exit(3)"');
  fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify({
    schemaVersion: 2,
    capabilities: ['engineering'],
    projects: [{ id: 'app', type: 'software', root: 'app', ...(verificacao ? { verificacao } : {}) }],
  }));
  fs.writeFileSync(path.join(root, '.gitignore'), 'saidas/evidencias/\n');
  fs.mkdirSync(path.join(root, 'app', 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'app', 'src', 'tela.tsx'), 'export {}\n');
  const git = (...args) => assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.t', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).status, 0);
  git('init', '-q', '-b', 'main');
  git('add', '.');
  git('commit', '-q', '-m', 'base');
  return root;
}
const VERIFICACAO = {
  rapida: { lint: OK, build: OK },
  frente: { lint: OK, 'test:relacionados': OK },
};
const rodar = (root, ...args) => spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
const ultimaEvidencia = root => {
  const dir = path.join(root, 'saidas', 'evidencias');
  const arquivos = fs.readdirSync(dir);
  assert.equal(arquivos.length, 1);
  return { arquivo: path.join('saidas', 'evidencias', arquivos[0]), prova: JSON.parse(fs.readFileSync(path.join(dir, arquivos[0]), 'utf8')) };
};
const gatesDe = prova => prova.results[0].gates.map(g => g.name);

test('verify --trilha auto: só tela → rápida, sem rodar o test inteiro, e a evidência não vale para release', () => {
  const root = fixtureTrilha({ verificacao: VERIFICACAO });
  fs.writeFileSync(path.join(root, 'app', 'src', 'tela.tsx'), 'export const a = 1\n');
  fs.writeFileSync(path.join(root, 'app', 'src', 'estilo.css'), 'a{}\n');
  const r = rodar(root, '--verify', '--trilha', 'auto');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /trilha: rápida · 2 arquivos mudados contra main \(.*\), nenhum em caminho de risco/);
  assert.match(r.stdout, /Trilha rápida: esta evidência não vale para release/);
  const { arquivo, prova } = ultimaEvidencia(root);
  assert.equal(prova.trilha, 'rapida');
  assert.equal(prova.results[0].trilha, 'rapida');
  assert.deepEqual(gatesDe(prova), ['lint', 'build']);
  const conferencia = rodar(root, '--check-evidence', arquivo);
  assert.equal(conferencia.status, 1);
  assert.match(conferencia.stderr, /trilha rápida não vale como prova de release/);
});

test('verify --trilha auto: arquivo de risco → completa, e a saída diz qual arquivo decidiu', () => {
  const root = fixtureTrilha({ verificacao: VERIFICACAO, testeVerde: true });
  fs.mkdirSync(path.join(root, 'app', 'db', 'migrations'), { recursive: true });
  fs.writeFileSync(path.join(root, 'app', 'db', 'migrations', '001_pedido.sql'), 'select 1;\n');
  const r = rodar(root, '--verify', '--trilha', 'auto');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /trilha: completa · arquivo de risco mudado: db\/migrations\/001_pedido\.sql \(casa com \*\*\/migrations\/\*\*\)/);
  const { arquivo, prova } = ultimaEvidencia(root);
  assert.equal(prova.trilha, 'completa');
  assert.equal(prova.results[0].decisaoTrilha.arquivoDecisivo, 'db/migrations/001_pedido.sql');
  assert.deepEqual(gatesDe(prova), ['lint', 'test', 'build']);
  assert.equal(rodar(root, '--check-evidence', arquivo).status, 0);
});

test('verify: sem --trilha vale a completa, como antes; sem verificacao.rapida o auto também', () => {
  const comBloco = fixtureTrilha({ verificacao: VERIFICACAO });
  fs.writeFileSync(path.join(comBloco, 'app', 'src', 'tela.tsx'), 'export const a = 1\n');
  const semOpcao = rodar(comBloco, '--verify');
  assert.equal(semOpcao.status, 1, 'o test do app falha e a completa chega nele');
  assert.doesNotMatch(semOpcao.stdout, /trilha:/);
  assert.equal(ultimaEvidencia(comBloco).prova.trilha, 'completa');

  const semConfig = fixtureTrilha({ testeVerde: true });
  fs.writeFileSync(path.join(semConfig, 'app', 'src', 'tela.tsx'), 'export const a = 1\n');
  const auto = rodar(semConfig, '--verify', '--trilha', 'auto');
  assert.equal(auto.status, 0, auto.stdout + auto.stderr);
  assert.match(auto.stdout, /trilha: completa · o projeto não declara verificacao\.rapida/);
  assert.deepEqual(gatesDe(ultimaEvidencia(semConfig).prova), ['lint', 'test', 'build']);
});

test('verify: opção explícita vence o auto', () => {
  const root = fixtureTrilha({ verificacao: VERIFICACAO });
  fs.writeFileSync(path.join(root, 'app', 'src', 'tela.tsx'), 'export const a = 1\n');
  const completa = rodar(root, '--verify', '--trilha', 'completa');
  assert.equal(completa.status, 1, 'completa pedida, só tela mudou: roda o test e falha');
  assert.match(completa.stdout, /trilha: completa · pedida com --trilha completa/);

  const risco = fixtureTrilha({ verificacao: VERIFICACAO });
  fs.mkdirSync(path.join(risco, 'app', 'db', 'migrations'), { recursive: true });
  fs.writeFileSync(path.join(risco, 'app', 'db', 'migrations', '001.sql'), 'select 1;\n');
  const rapida = rodar(risco, '--verify', '--trilha=rapida');
  assert.equal(rapida.status, 0, rapida.stdout + rapida.stderr);
  assert.match(rapida.stdout, /trilha: rápida · pedida com --trilha rapida/);
  assert.match(rapida.stdout, /AVISO: arquivo de risco mudado: db\/migrations\/001\.sql/);
});

test('verify --trilha frente: só a área da frente, e a evidência manda rodar a bateria na junção', () => {
  const root = fixtureTrilha({ verificacao: VERIFICACAO });
  fs.writeFileSync(path.join(root, 'app', 'src', 'tela.tsx'), 'export const a = 1\n');
  const r = rodar(root, '--verify', '--trilha', 'frente');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /trilha: frente · pedida com --trilha frente/);
  assert.match(r.stdout, /A bateria inteira roda uma vez por rodada, na junção, por quem orquestra/);
  const { prova } = ultimaEvidencia(root);
  assert.equal(prova.trilha, 'frente');
  assert.deepEqual(gatesDe(prova), ['lint', 'test:relacionados']);
});

test('doctor valida o bloco verificacao e lista as trilhas declaradas', () => {
  const root = fixtureTrilha({ verificacao: VERIFICACAO });
  const ok = rodar(root, '--doctor');
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /trilha rápida declarada: lint, build/);
  assert.match(ok.stdout, /trilha frente declarada: lint, test:relacionados/);
  assert.equal(fs.existsSync(path.join(root, 'saidas', 'evidencias')), false);
  const decisao = rodar(root, '--doctor', '--trilha', 'auto');
  assert.equal(decisao.status, 0, decisao.stderr);
  assert.match(decisao.stdout, /trilha: completa · nenhum arquivo mudado contra main/);
  for (const ruim of [{ rapida: { lint: 'npm run lint' } }, { rapida: { audit: OK } }, { rapida: {} }, { atalho: {} }]) {
    const quebrado = fixtureTrilha({ verificacao: ruim });
    const r = rodar(quebrado, '--doctor');
    assert.equal(r.status, 1, JSON.stringify(ruim));
    assert.match(r.stderr, /verificacao/);
  }
});

test('--trilha recusa valor inválido ou ausente e opção desconhecida continua recusada', () => {
  const root = fixtureTrilha({ verificacao: VERIFICACAO });
  assert.match(rodar(root, '--verify', '--trilha', 'turbo').stderr, /trilha inválida: turbo/);
  assert.equal(rodar(root, '--verify', '--trilha', 'turbo').status, 1);
  assert.match(rodar(root, '--verify', '--trilha').stderr, /--trilha exige um valor/);
  assert.match(rodar(root, '--verify', '--trilhas').stderr, /opção desconhecida/);
  assert.equal(fs.existsSync(path.join(root, 'saidas', 'evidencias')), false);
});
