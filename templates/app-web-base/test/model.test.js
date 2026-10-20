'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function model() {
  assert.equal(fs.existsSync(path.join(__dirname, '../src/model.mjs')), true, 'modelo frontend precisa existir');
  return import('../src/model.mjs');
}
test('entrada vazia ou longa não cria tarefa', async () => {
  const { criarTarefa } = await model();
  assert.throws(() => criarTarefa('  '), /texto/i);
  assert.throws(() => criarTarefa('x'.repeat(201)), /200/);
});
test('tarefa preserva conteúdo como dado e normaliza espaço', async () => {
  const { criarTarefa } = await model();
  assert.deepEqual(criarTarefa(' <img onerror=alert(1)> '), { texto: '<img onerror=alert(1)>', concluida: false });
});
