'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { decidirApagarRecursivo } = require('./apagar');
const { mesclarHooks } = require('./hooks');

const ROOT = path.resolve(__dirname, '..', '..');
const CASA = os.homedir().replace(/\\/g, '/');
const NOME_CASA = CASA.split('/').pop();
const WINDOWS = process.platform === 'win32';

// Área de teste: repo com .git, subpasta, node_modules, worktree descartável e pasta livre.
const AREA = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-apagar-')).replace(/\\/g, '/');
const REPO = `${AREA}/repo`;
const WT = `${REPO}/.claude/worktrees/agent-x`;
for (const pasta of [
  'repo/.git', 'repo/sub', 'repo/node_modules', 'repo/dist', 'repo/test-results-1', 'repo/playwright-report',
  'repo/.claude/worktrees/agent-x/src', 'livre/dados', 'repos/a/.git', 'repos/a/node_modules', 'repos/b/.git',
]) {
  fs.mkdirSync(`${AREA}/${pasta}`, { recursive: true });
}
for (const arquivo of ['repo/a.log', 'repo/b.tmp', 'repo/tsconfig.tsbuildinfo', 'repo/dist/app.js.map']) {
  fs.writeFileSync(`${AREA}/${arquivo}`, '');
}
fs.writeFileSync(`${WT}/.git`, 'gitdir: ../../../.git/worktrees/agent-x');
test.after(() => fs.rmSync(AREA, { recursive: true, force: true }));

function decidir(command, { cwd = REPO, tool = 'Bash' } = {}) {
  return decidirApagarRecursivo({ hook_event_name: 'PreToolUse', cwd, tool_name: tool, tool_input: { command } });
}
const nega = (command, opcoes) => assert.equal(decidir(command, opcoes)?.permissionDecision, 'deny', command);
const passa = (command, opcoes) => assert.equal(decidir(command, opcoes), null, command);

test('nega apagar recursivo da pasta pessoal e de quem a contém, em toda grafia', () => {
  for (const comando of [
    'rm -rf ~', 'rm -rf ~/', 'rm -rf ~/*', 'rm -R ~', 'rm -fr ~', 'rm -r -f ~', 'rm -rf -- ~', 'rm --recursive --force ~',
    'rm -rf $HOME', 'rm -rf "$HOME"', 'rm -rf "${HOME}/"', 'rm -rf $USERPROFILE', `rm -rf "${CASA}"`, `rm -rf ${CASA}/*`,
    `rm -rf ${path.posix.dirname(CASA)}`,
  ]) nega(comando);
});

test('nega a raiz do disco', () => {
  for (const comando of ['rm -rf /', 'rm -rf /*', 'rm -rf C:/', 'rm -rf C:/*', "rm -rf 'C:\\'", 'rm -rf C:', 'sudo rm -rf /', 'rm -r /']) nega(comando);
  for (const comando of ['rm -rf /c', 'rm -rf /c/', 'rm -rf /c/*']) {
    if (WINDOWS) nega(comando);
  }
});

test('nega pasta de 1º nível da pasta pessoal', () => {
  for (const comando of [
    'rm -rf ~/Documents', 'rm -rf ~/Documents/*', 'rm -rf ~/Desktop ~/x', 'rm -rf ~/Downloads/', 'rm -rf ~/AppData',
    'rm -rf ~/.ssh', 'rm -rf ~/.config', 'rm -rf ~/.claude', 'rm -rf ~/OneDrive', 'rm -rf "~/OneDrive - Empresa"',
    'rm -rf ~/{Documents,x}', 'rm -rf $HOME/Pictures', 'rm -rf $HOME/Music',
  ]) nega(comando);
});

test('nega .git e raiz de repositório', () => {
  nega('rm -rf .git');
  nega('rm -rf .git/');
  nega('rm -rf .');
  nega('rm -rf ./');
  nega('rm -rf *');
  nega('rm -rf ./*');
  nega('rm -rf ..', { cwd: `${REPO}/sub` });
  nega('rm -rf ../*', { cwd: `${REPO}/sub` });
  nega(`rm -rf "${REPO}"`, { cwd: AREA });
  nega(`rm -rf ${REPO}/`, { cwd: AREA });
  nega(`rm -rf ${REPO}/.git`, { cwd: AREA });
  nega(`rm -rf ${REPO}/sub/../.git`, { cwd: AREA });
  // Pasta que contém a pasta atual, quando a atual é um repositório.
  nega(`rm -rf ${AREA}`);
  nega('rm -rf .', { cwd: CASA });
  nega('rm -rf *', { cwd: `${CASA}/Documents` });
});

test('acompanha cd e comando composto', () => {
  nega(`cd .. && rm -rf ${REPO}`, { cwd: `${REPO}/sub` });
  nega('cd .. && rm -rf .', { cwd: `${REPO}/sub` });
  nega('cd .. && rm -rf sub/../.git', { cwd: `${REPO}/sub` });
  nega(`cd ${REPO}; rm -rf *`, { cwd: AREA });
  nega(`cd "${REPO}" && rm -rf .`, { cwd: AREA });
  nega('cd ~ && rm -rf .', { cwd: AREA });
  nega(`(cd ${REPO} && rm -rf ./*)`, { cwd: AREA });
  nega(`ls || cd ${REPO} || rm -rf .`, { cwd: AREA });
  nega('echo ok && rm -rf ~');
  nega('(rm -rf ~)');
  nega('{ rm -rf ~; }');
  nega('echo $(rm -rf ~)');
  nega('FOO=1 rm -rf ~');
  nega('env rm -rf ~');
  nega('command rm -rf ~');
  nega('rm -rf node_modules; rm -rf ~');
  passa(`cd ${REPO}/sub && rm -rf ./*`, { cwd: AREA });
  passa(`cd ${AREA}/livre && rm -rf *`, { cwd: AREA });
  passa(`cd ${REPO} && rm -rf node_modules`, { cwd: AREA });
});

test('nega por dentro de outro shell', () => {
  nega("bash -c 'rm -rf ~'");
  nega('sh -c "cd /tmp && rm -rf ~"');
  nega('eval "rm -rf ~"');
  nega('powershell -NoProfile -Command "Remove-Item -Recurse -Force $env:USERPROFILE"');
  nega('pwsh -c Remove-Item ~\\Documents -Recurse');
  nega('cmd /c rmdir /s /q C:\\');
});

test('variável desconhecida vira vazio e deixa a raiz', () => {
  for (const comando of ['rm -rf "$ALVO_INDEFINIDO_X/"', 'rm -rf $ALVO_INDEFINIDO_X/*', 'rm -rf "${ALVO_INDEFINIDO_X}/"']) nega(comando);
  passa('rm -rf "$ALVO_INDEFINIDO_X"');
  passa('rm -rf "$ALVO_INDEFINIDO_X/build"');
});

test('PowerShell: Remove-Item e apelidos recursivos', () => {
  const ps = { tool: 'PowerShell' };
  for (const comando of [
    'Remove-Item -Recurse -Force $env:USERPROFILE',
    'Remove-Item -Recurse -Force "$env:USERPROFILE"',
    'Remove-Item -Recurse -Force $env:USERPROFILE\\*',
    'Remove-Item -Path ~\\Documents -Recurse',
    `Remove-Item -LiteralPath '${REPO}' -Recurse`,
    'ri -Recurse -Force $HOME',
    'rm -Recurse -Force ~/Desktop',
    'rm -r -fo ~',
    'Remove-Item -Rec -Force ~',
    'Remove-Item -Recurse -Force -ErrorAction SilentlyContinue ~\\Downloads',
    'Remove-Item a,~\\Documents -Recurse',
    'Remove-Item -Recurse:$true C:\\',
    'Remove-Item -Recurse -Force C:\\',
    'del -Recurse -Force C:\\Users\\*',
    `Remove-Item -Recurse -Force ${REPO.replace(/\//g, '\\')}\\.git`,
  ]) nega(comando, ps);
  for (const comando of [
    'Remove-Item -Recurse -Force .\\node_modules',
    'Remove-Item -Recurse -Force "$env:TEMP\\x"',
    'ri -Recurse -Force .\\dist',
    'rm -Recurse -Force dist',
    'Remove-Item node_modules,dist -Recurse',
    'Remove-Item -Path .\\dist -Recurse -ErrorAction SilentlyContinue',
    'Remove-Item -Recurse -Force -Include *.log .\\logs',
    'Remove-Item -Force C:\\',
    'Remove-Item -Force ~\\Documents',
    'rm -Force ~\\Documents',
    'Get-ChildItem -Recurse C:\\',
  ]) passa(comando, { ...ps });
});

test('cmd: rmdir /s e rd /s', () => {
  for (const comando of ['rmdir /s /q C:\\', 'rd /s /q C:\\', 'rmdir /S C:\\', `rmdir /s /q C:\\Users\\${NOME_CASA}`, 'del /s /q C:\\*', 'cmd /c rmdir /s /q C:\\']) {
    nega(comando);
    nega(comando, { tool: 'PowerShell' });
  }
  for (const comando of ['rd /s /q dist', 'rmdir /s /q build\\out', 'del /s /q dist\\*', 'rmdir vazia', 'del C:\\x\\arquivo.txt']) {
    passa(comando);
    passa(comando, { tool: 'PowerShell' });
  }
});

test('deixa passar a limpeza de projeto e de pasta temporária', () => {
  for (const comando of [
    'rm -rf node_modules', 'rm -rf dist build', 'rm -rf dist .next test-results', 'rm -rf ./node_modules/', 'rm -rf node_modules/.cache',
    'rm -rf node_modules/*', 'rm -rf tmp/*', 'rm -rf sub/*', 'rm -rf sub', 'rm -rf "$TMPDIR/x"', 'rm -rf $PWD/dist', 'rm -rf $(pwd)/dist',
    'rm -rf', "rm -rf ''", 'rm -rf ~/*/node_modules', 'rm -rf ~/projetos/x', 'rm -rf "$HOME/Documents/x/node_modules"',
    'rm -rf ~/Documents/x/dist', `rm -rf ${AREA}/livre`, `rm -rf ${AREA}/livre/*`, `rm -rf ${AREA}/livre/dados/`, `rm -rf ${REPO}/sub`,
  ]) passa(comando);
  passa(`rm -rf ${os.tmpdir().replace(/\\/g, '/')}/baseos-alvo-que-nao-existe`);
});

test('deixa passar o que não é apagar recursivo nem comando', () => {
  for (const comando of [
    'rm file.txt', 'rm -f file.txt', 'rm .env.local', 'rm -f ~/x.txt', 'rm ~', 'rmdir ~/pasta-vazia',
    'echo "rm -rf ~"', "echo 'rm -rf ~'", 'echo rm -rf /', 'printf "%s" "a; rm -rf ~"', 'git rm -r --cached x', 'git rm -rf --cached ~/x',
    'grep -rn "rm -rf /" docs', 'ls -r /', 'git commit -m "limpa"', 'npm test', 'cat ~/.bashrc',
  ]) passa(comando);
});

test('worktree descartável dentro do projeto apaga a si mesmo e o conteúdo', () => {
  passa(`rm -rf "${WT}"`, { cwd: REPO });
  passa(`rm -rf ${WT}/src`, { cwd: REPO });
  passa('rm -rf .', { cwd: WT });
  passa('rm -rf *', { cwd: WT });
  passa(`cd "${WT}" && rm -rf .`, { cwd: REPO });
  passa(`Remove-Item -Recurse -Force "${WT.replace(/\//g, '\\')}"`, { cwd: REPO, tool: 'PowerShell' });
});

test('a mensagem diz o alvo resolvido, o motivo e manda pedir ao operador, sem nome de pessoa', () => {
  const { permissionDecisionReason: razao } = decidir('rm -rf ~');
  assert.match(razao, /"~"/);
  assert.match(razao, /pasta pessoal/);
  assert.match(razao, /Não tem volta/);
  assert.match(razao, /operador/);
  assert.ok(razao.includes(CASA), 'cita o caminho resolvido');
  assert.match(decidir('rm -rf /').permissionDecisionReason, /raiz do disco/);
  assert.match(decidir('rm -rf .git').permissionDecisionReason, /\.git/);
  assert.match(decidir('rm -rf .').permissionDecisionReason, /repositório/);
});

test('falha aberta: evento ilegível ou ferramenta de outro tipo não decide', () => {
  for (const evento of [
    null, undefined, {}, 'texto', 42, [],
    { tool_name: 'Bash' },
    { tool_name: 'Bash', tool_input: {} },
    { tool_name: 'Bash', tool_input: { command: 42 } },
    { tool_name: 'Bash', tool_input: { command: '' } },
    { tool_name: 'Write', tool_input: { command: 'rm -rf ~' } },
    { tool_name: 'Bash', cwd: 42, tool_input: { command: 'rm -rf node_modules' } },
  ]) assert.equal(decidirApagarRecursivo(evento), null, JSON.stringify(evento));
  // Sem cwd no evento, usa a pasta do processo e ainda nega o que é perigoso.
  assert.equal(decidirApagarRecursivo({ tool_name: 'Bash', tool_input: { command: 'rm -rf ~' } })?.permissionDecision, 'deny');
});

test('CLI: deny em stdout para o perigoso; stdout vazio para o resto e para entrada ilegível', () => {
  const rodar = entrada => spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'hooks', 'proteger-apagar.js')],
    { input: entrada, encoding: 'utf8', timeout: 5000 });
  const evento = command => JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd: REPO });

  const negado = rodar(evento('rm -rf ~'));
  assert.equal(negado.status, 0);
  const saida = JSON.parse(negado.stdout).hookSpecificOutput;
  assert.equal(saida.hookEventName, 'PreToolUse');
  assert.equal(saida.permissionDecision, 'deny');

  assert.equal(rodar(evento('rm -rf node_modules')).stdout, '');
  for (const entrada of ['', 'null', '{quebrado', '42']) {
    const r = rodar(entrada);
    assert.equal(r.status, 0, JSON.stringify(entrada));
    assert.equal(r.stdout, '', JSON.stringify(entrada));
  }
});

// ---------- revisão independente: achados reproduzidos que viraram regra ----------

test('glob com parte literal confere os itens do disco, não a pasta-base inteira', () => {
  for (const comando of [
    'rm -rf *.log', 'rm -rf ./*.log', 'rm -rf *.tsbuildinfo', 'rm -rf *.egg-info', 'rm -rf test-results* playwright-report*',
    'rm -rf dist/*.map', 'rm -rf node_modules/.cache/*', 'rm -rf sub/*', 'rm -rf *.nao-existe',
  ]) passa(comando);
  passa('Remove-Item -Recurse -Force *.tmp', { tool: 'PowerShell' });
  passa('Remove-Item -Recurse -Force .\\*.log', { tool: 'PowerShell' });
});

test('glob puro vale pela pasta-base; glob que casa o .git nega', () => {
  for (const comando of ['rm -rf *', 'rm -rf .*', 'rm -rf *.*', 'rm -rf **', 'rm -rf ?*', 'rm -rf ./.*', 'rm -rf .g*', 'rm -rf .gi?', 'rm -rf .[g]it']) nega(comando);
  nega('Remove-Item -Recurse -Force .g*', { tool: 'PowerShell' });
  nega('Remove-Item -Recurse -Force *', { tool: 'PowerShell' });
});

test('glob no meio do caminho é resolvido contra o disco', () => {
  nega('rm -rf repos/*/.git', { cwd: AREA });
  nega(`rm -rf ${AREA}/repos/*/.git`);
  nega('rm -rf repos/?/.git', { cwd: AREA });
  nega(`rm -rf ${path.posix.dirname(CASA)}/*/Documents`);
  passa('rm -rf repos/*/node_modules', { cwd: AREA });
  passa(`rm -rf ${AREA}/repos/*/dist`);
  passa('rm -rf ~/*/node_modules');
});

test('glob que passa do limite de entradas nega por precaução só em .git e pasta sensível', () => {
  const grande = `${AREA}/grande`;
  fs.mkdirSync(grande);
  for (let i = 0; i < 5100; i++) fs.writeFileSync(`${grande}/f${String(i).padStart(5, '0')}`, '');
  nega(`rm -rf ${grande}/?????x/.git`);
  nega(`rm -rf ${grande}/?????x/Documents`);
  passa(`rm -rf ${grande}/?????x/node_modules`);
  // Mais de 4 segmentos com glob também passa do limite.
  nega('rm -rf a*/b*/c*/d*/e*/.git');
  passa('rm -rf a*/b*/c*/d*/e*/dist');
});

test('PowerShell: o alvo que vem pelo pipeline é a pasta que o comando da esquerda lista', () => {
  const ps = { tool: 'PowerShell' };
  for (const comando of [
    'Get-ChildItem -Force . | Remove-Item -Recurse -Force',
    'Get-ChildItem $HOME | Remove-Item -Recurse -Force',
    'Get-ChildItem ~\\Documents | Remove-Item -Recurse -Force',
    'Get-ChildItem -Path $HOME -Directory | Remove-Item -Recurse -Force',
    'gci -LiteralPath $env:USERPROFILE | ri -Recurse -Force',
    'ls | rm -Recurse -Force',
    'dir | del -Recurse -Force',
    'Get-ChildItem -Filter .g* | Remove-Item -Recurse -Force',
    'Get-ChildItem -Include .git | Remove-Item -Recurse -Force',
    'Get-Item $HOME | Remove-Item -Recurse -Force',
    'Get-Item . | Remove-Item -Recurse -Force',
  ]) nega(comando, ps);
  for (const comando of [
    'Get-ChildItem dist | Remove-Item -Recurse -Force',
    'Get-ChildItem -Filter *.log | Remove-Item -Recurse -Force',
    'Get-ChildItem -Path . -Include *.tmp | Remove-Item -Recurse -Force',
    'Get-ChildItem -Force . | Remove-Item -Force',
    'Get-ChildItem . | Remove-Item -Recurse -Force -Path dist',
    'Get-ChildItem | Select-Object -First 1',
  ]) passa(comando, ps);
});

test('PowerShell: "$($env:X)" e "$($HOME)" dentro de string', () => {
  const ps = { tool: 'PowerShell' };
  nega('Remove-Item -Recurse -Force "$($env:USERPROFILE)\\Documents"', ps);
  nega('Remove-Item -Recurse -Force "$($HOME)"', ps);
  nega('Remove-Item -Recurse -Force "$(  $env:USERPROFILE  )"', ps);
  passa('Remove-Item -Recurse -Force "$($env:TEMP)\\x"', ps);
});

test('\\" dentro de aspas duplas não fecha a string', () => {
  nega('bash -c "echo \\"a b\\" && rm -rf ~/Documents"');
  nega('bash -c "echo \\"ok\\"; rm -rf ~"');
  passa('bash -c "echo \\"a b\\" && rm -rf node_modules"');
  // O texto entre aspas continua texto, mesmo com \\" e ; dentro.
  passa('echo "a \\" ; rm -rf ~"');
  passa('echo "x \\" && rm -rf /"');
  // PowerShell: o escape é a crase, e a barra do caminho é só barra.
  nega('Remove-Item -Recurse -Force "$env:USERPROFILE\\"', { tool: 'PowerShell' });
  passa('Write-Output "a `" ; Remove-Item -Recurse -Force ~"', { tool: 'PowerShell' });
});

test('cmd: opções coladas /s/q e /q/s contam como recursivo', () => {
  for (const comando of ['rd /s/q C:\\', 'rmdir /q/s C:\\', 'rmdir /S/Q C:\\', 'cmd /c "rd /s/q C:\\\\"', 'cmd /c rd /s/q C:\\']) {
    nega(comando);
    nega(comando, { tool: 'PowerShell' });
  }
  nega('cmd /c rd /s/q %USERPROFILE%', { tool: 'PowerShell' });
  for (const comando of ['rd /s/q dist', 'rmdir /q vazia', 'rd /q C:\\x\\vazia']) passa(comando);
});

test('variável definida no próprio comando vale o que foi definido', () => {
  for (const comando of [
    'for d in dist build; do rm -rf "$d"/*; done',
    'for d in dist build\ndo\n  rm -rf "$d"/*\ndone',
    'OUT=dist; rm -rf "$OUT/"',
    'OUT=dist && rm -rf $OUT/*',
    'export OUT=dist; rm -rf "${OUT}/"',
    'tmp=$(mktemp -d) && cp x "$tmp" && rm -rf "$tmp"/*',
    'tmp=$(realpath x); rm -rf "$tmp"/*',
    'rm -rf "$(mktemp -d)"/*',
    'A=dist; B=$A/cache; rm -rf "$B"/*',
  ]) passa(comando);
  // O valor definido manda: pasta perigosa continua negada, e vazio ainda vira raiz.
  for (const comando of [
    'for d in dist .; do rm -rf "$d"/*; done',
    'for d in dist ~/Documents; do rm -rf "$d"; done',
    'D=/; rm -rf "$D"',
    'OUT=; rm -rf "$OUT/"',
    'D=$HOME; rm -rf "$D"',
    'D=$(git rev-parse --show-toplevel); rm -rf "$D"',
    'cd "$(git rev-parse --show-toplevel)" && rm -rf ./*',
    'export D=~; rm -rf $D',
  ]) nega(comando);
  // Variável que ninguém definiu continua vazia.
  nega('rm -rf "$ALVO_NUNCA_DEFINIDO/"');
});

test('PowerShell: $x = ... e foreach acompanham o valor', () => {
  const ps = { tool: 'PowerShell' };
  for (const comando of [
    "$d = 'dist'; Remove-Item -Recurse -Force \"$d\\*\"",
    "foreach ($d in 'dist','build') { Remove-Item -Recurse -Force \"$d\\*\" }",
    "$env:OUT = 'dist'\nRemove-Item -Recurse -Force $env:OUT",
  ]) passa(comando, ps);
  for (const comando of [
    '$d = $HOME; Remove-Item -Recurse -Force $d',
    "$d = '~\\Documents'; Remove-Item -Recurse -Force $d",
    "foreach ($d in 'dist','.') { Remove-Item -Recurse -Force \"$d\\*\" }",
    "foreach ($d in 'dist',\"$HOME\") { Remove-Item -Recurse -Force $d }",
  ]) nega(comando, ps);
});

test('prefixos timeout, nice, xargs e sudo com opção', () => {
  for (const comando of [
    'timeout 60 rm -rf ~', 'timeout -k 5 60 rm -rf ~', 'timeout --signal=KILL 60 rm -rf ~', 'nice rm -rf ~', 'nice -n 10 rm -rf ~',
    'xargs rm -rf ~ < /dev/null', 'xargs -n 1 rm -rf ~', 'xargs -I {} rm -rf ~', 'sudo -u root rm -rf /', 'sudo -n rm -rf ~',
    'sudo -u root -g wheel rm -rf ~', 'nohup nice -n 5 timeout 9 rm -rf ~',
  ]) nega(comando);
  for (const comando of ['timeout 60 rm -rf node_modules', 'nice -n 10 rm -rf dist', 'xargs -n 1 rm -rf dist', 'sudo -u root rm -rf dist']) passa(comando);
});

test('iex e Invoke-Expression leem o texto como comando', () => {
  nega('iex "Remove-Item -Recurse -Force ~"', { tool: 'PowerShell' });
  nega('Invoke-Expression "rm -Recurse $HOME"', { tool: 'PowerShell' });
  passa('iex "Remove-Item -Recurse -Force dist"', { tool: 'PowerShell' });
});

test('o settings do template registra o hook em Bash e PowerShell e o sync leva o matcher ao cliente', () => {
  const template = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude', 'settings.json'), 'utf8'));
  const entrada = template.hooks.PreToolUse.find(e => e.hooks.some(h => h.command.includes('proteger-apagar.js')));
  assert.equal(entrada?.matcher, 'Bash|PowerShell');
  assert.equal(entrada.hooks[0].timeout, 10);
  assert.ok(!template.permissions.deny.includes('Bash(rm -rf:*)'), 'o deny por prefixo saiu: quem trava é o hook');

  const { settings, adicionados } = mesclarHooks(template, { permissions: { allow: ['Bash(npm test)'] } });
  const levada = settings.hooks.PreToolUse.find(e => e.hooks.some(h => h.command.includes('proteger-apagar.js')));
  assert.equal(levada.matcher, 'Bash|PowerShell');
  assert.ok(adicionados.some(c => c.includes('proteger-apagar.js')));

  // Cliente que já tem o hook (inclusive com outro matcher) não recebe duplicata.
  const jaTem = { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node scripts/hooks/proteger-apagar.js' }] }] } };
  assert.ok(!mesclarHooks(template, jaTem).adicionados.some(c => c.includes('proteger-apagar.js')));
});
