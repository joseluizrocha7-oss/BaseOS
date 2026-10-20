'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function checker() {
  const file = path.resolve(__dirname, '../templates/app-web-base/scripts/browser-check.js');
  assert.equal(fs.existsSync(file), true, 'verificador de navegador precisa existir');
  return require(file);
}
test('E2E recusa resultado de navegador sem comprovação de interação', () => {
  const { conferirResultado } = checker();
  assert.throws(() => conferirResultado('<html>Página carregada</html>'), /interação/i);
});
test('E2E reconhece somente marcador completo de sucesso', () => {
  const { conferirResultado } = checker();
  assert.equal(conferirResultado('<pre id="baseos-e2e-result">PASS:form,complete,delete,text,labels</pre>'), true);
  assert.throws(() => conferirResultado('<pre id="baseos-e2e-result">FAIL:form</pre>'), /interação/i);
});
