'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { decidirPortaoFrente, paraSaida, desligado } = require('./portao-frente');
const { executarPlano } = require('./engineering');

const HOOK = path.join(__dirname, '..', 'hooks', 'portao-frente.js');
const VERDE = [process.execPath, '-e', 'process.exit(0)'];
const VERMELHO = [process.execPath, '-e', "console.error('FALHA: caso de borda sem teste');process.exit(1)"];

// Workspace descartável com Git. `frente` define os gates; sem ele o projeto não declara a trilha.
function workspace({ frente = { lint: VERDE, 'test:relacionados': VERDE }, capabilities = ['engineering'] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-portao-'));
  fs.mkdirSync(path.join(root, 'app', 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'app', 'package.json'), JSON.stringify({ scripts: { test: 'x' } }));
  fs.writeFileSync(path.join(root, 'app', 'src', 'tela.tsx'), 'export {}\n');
  fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify({
    schemaVersion: 2,
    capabilities,
    projects: [{ id: 'app', type: 'software', root: 'app', ...(frente ? { verificacao: { frente } } : {}) }],
  }));
  const git = (...args) => assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.t', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).status, 0);
  git('init', '-q', '-b', 'main');
  git('add', '.');
  git('commit', '-q', '-m', 'base');
  return root;
}
const mudar = (root, texto = 'export const a = 1\n') => fs.writeFileSync(path.join(root, 'app', 'src', 'tela.tsx'), texto);
const contador = () => {
  const estado = { chamadas: 0 };
  estado.executar = (plano, runner) => { estado.chamadas += 1; return executarPlano(plano, runner); };
  return estado;
};
const opcoes = (extra = {}) => ({ env: {}, pastaTemporaria: fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-portao-estado-')), ...extra });
const evento = (root, extra = {}) => ({ hook_event_name: 'Stop', cwd: root, session_id: 's1', stop_hook_active: false, ...extra });

test('portão: sem verificacao.frente, sem capability ou sem config não faz nada e não roda gate', () => {
  const c = contador();
  const semFrente = workspace({ frente: null });
  mudar(semFrente);
  const r = decidirPortaoFrente(evento(semFrente), opcoes({ executarPlano: c.executar }));
  assert.equal(r.acao, 'liberar');
  assert.match(r.motivo, /nenhum projeto declara verificacao\.frente/);

  const soMarketing = workspace({ capabilities: ['marketing'] });
  mudar(soMarketing);
  assert.match(decidirPortaoFrente(evento(soMarketing), opcoes({ executarPlano: c.executar })).motivo, /capability engineering/);

  const vazio = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-portao-vazio-'));
  assert.match(decidirPortaoFrente(evento(vazio), opcoes({ executarPlano: c.executar })).motivo, /sem baseos\.config\.json/);
  assert.equal(c.chamadas, 0);
});

test('portão: evento ilegível e desligar por variável liberam sem rodar gate', () => {
  const c = contador();
  const root = workspace({ frente: { lint: VERMELHO } });
  mudar(root);
  assert.equal(decidirPortaoFrente(null, opcoes({ executarPlano: c.executar })).acao, 'liberar');
  for (const valor of ['0', 'off', 'OFF', 'false', 'nao', 'não']) {
    const r = decidirPortaoFrente(evento(root), opcoes({ env: { BASEOS_PORTAO_FRENTE: valor }, executarPlano: c.executar }));
    assert.equal(r.acao, 'liberar', valor);
    assert.match(r.motivo, /desligado/);
  }
  assert.equal(desligado({ BASEOS_PORTAO_FRENTE: '1' }), false);
  assert.equal(desligado({}), false);
  assert.equal(c.chamadas, 0);
});

test('portão: nada mudou no projeto → não roda', () => {
  const c = contador();
  const root = workspace();
  const r = decidirPortaoFrente(evento(root), opcoes({ executarPlano: c.executar }));
  assert.equal(r.acao, 'liberar');
  assert.equal(r.motivo, 'nada a verificar');
  assert.equal(c.chamadas, 0);
});

test('portão: gate verde libera e o mesmo código não roda de novo na sessão', () => {
  const c = contador();
  const root = workspace();
  const o = opcoes({ executarPlano: c.executar });
  mudar(root);
  const primeira = decidirPortaoFrente(evento(root), o);
  assert.equal(primeira.acao, 'liberar');
  assert.equal(primeira.motivo, 'portão da frente verde');
  assert.equal(c.chamadas, 1);
  assert.equal(decidirPortaoFrente(evento(root), o).motivo, 'nada a verificar', 'mesmo estado: não repete');
  assert.equal(c.chamadas, 1);
  mudar(root, 'export const a = 2\n');
  assert.equal(decidirPortaoFrente(evento(root), o).motivo, 'portão da frente verde');
  assert.equal(c.chamadas, 2, 'código mudou: roda de novo');
  // outra sessão não herda o estado
  assert.equal(decidirPortaoFrente(evento(root, { session_id: 's2' }), o).motivo, 'portão da frente verde');
  assert.equal(c.chamadas, 3);
});

test('portão: gate vermelho bloqueia e devolve o gate, o comando e o fim da saída', () => {
  const root = workspace({ frente: { lint: VERDE, 'test:relacionados': VERMELHO, build: VERDE } });
  mudar(root);
  const r = decidirPortaoFrente(evento(root), opcoes());
  assert.equal(r.acao, 'bloquear');
  assert.match(r.mensagem, /Portão da frente falhou\. Não encerre ainda/);
  assert.match(r.mensagem, /Projeto app · trilha frente/);
  assert.match(r.mensagem, /test:relacionados falhou \(código 1\)/);
  assert.match(r.mensagem, /FALHA: caso de borda sem teste/);
  assert.match(r.mensagem, /Não rodaram: build\./);
  assert.doesNotMatch(r.mensagem, /lint falhou/);
});

test('portão: falha repetida sem mudança só bloqueia de novo se o agente não estava continuando', () => {
  const c = contador();
  const root = workspace({ frente: { lint: VERMELHO } });
  const o = opcoes({ executarPlano: c.executar });
  mudar(root);
  assert.equal(decidirPortaoFrente(evento(root), o).acao, 'bloquear');
  // o agente continuou (stop_hook_active) e não mudou nada: encerra com aviso, sem laço
  const parou = decidirPortaoFrente(evento(root, { stop_hook_active: true }), o);
  assert.equal(parou.acao, 'liberar');
  assert.match(parou.aviso, /nada mudou desde a última tentativa/);
  assert.equal(c.chamadas, 1, 'não gastou outra rodada de gates');
  // tentativa nova de encerrar, sem continuação: confere de novo
  assert.equal(decidirPortaoFrente(evento(root), o).acao, 'bloquear');
  assert.equal(c.chamadas, 2);
  // mudou o código: confere de novo mesmo continuando
  mudar(root, 'export const a = 3\n');
  assert.equal(decidirPortaoFrente(evento(root, { stop_hook_active: true }), o).acao, 'bloquear');
  assert.equal(c.chamadas, 3);
});

test('portão: manifesto inválido e plano inválido avisam e liberam', () => {
  const root = workspace();
  fs.writeFileSync(path.join(root, 'baseos.config.json'), '{quebrado');
  const invalido = decidirPortaoFrente(evento(root), opcoes());
  assert.equal(invalido.acao, 'liberar');
  assert.match(invalido.aviso, /baseos\.config\.json inválido/);

  const comErro = workspace({ frente: { lint: VERDE } });
  fs.writeFileSync(path.join(comErro, 'app', 'package.json'), '{quebrado');
  mudar(comErro);
  const plano = decidirPortaoFrente(evento(comErro), opcoes());
  assert.equal(plano.acao, 'liberar');
  assert.match(plano.aviso, /plano de app inválido/);
});

test('portão: o cwd do agente em subpasta ou worktree acha o config mais próximo', () => {
  const root = workspace({ frente: { lint: VERMELHO } });
  mudar(root);
  const r = decidirPortaoFrente(evento(path.join(root, 'app', 'src')), opcoes());
  assert.equal(r.acao, 'bloquear');
});

test('paraSaida segue o contrato do hook Stop', () => {
  const bloqueio = paraSaida({ acao: 'bloquear', mensagem: 'corrija' });
  assert.equal(bloqueio.codigo, 2);
  assert.deepEqual(JSON.parse(bloqueio.stdout), { decision: 'block', reason: 'corrija' });
  assert.doesNotMatch(bloqueio.stderr, /No such file or directory/);
  assert.deepEqual(paraSaida({ acao: 'liberar', motivo: 'x' }), { codigo: 0, stdout: '', stderr: '' });
  const aviso = paraSaida({ acao: 'liberar', motivo: 'x', aviso: 'atenção' });
  assert.equal(aviso.codigo, 0);
  assert.deepEqual(JSON.parse(aviso.stdout), { systemMessage: 'atenção' });
});

// ---------- o hook como o Claude Code o chama: JSON na entrada padrão, código de saída ----------

function chamarHook(entrada, { env = {}, cwd } = {}) {
  return spawnSync(process.execPath, [HOOK], {
    input: typeof entrada === 'string' ? entrada : JSON.stringify(entrada),
    encoding: 'utf8',
    cwd,
    env: { ...process.env, BASEOS_PORTAO_FRENTE: '', ...env },
  });
}

test('hook Stop: falha de gate sai com código 2 e JSON decision=block; verde sai 0 e calado', () => {
  const vermelho = workspace({ frente: { 'test:relacionados': VERMELHO } });
  mudar(vermelho);
  const r = chamarHook(evento(vermelho, { session_id: 'hook-vermelho' }));
  assert.equal(r.status, 2, r.stderr);
  const corpo = JSON.parse(r.stdout);
  assert.equal(corpo.decision, 'block');
  assert.match(corpo.reason, /test:relacionados falhou/);
  assert.match(corpo.reason, /FALHA: caso de borda sem teste/);

  const verde = workspace();
  mudar(verde);
  const ok = chamarHook(evento(verde, { session_id: 'hook-verde' }));
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stdout, '');
});

test('hook Stop: falha aberta com entrada ilegível, sem verificacao.frente e com a variável de desligar', () => {
  const root = workspace({ frente: { lint: VERMELHO } });
  mudar(root);
  for (const lixo of ['', 'null', '[]', '{quebrado', '42']) {
    const r = chamarHook(lixo, { cwd: root });
    assert.equal(r.status, 0, `entrada ${JSON.stringify(lixo)}: ${r.stderr}`);
    assert.equal(r.stdout, '');
  }
  const desligada = chamarHook(evento(root, { session_id: 'hook-off' }), { env: { BASEOS_PORTAO_FRENTE: '0' } });
  assert.equal(desligada.status, 0);
  assert.equal(desligada.stdout, '');

  const semFrente = workspace({ frente: null });
  mudar(semFrente);
  const nada = chamarHook(evento(semFrente, { session_id: 'hook-sem' }));
  assert.equal(nada.status, 0);
  assert.equal(nada.stdout, '');
});

test('settings.json do template liga o hook Stop e o sync leva o script junto', () => {
  const raiz = path.join(__dirname, '..', '..');
  const settings = JSON.parse(fs.readFileSync(path.join(raiz, '.claude', 'settings.json'), 'utf8'));
  const entradas = settings.hooks.Stop;
  assert.equal(entradas.length, 1);
  assert.equal(entradas[0].matcher, undefined, 'Stop não tem matcher');
  const hook = entradas[0].hooks[0];
  assert.equal(hook.type, 'command');
  assert.match(hook.command, /scripts\/hooks\/portao-frente\.js/);
  assert.ok(hook.timeout >= 600, 'timeout em segundos, folgado para typecheck e testes');
  assert.equal(fs.existsSync(path.join(raiz, 'scripts', 'hooks', 'portao-frente.js')), true);
  const sincronizar = fs.readFileSync(path.join(raiz, 'scripts', 'sincronizar.js'), 'utf8');
  for (const arquivo of ['scripts/hooks/portao-frente.js', 'scripts/lib/portao-frente.js', 'scripts/lib/portao-frente.test.js']) {
    assert.ok(sincronizar.includes(`'${arquivo}'`), `NUCLEO sem ${arquivo}`);
  }
});
