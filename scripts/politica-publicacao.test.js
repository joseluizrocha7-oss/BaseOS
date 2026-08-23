const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('publicacao externa exige checkpoint no projeto e aprovacao especifica', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(root, '.claude', 'settings.json'), 'utf8'));
  const ask = settings.permissions?.ask || [];

  assert.ok(
    ask.some(rule => rule.includes('scripts/postar-instagram.js')),
    'o comando de publicacao no Instagram precisa sempre pedir permissao',
  );
  assert.ok(
    ask.some(rule => rule.includes('scripts/postar-facebook.js')),
    'o comando de publicacao no Facebook precisa sempre pedir permissao',
  );

  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  assert.match(claude, /aprova[cç][aã]o expl[ií]cita.*mesma conversa/is);
  assert.match(claude, /autoriza[cç][aã]o gen[eé]rica.*n[aã]o.*aprova/is);
});

