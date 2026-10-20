#!/usr/bin/env node
'use strict';
const path = require('node:path');
const readline = require('node:readline');
const { preflightInicializacao, inicializar } = require('./lib/bootstrap');
const root = path.resolve(__dirname, '..');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const fila = [];
const pendentes = [];
let fechado = false;
rl.on('line', linha => { const resolve = pendentes.shift(); if (resolve) resolve(linha); else fila.push(linha); });
rl.on('close', () => { fechado = true; pendentes.splice(0).forEach(resolve => resolve('')); });
function perguntar(texto) {
  process.stdout.write(texto);
  if (fila.length) return Promise.resolve(fila.shift());
  if (fechado) return Promise.resolve('');
  return new Promise(resolve => pendentes.push(resolve));
}
async function main() {
  const estado = preflightInicializacao(root);
  console.log(`BaseOS ${estado.config.versaoBaseOS || ''} — inicialização segura`);
  const args = process.argv.slice(2);
  const allowed = new Set(['--nome', '--segmento', '--role', '--descricao']);
  const options = {};
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed.has(args[index]) || typeof args[index + 1] !== 'string') throw new Error(`Opção desconhecida ou sem valor: ${args[index] || '(vazia)'}`);
    options[args[index]] = args[index + 1];
  }
  const nome = options['--nome'] || await perguntar('Nome do projeto / workspace: ');
  const segmento = options['--segmento'] || (options['--nome'] ? '' : await perguntar('Segmento, domínio ou contexto: '));
  const resultado = inicializar(root, nome, segmento, {
    role: options['--role'] || 'client',
    description: options['--descricao'] || '',
  });
  console.log(resultado.convertido ? 'Workspace limpo criado; histórico, remotos e documentos internos do template removidos.' : 'Workspace existente preservado.');
  console.log('Hooks locais configurados. Nenhum plugin instalado. Revise git diff e use /salvar para gravar alterações.');
  console.log('Próximo passo: /instalar.');
}
main().catch(err => { console.error(`Erro na inicialização: ${err.message}`); process.exitCode = 1; }).finally(() => rl.close());
