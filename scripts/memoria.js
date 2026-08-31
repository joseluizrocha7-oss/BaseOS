#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {
  MEMORY_HEADER,
  criarEntradaPendente,
  serializarPendentes,
  parsePendentes,
  aprovarEntrada,
  rejeitarEntrada,
} = require('./lib/governance');

const ROOT = path.resolve(__dirname, '..');
const QUEUE = path.join(ROOT, '_memoria', 'pendentes.md');

function valueAfter(args, flag) {
  const index = args.indexOf(flag);
  if (index < 0 || !args[index + 1]) throw new Error(`Informe ${flag}.`);
  return args[index + 1];
}

function loadQueue() {
  return fs.existsSync(QUEUE) ? fs.readFileSync(QUEUE, 'utf8') : `${MEMORY_HEADER}\n`;
}

function save(target, content) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
}

function newId() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `mem-${date}-${crypto.randomBytes(3).toString('hex')}`;
}

function usage() {
  console.log(`
Uso:
  npm run memoria -- listar
  npm run memoria -- propor --destino preferencias --texto "..." --fonte "conversa"
  npm run memoria -- aprovar <id>
  npm run memoria -- rejeitar <id>

Destinos: empresa, mercado, preferencias, estrategia, decisoes, stack
`);
}

function listar() {
  const entries = parsePendentes(loadQueue());
  if (entries.length === 0) {
    console.log('Nenhuma memória proposta.');
    return;
  }
  console.log('\nMemória em quarentena:\n');
  for (const entry of entries) {
    const preview = entry.texto.replace(/\s+/g, ' ').slice(0, 90);
    console.log(`- ${entry.id} · ${entry.status} · ${entry.destino} · ${preview}${entry.texto.length > 90 ? '…' : ''}`);
  }
  const pending = entries.filter(entry => entry.status === 'pendente').length;
  console.log(`\nPendentes de decisão: ${pending}\n`);
}

function propor(args) {
  const content = loadQueue();
  const entries = parsePendentes(content);
  const entry = criarEntradaPendente({
    id: newId(),
    destino: valueAfter(args, '--destino'),
    texto: valueAfter(args, '--texto'),
    fonte: valueAfter(args, '--fonte'),
  });
  entries.push(entry);
  save(QUEUE, serializarPendentes(entries));
  console.log(`Memória proposta: ${entry.id}`);
  console.log('Ela permanece não autoritativa até a aprovação explícita.');
}

function aprovar(id) {
  if (!id) throw new Error('Informe o ID que será aprovado.');
  const queueContent = loadQueue();
  const entry = parsePendentes(queueContent).find(item => item.id === id);
  if (!entry) throw new Error(`Entrada não encontrada: ${id}.`);
  const destination = path.join(ROOT, '_memoria', `${entry.destino}.md`);
  if (!fs.existsSync(destination)) throw new Error(`Memória de destino não existe: _memoria/${entry.destino}.md.`);
  const result = aprovarEntrada({
    queueContent,
    destinationContent: fs.readFileSync(destination, 'utf8'),
    id,
  });
  if (!result.changed) {
    console.log(`A entrada ${id} já estava aprovada; nenhum arquivo foi alterado.`);
    return;
  }
  save(destination, result.destinationContent);
  save(QUEUE, result.queueContent);
  console.log(`Entrada ${id} aprovada em _memoria/${result.destination}.md.`);
}

function rejeitar(id) {
  if (!id) throw new Error('Informe o ID que será rejeitado.');
  const result = rejeitarEntrada({ queueContent: loadQueue(), id });
  if (result.changed) save(QUEUE, result.queueContent);
  console.log(result.changed ? `Entrada ${id} rejeitada.` : `A entrada ${id} já estava rejeitada.`);
}

function main(args = process.argv.slice(2)) {
  const [command, id] = args;
  try {
    if (command === 'listar') listar();
    else if (command === 'propor') propor(args.slice(1));
    else if (command === 'aprovar') aprovar(id);
    else if (command === 'rejeitar') rejeitar(id);
    else {
      usage();
      return command ? 1 : 0;
    }
    return 0;
  } catch (error) {
    console.error(`Erro: ${error.message}`);
    return 1;
  }
}

if (require.main === module) process.exitCode = main();

module.exports = { main };
