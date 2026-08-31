#!/usr/bin/env node
'use strict';

/**
 * BaseOS — gera e autocertifica o ZIP de distribuição.
 *
 * Usa `git archive` para levar apenas arquivos versionados e respeitar as regras
 * `export-ignore` de `.gitattributes`. Depois extrai o ZIP em uma pasta temporária
 * e executa as verificações na cópia que o comprador realmente receberá.
 *
 * Uso: npm run empacotar
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { lerConfig, papel, hasRealContent } = require('./lib/baseos');
const { contarPendentes } = require('./lib/governance');
const {
  extrairZip,
  executarSmokeDistribuicao,
  executarJornadaComprador,
  listarArquivos,
} = require('./lib/distribution');

const rootDir = path.resolve(__dirname, '..');
const problemas = [];

function executar(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: rootDir,
    encoding: 'utf8',
    shell: false,
    windowsHide: true,
    ...options,
  });
}

function git(args) {
  const result = executar('git', args);
  if (result.status !== 0) throw new Error(result.stderr || result.error && result.error.message || 'git falhou');
  return result.stdout || '';
}

function passou(command, args) {
  return executar(command, args, { stdio: 'ignore' }).status === 0;
}

function falharPacote(message, destination) {
  if (fs.existsSync(destination)) fs.rmSync(destination, { force: true });
  console.log('\nZIP rejeitado e removido. Motivo:');
  console.log(message);
  process.exitCode = 1;
}

console.log('\n======================================================');
console.log('BaseOS — empacotar para distribuição');
console.log('======================================================\n');

const config = lerConfig(rootDir);
const versao = config.versaoBaseOS;

if (papel(config) !== 'template') {
  problemas.push(`esta pasta está marcada como "${papel(config)}", não como template.\n` +
    '     Empacotar um workspace de cliente distribuiria os dados dele.');
}
if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(versao || '')) {
  problemas.push('baseos.config.json sem uma versaoBaseOS semântica válida.');
}

const memoria = [
  '_memoria/empresa.md', '_memoria/mercado.md', '_memoria/preferencias.md',
  '_memoria/estrategia.md', '_memoria/decisoes.md', '_memoria/stack.md',
  'identidade/design-guide.md',
];
const preenchidos = memoria.filter(rel => {
  const full = path.join(rootDir, rel);
  return fs.existsSync(full) && hasRealContent(fs.readFileSync(full, 'utf8'));
});
if (preenchidos.length) {
  problemas.push('há dados de cliente na memória deste template:\n       ' +
    preenchidos.join('\n       ') +
    '\n     Esvazie antes de empacotar — isso iria para todos os compradores.');
}

const filaPath = path.join(rootDir, '_memoria', 'pendentes.md');
if (!fs.existsSync(filaPath)) {
  problemas.push('_memoria/pendentes.md não existe — o pacote sairia sem quarentena de memória.');
} else {
  try {
    const count = contarPendentes(fs.readFileSync(filaPath, 'utf8'));
    if (count > 0) {
      problemas.push(`há ${count} aprendizado(s) pendente(s) na memória do template. ` +
        'Aprove, rejeite ou remova antes de distribuir para compradores.');
    }
  } catch (error) {
    problemas.push(`_memoria/pendentes.md está corrompido: ${error.message}`);
  }
}

let sujo = '';
try {
  sujo = git(['status', '--porcelain']).trim();
} catch (err) {
  problemas.push('esta pasta não é um repositório Git utilizável — o empacotador depende dele.');
}
if (sujo) {
  problemas.push('há alterações não commitadas. O ZIP sai do último commit, então elas\n' +
    '     ficariam de fora:\n       ' + sujo.split('\n').join('\n       '));
}

if (!passou(process.execPath, ['--test'])) problemas.push('os testes não estão passando (npm test).');
if (!passou(process.execPath, ['scripts/seguranca.js'])) {
  problemas.push('o scanner de segurança encontrou alerta. Rode npm run seguranca.');
}
if (!passou(process.execPath, ['scripts/contexto.js'])) {
  problemas.push('o contexto base excede o limite de alerta. Rode npm run contexto.');
}
if (!passou(process.execPath, ['scripts/verificar.js'])) {
  problemas.push('o verificar acusa alerta de integridade. Rode npm run verificar.');
}

if (problemas.length) {
  console.log('Não empacotei. Resolva antes:\n');
  problemas.forEach((problema, index) => console.log(`  ${index + 1}. ${problema}\n`));
  process.exitCode = 1;
} else {
  const dist = path.join(rootDir, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  const destino = path.join(dist, `BaseOS-v${versao}.zip`);
  if (fs.existsSync(destino)) fs.rmSync(destino, { force: true });

  const archive = executar('git', [
    'archive', '--format=zip', '--prefix=BaseOS/', '-o', destino, 'HEAD',
  ]);
  if (archive.status !== 0) {
    falharPacote(`git archive falhou: ${archive.stderr || archive.error && archive.error.message}`, destino);
  } else {
    const tempBase = path.join(rootDir, 'tmp');
    fs.mkdirSync(tempBase, { recursive: true });
    const temp = fs.mkdtempSync(path.join(tempBase, 'baseos-package-'));
    try {
      const extracted = extrairZip(destino, temp);
      if (extracted.status !== 0) {
        falharPacote(`não foi possível extrair o ZIP: ${extracted.stderr || extracted.error && extracted.error.message}`, destino);
      } else {
        const packageRoot = path.join(temp, 'BaseOS');
        const smoke = executarSmokeDistribuicao(packageRoot);
        if (!smoke.ok) {
          const details = [
            ...smoke.structureErrors,
            ...smoke.steps.filter(step => step.exitCode !== 0).map(step =>
              `${step.name} saiu com código ${step.exitCode}: ${step.stderr || step.stdout}`),
          ];
          falharPacote(details.map(detail => `  - ${detail}`).join('\n'), destino);
        } else {
          const journey = executarJornadaComprador(packageRoot);
          if (!journey.ok) {
            const details = [
              ...journey.errors,
              ...journey.steps.filter(step => step.exitCode !== 0).map(step =>
                `${step.name} saiu com código ${step.exitCode}: ${step.stderr || step.stdout}`),
            ];
            falharPacote(details.map(detail => `  - ${detail}`).join('\n'), destino);
          } else {
          const conteudo = listarArquivos(packageRoot);
          console.log(`ZIP gerado: dist/BaseOS-v${versao}.zip`);
          console.log(`Tamanho:    ${(fs.statSync(destino).size / 1024).toFixed(0)} KB`);
          console.log(`Arquivos:   ${conteudo.length}`);
          console.log('Abre como:  BaseOS/  (o comprador renomeia para o nome do cliente)');
          console.log('\nSmoke test da cópia extraída:');
          smoke.steps.forEach(step => console.log(`  OK ${step.name}`));
          journey.steps.forEach(step => console.log(`  OK ${step.name}`));
          console.log('\nSem .git, permissões locais, backups, dados de cliente ou documentação interna.');
          }
        }
      }
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  }
}
