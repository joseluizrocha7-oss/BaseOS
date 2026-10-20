#!/usr/bin/env node
'use strict';
const path = require('node:path');
const { git, lerManifesto } = require('./lib/bootstrap');
function identidade(url) {
  if (typeof url !== 'string' || !url || /[\s\\]/.test(url)) throw new Error('URL remota inválida.');
  const scp = /^(?:[^@/:]+@)?([^/:]+):([^/].*)$/.exec(url);
  const parsed = new URL(scp && !url.includes('://') ? `ssh://${scp[1]}/${scp[2]}` : url);
  if (!['https:', 'ssh:'].includes(parsed.protocol) || parsed.password || parsed.search || parsed.hash) throw new Error('Protocolo ou credenciais não permitidos na URL remota.');
  let pathname = decodeURIComponent(parsed.pathname).replace(/\/+$/, '').replace(/\.git$/i, '');
  if (!pathname || /[\\\s]/.test(pathname)) throw new Error('Caminho remoto inválido.');
  let host = parsed.hostname.toLowerCase();
  if (host === 'ssh.github.com' && parsed.port === '443') host = 'github.com';
  else if (parsed.port && !((parsed.protocol === 'ssh:' && parsed.port === '22') || (parsed.protocol === 'https:' && parsed.port === '443'))) host += ':' + parsed.port;
  if (host === 'github.com') pathname = pathname.toLowerCase();
  return host + pathname;
}
function preflightPublicacao(root, remoto, esperado) {
  if (!esperado) throw new Error('Informe --expected-url com a URL autorizada na conversa.');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(remoto)) throw new Error('Nome de remoto inválido.');
  const config = lerManifesto(root);
  const destinos = git(root, 'remote', 'get-url', '--push', '--all', remoto).split('\n');
  const autorizado = identidade(esperado);
  const proibidos = [];
  if (config.repositorioTemplate) proibidos.push(config.repositorioTemplate);
  if (git(root, 'remote').split('\n').includes('upstream')) proibidos.push(...git(root, 'remote', 'get-url', '--all', 'upstream').split('\n'));
  const templates = config.role === 'template' ? [] : proibidos.map(identidade);
  for (const destino of destinos) {
    const id = identidade(destino);
    if (templates.includes(id)) throw new Error('Publicação bloqueada: destino do template em workspace de cliente/produto.');
    if (id !== autorizado) throw new Error('Publicação bloqueada: destino diferente do autorizado.');
  }
  return { ok: true, remote: remoto, destination: autorizado };
}
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    const options = {};
    for (let i = 0; i < args.length; i += 2) {
      if (!['--root', '--remote', '--expected-url'].includes(args[i]) || !args[i + 1]) throw new Error('Uso: publicacao --remote origin --expected-url URL [--root pasta]');
      options[args[i]] = args[i + 1];
    }
    console.log(JSON.stringify(preflightPublicacao(path.resolve(options['--root'] || path.join(__dirname, '..')), options['--remote'] || 'origin', options['--expected-url'])));
  } catch (err) { console.error(err.message); process.exitCode = 1; }
}
module.exports = { identidade, preflightPublicacao };
