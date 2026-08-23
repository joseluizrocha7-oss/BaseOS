const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const skill = fs.readFileSync(
  path.resolve(__dirname, '..', '.claude', 'skills', 'instalar', 'SKILL.md'),
  'utf8',
);

test('instalar diferencia requisitos do core e dependencias condicionais', () => {
  assert.match(skill, /Node\.js LTS \+ npm — obrigatórios para o núcleo/);
  assert.match(skill, /Git — obrigatório na instalação comercial/);
  assert.match(skill, /INICIAR-BASEOS\.cmd/);
  assert.match(skill, /Python e pip — condicionais, nunca requisito do BaseOS Core/);
  assert.match(skill, /Nunca instalar ferramenta global silenciosamente/);
});
