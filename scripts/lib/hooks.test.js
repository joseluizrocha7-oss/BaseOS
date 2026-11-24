'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  lerEvento,
  ehQuarentena,
  decidirEscritaQuarentena,
  decidirComandoPublicacao,
  invocaPublicacao,
} = require('./hooks');

const ROOT = path.resolve(__dirname, '..', '..');
const CWD_WIN = 'C:\\Users\\ana\\cliente';
const CWD_POSIX = '/home/ana/cliente';

function evento(tool_name, tool_input, cwd = CWD_WIN) {
  return { hook_event_name: 'PreToolUse', cwd, tool_name, tool_input };
}

function rodar(script, stdin) {
  return spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'hooks', script)], {
    input: stdin,
    encoding: 'utf8',
    timeout: 5000,
  });
}

test('lerEvento devolve null para entrada inutilizável, sem lançar', () => {
  for (const entrada of ['', '   ', 'null', '{quebrado', '42', '"texto"', '[]']) {
    assert.equal(lerEvento(entrada), null, JSON.stringify(entrada));
  }
  assert.deepEqual(lerEvento('{"tool_name":"Write"}'), { tool_name: 'Write' });
});

test('ehQuarentena reconhece o alvo em toda forma de caminho', () => {
  const casos = [
    ['C:\\Users\\ana\\cliente\\_memoria\\pendentes.md', CWD_WIN],
    ['c:\\users\\ana\\cliente\\_memoria\\PENDENTES.md', CWD_WIN],
    ['C:/Users/ana/cliente/_memoria/pendentes.md', CWD_WIN],
    ['_memoria/pendentes.md', CWD_WIN],
    ['_memoria\\pendentes.md', CWD_WIN],
    ['./_memoria/pendentes.md', CWD_WIN],
    ['/home/ana/cliente/_memoria/pendentes.md', CWD_POSIX],
    ['_memoria/../_memoria/pendentes.md', CWD_POSIX],
  ];
  for (const [alvo, cwd] of casos) assert.equal(ehQuarentena(alvo, cwd), true, alvo);
});

test('ehQuarentena deixa passar o resto da memória e do workspace', () => {
  const casos = [
    '_memoria/empresa.md',
    '_memoria/decisoes.md',
    '_memoria/pendentes.md.bak',
    'outra/_memoria/pendentes.md',
    'C:\\Users\\ana\\outro-cliente\\_memoria\\pendentes.md',
    'README.md',
  ];
  for (const alvo of casos) assert.equal(ehQuarentena(alvo, CWD_WIN), false, alvo);
});

test('decidirEscritaQuarentena nega Edit, Write e MultiEdit na fila e cita o CLI', () => {
  for (const tool of ['Edit', 'Write', 'MultiEdit']) {
    const decisao = decidirEscritaQuarentena(evento(tool, { file_path: '_memoria/pendentes.md' }));
    assert.equal(decisao.permissionDecision, 'deny', tool);
    assert.match(decisao.permissionDecisionReason, /npm run memoria/);
  }
});

test('decidirEscritaQuarentena não objeta a outros arquivos', () => {
  assert.equal(decidirEscritaQuarentena(evento('Write', { file_path: '_memoria/empresa.md' })), null);
  assert.equal(decidirEscritaQuarentena(evento('Read', { file_path: '_memoria/pendentes.md' })), null);
});

test('decidirEscritaQuarentena falha fechado com evento inutilizável', () => {
  for (const ev of [null, {}, evento('Write', {}), evento('Write', { file_path: '' }), { tool_name: 'Write', tool_input: { file_path: '_memoria/pendentes.md' } }]) {
    const decisao = decidirEscritaQuarentena(ev);
    assert.equal(decisao?.permissionDecision, 'deny', JSON.stringify(ev));
    assert.match(decisao.permissionDecisionReason, /disableAllHooks/);
  }
});

test('invocaPublicacao reconhece qualquer forma de chamar os scripts de postagem', () => {
  const casos = [
    'node --env-file=.env scripts/postar-instagram.js conteudo/2026-09-19-post',
    'node scripts/postar-facebook.js',
    'npm run postar',
    'npm.cmd run postar:instagram',
    'npm run-script postar',
    'cd scripts && node postar-instagram.js',
    'node .\\scripts\\postar-facebook.js',
    'NODE_ENV=production node scripts/postar-linkedin.js',
    'node "scripts/postar-instagram.js"',
    'node scripts/POSTAR-INSTAGRAM.JS',
  ];
  for (const comando of casos) assert.equal(invocaPublicacao(comando), true, comando);
});

test('invocaPublicacao deixa passar comandos sem publicação', () => {
  const casos = ['npm test', 'git status', 'node scripts/verificar.js', 'npm run postagem-teste-nao', 'echo postar'];
  for (const comando of casos) assert.equal(invocaPublicacao(comando), false, comando);
});

test('decidirComandoPublicacao pede confirmação e falha perguntando', () => {
  const decisao = decidirComandoPublicacao(evento('Bash', { command: 'npm run postar' }));
  assert.equal(decisao.permissionDecision, 'ask');
  assert.match(decisao.permissionDecisionReason, /aprovação explícita/);
  assert.equal(decidirComandoPublicacao(evento('Bash', { command: 'npm test' })), null);
  for (const ev of [null, {}, evento('Bash', {}), evento('Bash', { command: 42 })]) {
    const falha = decidirComandoPublicacao(ev);
    assert.equal(falha?.permissionDecision, 'ask', JSON.stringify(ev));
    assert.match(falha.permissionDecisionReason, /disableAllHooks/);
  }
});

test('CLI da quarentena: só o JSON de decisão no stdout, rápido', () => {
  const inicio = Date.now();
  const negado = rodar('proteger-quarentena.js', JSON.stringify(evento('Write', { file_path: '_memoria/pendentes.md' })));
  assert.ok(Date.now() - inicio < 1000, 'hook deve responder em menos de 1s');
  assert.equal(negado.status, 0);
  const saida = JSON.parse(negado.stdout);
  assert.equal(saida.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(saida.hookSpecificOutput.permissionDecision, 'deny');

  const livre = rodar('proteger-quarentena.js', JSON.stringify(evento('Write', { file_path: '_memoria/empresa.md' })));
  assert.equal(livre.status, 0);
  assert.equal(livre.stdout, '');

  for (const entrada of ['', 'null', '{quebrado']) {
    const falha = rodar('proteger-quarentena.js', entrada);
    assert.equal(JSON.parse(falha.stdout).hookSpecificOutput.permissionDecision, 'deny', JSON.stringify(entrada));
  }
});

test('CLI da publicação: pergunta em forma variante e com stdin inutilizável', () => {
  const perguntou = rodar('checkpoint-publicacao.js', JSON.stringify(evento('Bash', { command: 'cd scripts && node postar-instagram.js' })));
  assert.equal(perguntou.status, 0);
  assert.equal(JSON.parse(perguntou.stdout).hookSpecificOutput.permissionDecision, 'ask');

  const livre = rodar('checkpoint-publicacao.js', JSON.stringify(evento('Bash', { command: 'npm test' })));
  assert.equal(livre.stdout, '');

  for (const entrada of ['', 'null', '{quebrado']) {
    const falha = rodar('checkpoint-publicacao.js', entrada);
    assert.equal(JSON.parse(falha.stdout).hookSpecificOutput.permissionDecision, 'ask', JSON.stringify(entrada));
  }
});

// Sync: o settings.json do cliente só recebe as entradas de hook do produto que
// faltam. Permissões e hooks próprios do cliente ficam como estão.
test('mesclarHooks acrescenta só o hook que falta e preserva o resto do cliente', () => {
  const { mesclarHooks } = require('./hooks');
  const template = {
    permissions: { deny: ['Bash(rm -rf:*)'] },
    hooks: { PreToolUse: [
      { matcher: 'Edit|Write|MultiEdit', hooks: [{ type: 'command', command: 'node q.js', timeout: 10 }] },
      { matcher: 'Bash', hooks: [{ type: 'command', command: 'node p.js', timeout: 10 }] },
    ] },
  };
  const cliente = {
    permissions: { allow: ['Bash(npm test)'] },
    hooks: {
      PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node p.js', timeout: 5 }] }],
      Stop: [{ hooks: [{ type: 'command', command: 'node proprio.js' }] }],
    },
  };
  const r = mesclarHooks(template, cliente);
  assert.deepEqual(r.adicionados, ['node q.js']);
  assert.deepEqual(r.settings.permissions, { allow: ['Bash(npm test)'] });
  assert.deepEqual(r.settings.hooks.Stop, cliente.hooks.Stop);
  assert.equal(r.settings.hooks.PreToolUse.length, 2);
  assert.equal(r.settings.hooks.PreToolUse[0].hooks[0].timeout, 5, 'hook do cliente não é reescrito');
  assert.deepEqual(r.settings.hooks.PreToolUse[1], template.hooks.PreToolUse[0]);
  assert.deepEqual(mesclarHooks(template, r.settings).adicionados, [], 'segunda passada não muda nada');
  assert.deepEqual(cliente.hooks.PreToolUse.length, 1, 'entrada do cliente não é mutada');
});

test('mesclarHooks em cliente sem settings recebe só o bloco hooks', () => {
  const { mesclarHooks } = require('./hooks');
  const template = { permissions: { deny: ['x'] }, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node p.js' }] }] } };
  const r = mesclarHooks(template, {});
  assert.deepEqual(r.settings, { hooks: template.hooks });
  assert.deepEqual(r.adicionados, ['node p.js']);
});

// Revisão independente de 2026-09-19 — achados reproduzidos que viraram regra.
test('Bash que escreve na quarentena é negado; leitura e o CLI passam', () => {
  const { decidirComandoBash } = require('./hooks');
  const negados = [
    'echo texto >> _memoria/pendentes.md',
    'echo x > _memoria\\pendentes.md',
    'Set-Content -Path _memoria/pendentes.md -Value x',
    'Add-Content _memoria/pendentes.md x',
    'cp /tmp/x _memoria/pendentes.md',
    'mv novo.md _memoria/pendentes.md',
    'sed -i s/a/b/ _memoria/pendentes.md',
    'node -e "require(\'fs\').appendFileSync(\'_memoria/pendentes.md\',\'x\')"',
    'echo x | tee -a _memoria/pendentes.md',
  ];
  for (const command of negados) {
    assert.equal(decidirComandoBash(evento('Bash', { command }))?.permissionDecision, 'deny', command);
  }
  for (const command of ['cat _memoria/pendentes.md', 'grep -c id _memoria/pendentes.md', 'npm run memoria -- listar', 'git diff _memoria/pendentes.md']) {
    assert.equal(decidirComandoBash(evento('Bash', { command })), null, command);
  }
  assert.equal(decidirComandoBash(evento('Bash', { command: 'node scripts/postar-instagram' }))?.permissionDecision, 'ask');
});

test('script de postagem sem extensão também pede confirmação', () => {
  for (const comando of ['node scripts/postar-instagram', 'node scripts/postar-facebook conteudo/x']) {
    assert.equal(invocaPublicacao(comando), true, comando);
  }
});

test('ehQuarentena resolve junção e nome curto pelo caminho real', { skip: process.platform !== 'win32' }, () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-quarentena-'));
  fs.mkdirSync(path.join(raiz, '_memoria'));
  fs.writeFileSync(path.join(raiz, '_memoria', 'pendentes.md'), '');
  fs.symlinkSync(path.join(raiz, '_memoria'), path.join(raiz, 'atalho'), 'junction');
  assert.equal(ehQuarentena(path.join(raiz, 'atalho', 'pendentes.md'), raiz), true, 'junção');
  assert.equal(ehQuarentena('atalho\\pendentes.md', raiz), true, 'junção relativa');
  assert.equal(ehQuarentena(path.join(raiz, 'atalho', 'outro.md'), raiz), false);
  // Nome curto 8.3 só existe para nome longo, e só se o volume gera 8.3 — sem isso, pula.
  const longo = path.join(raiz, 'Pasta Com Nome Bem Longo');
  fs.mkdirSync(path.join(longo, '_memoria'), { recursive: true });
  fs.writeFileSync(path.join(longo, '_memoria', 'pendentes.md'), '');
  const curto = spawnSync('cmd', ['/d', '/s', '/c', '"for %I in ("' + longo + '") do @echo %~sI"'],
    { encoding: 'utf8', windowsVerbatimArguments: true }).stdout.trim();
  if (curto && curto.toLowerCase() !== longo.toLowerCase()) {
    assert.equal(ehQuarentena(curto + '\\_memoria\\pendentes.md', longo), true, 'nome 8.3: ' + curto);
  }
});

test('mesclarHooks reconhece hook equivalente e recusa estrutura fora do padrão', () => {
  const { mesclarHooks } = require('./hooks');
  const template = { hooks: { PreToolUse: [{ matcher: 'Edit|Write|MultiEdit', hooks: [{ type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/scripts/hooks/proteger-quarentena.js"' }] }] } };
  const equivalente = { hooks: { PreToolUse: [{ matcher: 'Edit|Write|MultiEdit', hooks: [{ type: 'command', command: 'node scripts/hooks/proteger-quarentena.js' }] }] } };
  assert.deepEqual(mesclarHooks(template, equivalente).adicionados, []);
  for (const estranho of [{ hooks: { PreToolUse: { x: 1 } } }, { hooks: 'texto' }]) {
    const r = mesclarHooks(template, estranho);
    assert.equal(r.conflito, true, JSON.stringify(estranho));
    assert.deepEqual(r.adicionados, []);
  }
});

test('mesclarHooks leva também o Stop do produto, sem mexer no Stop do cliente', () => {
  const { mesclarHooks } = require('./hooks');
  const stopDoProduto = { hooks: [{ type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/scripts/hooks/portao-frente.js"', timeout: 900 }] };
  const template = {
    hooks: {
      PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/scripts/hooks/checkpoint-publicacao.js"' }] }],
      Stop: [stopDoProduto],
    },
  };
  const semNada = mesclarHooks(template, {});
  assert.equal(semNada.conflito, undefined);
  assert.equal(semNada.adicionados.length, 2);
  assert.deepEqual(semNada.settings.hooks.Stop, [stopDoProduto]);
  assert.deepEqual(mesclarHooks(template, semNada.settings).adicionados, [], 'segunda passada não muda nada');

  const cliente = { hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo meu-stop' }] }] } };
  const r = mesclarHooks(template, cliente);
  assert.equal(r.settings.hooks.Stop.length, 2);
  assert.equal(r.settings.hooks.Stop[0].hooks[0].command, 'echo meu-stop', 'hook do cliente fica onde está');
  assert.equal(cliente.hooks.Stop.length, 1, 'entrada do cliente não é mutada');

  const equivalente = { hooks: { Stop: [{ hooks: [{ type: 'command', command: 'node scripts/hooks/portao-frente.js' }] }] } };
  assert.deepEqual(mesclarHooks({ hooks: { Stop: [stopDoProduto] } }, equivalente).adicionados, []);
  assert.equal(mesclarHooks(template, { hooks: { Stop: { x: 1 } } }).conflito, true);
});
