#!/usr/bin/env node
'use strict';

const path = require('node:path');
const { analisarContexto } = require('./lib/governance');

function valueAfter(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function main(args = process.argv.slice(2)) {
  const root = path.resolve(valueAfter(args, '--root') || process.cwd());
  const result = analisarContexto(root);

  if (args.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }

  console.log('\n🧠 Orçamento estimado de contexto\n');
  console.log(`Fórmula: ${result.formula} (estimativa, não medição do provedor)`);
  console.log(`Limites: aviso acima de ${result.thresholds.aviso} · alerta acima de ${result.thresholds.alerta} tokens\n`);
  for (const [name, budget] of Object.entries(result.harnesses)) {
    const symbol = budget.status === 'OK' ? '✓' : budget.status === 'AVISO' ? '!' : '✗';
    console.log(`${symbol} ${name}: ${budget.estimatedTokens} tokens estimados · ${budget.characters} caracteres · ${budget.status}`);
    for (const file of budget.files) {
      const origem = file.importedFrom ? ` (importado por ${file.importedFrom})` : '';
      console.log(`  - ${file.file}: ~${file.estimatedTokens}${origem}`);
    }
  }
  console.log('\nRecursos sob demanda — não somados ao contexto base:');
  console.log(`  Skills: ${result.onDemand.skills} · Agentes: ${result.onDemand.agents} · MCPs: ${result.onDemand.mcpServers}`);
  console.log('');
  return Object.values(result.harnesses).some(item => item.status === 'ALERTA') ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { main };
