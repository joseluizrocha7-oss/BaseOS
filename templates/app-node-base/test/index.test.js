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

