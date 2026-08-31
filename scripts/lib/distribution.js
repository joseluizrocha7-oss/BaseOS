'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REQUIRED_FILES = [
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
  'LICENCA.md',
  'SUPORTE-E-ATUALIZACOES.md',
  'manual.html',
  'package.json',
  'baseos.config.json',
  'baseos.schema.json',
  'baseos.registry.json',
  'INICIAR-BASEOS.cmd',
  'INICIAR-BASEOS.sh',
  'scripts/bootstrap-windows.ps1',
  'scripts/init-cliente.js',
  'scripts/verificar.js',
  'scripts/seguranca.js',
  'scripts/contexto.js',
  'scripts/memoria.js',
  'scripts/projeto.js',
  'scripts/lib/governance.js',
  'scripts/lib/blueprints.js',
  'templates/project-blueprints/registry.json',
  'templates/project-blueprints/base.md',
  'templates/project-blueprints/site.md',
  'templates/project-blueprints/landing-page.md',
  'templates/project-blueprints/saas.md',
  'templates/project-blueprints/erp.md',
  'templates/project-blueprints/automation.md',
  '_memoria/pendentes.md',
  '.claude/skills/instalar/SKILL.md',
];

const FORBIDDEN_PATTERNS = [
  /^\.git(?:\/|$)/,
  /(?:^|\/)settings\.local\.json$/,
  /(?:^|\/)\.baseos-(?:backup|novo)(?:\/|$)/,
  /^graphify-out(?:\/|$)/,
  /^dist(?:\/|$)/,
  /^ROADMAP\.md$/,
  /^(?:specs|adrs)\/.*\.md$/,
  /^saidas\/diagnostico-.*\.md$/,
  /^saidas\/evidencias(?:\/|$)/,
];

function listarArquivos(root, current = root) {
  if (!fs.existsSync(current)) return [];
  const files = [];
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    const full = path.join(current, entry.name);
    if (entry.isDirectory()) files.push(...listarArquivos(root, full));
    else files.push(path.relative(root, full).split(path.sep).join('/'));
  }
  return files.sort();
}

function validarConteudoDistribuicao(root) {
  const files = listarArquivos(root);
  const presentes = new Set(files);
  const erros = REQUIRED_FILES
    .filter(file => !presentes.has(file))
    .map(file => `arquivo obrigatório ausente: ${file}`);

  for (const file of files) {
    if (FORBIDDEN_PATTERNS.some(pattern => pattern.test(file))) {
      erros.push(`arquivo interno ou sensível entrou no pacote: ${file}`);
    }
  }
  return erros;
}

function executar(runner, command, args, root, name) {
  const result = runner(command, args, {
    cwd: root,
    encoding: 'utf8',
    shell: false,
    windowsHide: true,
  });
  return {
    name,
    command: [command, ...args],
    exitCode: Number.isInteger(result.status) ? result.status : 1,
    stdout: (result.stdout || '').slice(-4000),
    stderr: (result.stderr || result.error && result.error.message || '').slice(-4000),
  };
}

function executarSmokeDistribuicao(root, runner = spawnSync, platform = process.platform) {
  const structureErrors = validarConteudoDistribuicao(root);
  if (structureErrors.length) return { ok: false, structureErrors, steps: [] };

  const steps = [
    executar(runner, process.execPath, ['--test'], root, 'testes'),
    executar(runner, process.execPath, ['scripts/seguranca.js'], root, 'seguranca'),
    executar(runner, process.execPath, ['scripts/contexto.js'], root, 'contexto'),
    executar(runner, process.execPath, ['scripts/verificar.js'], root, 'verificador'),
  ];

  if (platform === 'win32') {
    steps.push(executar(runner, 'powershell.exe', [
      '-NoLogo', '-NoProfile', '-ExecutionPolicy', 'Bypass',
      '-File', path.join(root, 'scripts', 'bootstrap-windows.ps1'),
      '-CheckOnly', '-Json',
    ], root, 'bootstrap'));
  } else {
    steps.push(executar(runner, 'sh', ['INICIAR-BASEOS.sh', '--check-only'], root, 'bootstrap'));
  }

  return {
    ok: steps.every(step => step.exitCode === 0),
    structureErrors,
    steps,
  };
}

function executarJornadaComprador(root, runner = spawnSync) {
  const journeyRoot = `${root}-buyer-${process.pid}-${Date.now()}`;
  const steps = [];
  const errors = [];

  try {
    fs.cpSync(root, journeyRoot, { recursive: true });
    const init = runner(process.execPath, ['scripts/init-cliente.js', '--sem-plugin'], {
      cwd: journeyRoot,
      encoding: 'utf8',
      shell: false,
      windowsHide: true,
      input: 'Cliente Smoke\nServiços\n',
      env: { ...process.env, BASEOS_SKIP_OPTIONAL_SETUP: '1' },
    });
    steps.push({
      name: 'init-cliente',
      exitCode: Number.isInteger(init.status) ? init.status : 1,
      stdout: (init.stdout || '').slice(-4000),
      stderr: (init.stderr || init.error && init.error.message || '').slice(-4000),
    });

    if (steps[0].exitCode === 0) {
      try {
        const config = JSON.parse(fs.readFileSync(path.join(journeyRoot, 'baseos.config.json'), 'utf8'));
        const empresa = fs.readFileSync(path.join(journeyRoot, '_memoria', 'empresa.md'), 'utf8');
        const pendentes = path.join(journeyRoot, '_memoria', 'pendentes.md');
        if (config.role !== 'client') errors.push('init-cliente não mudou role para client.');
        if (!/Nome:\*{0,2}\s*Cliente Smoke/.test(empresa)) errors.push('init-cliente não registrou o nome de teste.');
        if (!fs.existsSync(pendentes)) errors.push('init-cliente não preservou a fila de memória pendente.');
      } catch (err) {
        errors.push(`não foi possível validar a inicialização: ${err.message}`);
      }

      const verify = executar(runner, process.execPath, ['scripts/verificar.js'], journeyRoot, 'verificador-cliente');
      steps.push(verify);
    }

    return {
      ok: errors.length === 0 && steps.length === 2 && steps.every(step => step.exitCode === 0),
      errors,
      steps,
    };
  } finally {
    fs.rmSync(journeyRoot, { recursive: true, force: true });
  }
}

function extrairZip(zipPath, destination, runner = spawnSync, platform = process.platform) {
  fs.mkdirSync(destination, { recursive: true });
  if (platform === 'win32') {
    const command = [
      "$ErrorActionPreference='Stop'",
      'Expand-Archive -LiteralPath $env:BASEOS_ZIP -DestinationPath $env:BASEOS_DESTINATION -Force',
    ].join('; ');
    return runner('powershell.exe', [
      '-NoLogo', '-NoProfile', '-ExecutionPolicy', 'Bypass',
      '-Command', command,
    ], {
      encoding: 'utf8',
      shell: false,
      windowsHide: true,
      env: {
        ...process.env,
        BASEOS_ZIP: zipPath,
        BASEOS_DESTINATION: destination,
      },
    });
  }
  return runner('unzip', ['-q', zipPath, '-d', destination], {
    encoding: 'utf8', shell: false,
  });
}

module.exports = {
  REQUIRED_FILES,
  FORBIDDEN_PATTERNS,
  listarArquivos,
  validarConteudoDistribuicao,
  executarSmokeDistribuicao,
  executarJornadaComprador,
  extrairZip,
};
