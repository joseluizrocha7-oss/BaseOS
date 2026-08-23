'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const files = [
  path.join(root, 'src', 'index.js'),
  path.join(root, 'test', 'index.test.js'),
  path.join(root, 'scripts', 'build.js'),
];

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.error(`Arquivo obrigatório ausente: ${path.relative(root, file)}`);
    process.exit(1);
  }
  const result = spawnSync(process.execPath, ['--check', file], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
  });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || `Sintaxe inválida: ${file}\n`);
    process.exit(1);
  }
}

console.log(`Sintaxe válida em ${files.length} arquivos.`);

