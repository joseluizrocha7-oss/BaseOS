'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const sources = ['index.html', 'style.css', 'model.mjs', 'app.mjs'];
for (const name of sources) {
  const file = path.join(root, 'src', name);
  if (!fs.existsSync(file)) throw new Error(`Fonte ausente: ${name}`);
  if (name.endsWith('.mjs')) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', windowsHide: true });
    if (result.status !== 0) throw new Error(`Sintaxe inválida: ${name}`);
  }
}
if (!process.argv.includes('--check')) {
  const dist = path.join(root, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  for (const name of sources) fs.copyFileSync(path.join(root, 'src', name), path.join(dist, name));
}
console.log(process.argv.includes('--check') ? 'Fontes verificadas.' : 'Build em dist/.');
