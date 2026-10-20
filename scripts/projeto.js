#!/usr/bin/env node
'use strict';

const path = require('node:path');
const { lerCatalogo, validarCatalogo, criarProjeto } = require('./lib/blueprints');

const root = path.resolve(process.cwd());

function valor(flag, args) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function uso() {
  console.log('Uso:');
  console.log('  npm run projeto -- listar');
  console.log('  npm run projeto -- criar --nome <slug> --natureza "<descrição>" --objetivo "<resultado>"');
  console.log('  npm run projeto -- criar --tipo <blueprint> --nome <slug> --objetivo "<resultado>"');
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const catalogo = lerCatalogo(root);
  const validation = validarCatalogo(catalogo, root);
  if (!validation.ok) throw new Error(validation.erros.join('\n'));

  if (command === 'listar') {
    console.log('Blueprints disponíveis:');
    for (const [id, item] of Object.entries(catalogo.blueprints)) {
      console.log(`- ${id} · ${item.label} — ${item.description}`);
    }
    return;
  }
  if (command !== 'criar') {
    uso();
    process.exitCode = 1;
    return;
  }

  const plano = criarProjeto({
    workspaceRoot: root,
    catalogo,
    blueprint: valor('--tipo', args),
    nome: valor('--nome', args),
    natureza: valor('--natureza', args),
    objetivo: valor('--objetivo', args),
  });
  console.log(`${plano.project.root} criado`);
  console.log(`  ${plano.files.briefing}`);
  console.log(`  ${plano.files.agents}`);
  console.log(`  ${plano.files.spec}`);
  console.log('Próximo passo: completar a spec e registrar as decisões de arquitetura caras.');
}

try {
  main();
} catch (error) {
  console.error('[ERRO] ' + error.message);
  process.exitCode = 1;
}
