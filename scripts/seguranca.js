#!/usr/bin/env node
'use strict';

const path = require('node:path');
const { analisarSeguranca } = require('./lib/governance');

function valueAfter(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function main(args = process.argv.slice(2)) {
  const root = path.resolve(valueAfter(args, '--root') || process.cwd());
  const result = analisarSeguranca(root, { history: args.includes('--history') });

  if (args.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('\n🔒 Segurança do harness\n');
    console.log(`Arquivos auditados: ${result.scannedFiles}`);
    console.log(`Alertas: ${result.alertas} · Avisos: ${result.avisos}\n`);
    if (result.findings.length === 0) {
      console.log('✓ Nenhum achado nas superfícies auditadas.');
    }
    for (const item of result.findings) {
      const symbol = item.severity === 'ALERTA' ? '✗' : '!';
      console.log(`${symbol} [${item.severity}] ${item.id} — ${item.file}:${item.line}`);
      console.log(`  ${item.message}`);
      console.log(`  Ação: ${item.remediation}`);
    }
    console.log('\nO scanner é somente leitura; nenhum arquivo foi alterado.\n');
  }

  return result.alertas > 0 ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { main };
