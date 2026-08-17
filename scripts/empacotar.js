#!/usr/bin/env node

/**
 * BaseOS — gera o ZIP de distribuição.
 *
 * Zipar a pasta pelo Explorer leva junto o que não pode sair daqui: a pasta
 * .git com todo o histórico de desenvolvimento, o settings.local.json com as
 * permissões desta máquina, backups e dados de cliente. Pior que o vazamento é
 * o efeito no comprador: com uma pasta .git dentro, o `npm run init:cliente`
 * entende que já existe histórico e não cria o do cliente — o caminho normal de
 * instalação nunca roda.
 *
 * Usa `git archive`, que leva exatamente os arquivos versionados: sem .git, sem
 * nada que o .gitignore cobre, sem arquivo solto esquecido na pasta.
 *
 * Uso:  npm run empacotar
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { lerConfig, papel, hasRealContent } = require('./lib/baseos');

const rootDir = path.resolve(__dirname, '..');
const problemas = [];

function git(comando) {
  return execSync(`git ${comando}`, { cwd: rootDir, stdio: ['pipe', 'pipe', 'pipe'] }).toString();
}

function passou(comando) {
  try {
    execSync(comando, { cwd: rootDir, stdio: 'ignore' });
    return true;
  } catch (err) {
    return false;
  }
}

console.log('\n======================================================');
console.log('BaseOS — empacotar para distribuição');
console.log('======================================================\n');

const config = lerConfig(rootDir);
const versao = config.versaoBaseOS;

// 1. É o template mesmo?
if (papel(config) !== 'template') {
  problemas.push(`esta pasta está marcada como "${papel(config)}", não como template.\n` +
    '     Empacotar um workspace de cliente distribuiria os dados dele.');
}
if (!versao) problemas.push('baseos.config.json sem versaoBaseOS.');

// 2. Nenhum dado de cliente na memória. O template sai em branco; se alguém
//    rodou /instalar aqui por engano, os dados desse cliente iriam para todos
//    os compradores. É a checagem mais importante do script.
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

// 3. Árvore limpa. O git archive empacota o último commit, então trabalho não
//    commitado ficaria de fora sem aviso.
let sujo = '';
try {
  sujo = git('status --porcelain').trim();
} catch (err) {
  problemas.push('esta pasta não é um repositório git — o empacotador depende dele.');
}
if (sujo) {
  problemas.push('há alterações não commitadas. O ZIP sai do último commit, então elas\n' +
    '     ficariam de fora:\n       ' + sujo.split('\n').join('\n       '));
}

// 4. O que vai ser vendido tem que passar nas próprias checagens
if (!passou('node --test')) problemas.push('os testes não estão passando (npm test).');
if (!passou('node scripts/verificar.js')) {
  problemas.push('o verificar acusa alerta de integridade. Rode npm run verificar.');
}

if (problemas.length) {
  console.log('Não empacotei. Resolva antes:\n');
  problemas.forEach((p, i) => console.log(`  ${i + 1}. ${p}\n`));
  process.exitCode = 1;
  return;
}

// ---------- empacotar ----------

const dist = path.join(rootDir, 'dist');
fs.mkdirSync(dist, { recursive: true });
const destino = path.join(dist, `BaseOS-v${versao}.zip`);

// --prefix faz o ZIP abrir numa pasta só, em vez de despejar 100 arquivos onde
// o comprador clicou. Ele renomeia essa pasta para o nome do cliente.
git(`archive --format=zip --prefix=BaseOS/ -o "${destino}" HEAD`);

const conteudo = execSync(`git archive --format=tar HEAD | tar -t`, { cwd: rootDir, shell: 'bash' })
  .toString().trim().split('\n');
const vazou = conteudo.filter(f => /^\.git\/|settings\.local\.json|\.baseos-backup|\.baseos-novo/.test(f));

console.log(`ZIP gerado: dist/BaseOS-v${versao}.zip`);
console.log(`Tamanho:    ${(fs.statSync(destino).size / 1024).toFixed(0)} KB`);
console.log(`Arquivos:   ${conteudo.length}`);
console.log(`Abre como:  BaseOS/  (o comprador renomeia para o nome do cliente)`);

if (vazou.length) {
  console.log('\nATENÇÃO — entrou coisa que não devia:');
  vazou.forEach(f => console.log('  ' + f));
  process.exitCode = 1;
} else {
  console.log('\nSem .git, sem permissões locais, sem backup, sem dados de cliente.');
}
console.log('');
