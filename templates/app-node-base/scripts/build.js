'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src', 'index.js');
const dist = path.join(root, 'dist');

if (!fs.existsSync(source)) {
  console.error('src/index.js não encontrado.');
  process.exit(1);
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.copyFileSync(source, path.join(dist, 'index.js'));
console.log('Build gerado em dist/index.js.');

