'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { criarServidor } = require('../src');

const token = 'demo-' + 'x'.repeat(40);
async function serve(t) {
  assert.equal(typeof criarServidor, 'function', 'backend deve oferecer servidor HTTP real');
  const server = criarServidor({ token });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}
test('health responde HTTP sem expor dados internos', async t => {
  const base = await serve(t);
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(await res.json(), { ok: true, service: 'baseos-app-node' });
});
test('rota protegida recusa credencial ausente ou incorreta', async t => {
  const base = await serve(t);
  for (const authorization of ['', 'Bearer incorreto']) {
    const res = await fetch(`${base}/api/mensagens`, {
      method: 'POST', headers: { authorization, 'content-type': 'application/json' }, body: '{"mensagem":"Olá"}',
    });
    assert.equal(res.status, 401);
    assert.doesNotMatch(await res.text(), /stack|token|password/);
  }
});
test('rota protegida aceita somente o contrato de entrada declarado', async t => {
  const base = await serve(t);
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  for (const body of ['{', '{}', '{"mensagem":1}', '{"mensagem":"ok","role":"admin"}', '{"mensagem":""}']) {
    const res = await fetch(`${base}/api/mensagens`, { method: 'POST', headers, body });
    assert.equal(res.status, 400);
  }
  const res = await fetch(`${base}/api/mensagens`, { method: 'POST', headers, body: '{"mensagem":" Olá "}' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { mensagem: 'Olá' });
});
test('payload excessivo e content type incorreto são recusados', async t => {
  const base = await serve(t);
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const large = await fetch(`${base}/api/mensagens`, { method: 'POST', headers, body: 'a'.repeat(17000) });
  assert.equal(large.status, 413);
  const wrongType = await fetch(`${base}/api/mensagens`, { method: 'POST', headers: { ...headers, 'content-type': 'text/plain' }, body: 'olá' });
  assert.equal(wrongType.status, 415);
});
test('rota inexistente e método inesperado têm respostas controladas', async t => {
  const base = await serve(t);
  assert.equal((await fetch(`${base}/missing`)).status, 404);
  assert.equal((await fetch(`${base}/api/mensagens`)).status, 405);
});
