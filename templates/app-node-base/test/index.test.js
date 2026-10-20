'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { health } = require('../src');

test('health expõe um estado operacional estável', () => {
  assert.deepEqual(health(), {
    ok: true,
    service: 'baseos-app-node',
  });
});

test('contrato HTTP oferece servidor configurável para a aplicação', () => {
  const { criarServidor } = require('../src');
  assert.equal(typeof criarServidor, 'function');
});

test('servidor recusa iniciar sem credencial de demonstração adequada', () => {
  const { criarServidor } = require('../src');
  assert.equal(typeof criarServidor, 'function');
  assert.throws(() => criarServidor({ token: '' }), /token/i);
  assert.throws(() => criarServidor({ token: 'curto' }), /token/i);
});
