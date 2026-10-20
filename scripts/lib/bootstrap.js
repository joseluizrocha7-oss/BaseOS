'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { preencherCampo, capacidades, projetos } = require('./baseos');
function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000 }).trim();
}
function lerManifesto(root) {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'baseos.config.json'), 'utf8'));
  if (!config || Array.isArray(config) || !['template', 'client', 'product'].includes(config.role)) throw new Error('Manifesto inválido: role obrigatório.');
  for (const key of ['projects', 'capabilities']) if (key in config && !Array.isArray(config[key])) throw new Error(`Manifesto inválido: ${key} precisa ser lista.`);
  for (const key of ['repositorioTemplate', 'repositorio', 'versaoBaseOS']) if (key in config && typeof config[key] !== 'string') throw new Error(`Manifesto inválido: ${key} precisa ser texto.`);
  const erros = [...capacidades(config).erros, ...projetos(config).erros];
  if (erros.length) throw new Error(`Manifesto inválido: ${erros.join('; ')}`);
  return config;
}
function preflightInicializacao(root) {
  const config = lerManifesto(root);
  git(root, '--version');
  const existe = fs.existsSync(path.join(root, '.git'));
  if (existe && fs.realpathSync(git(root, 'rev-parse', '--show-toplevel')) !== fs.realpathSync(root)) throw new Error('Git não pertence à raiz deste workspace.');
  const remotos = existe ? git(root, 'remote').split('\n').filter(Boolean) : [];
  if (config.role === 'template' && remotos.includes('origin') && remotos.includes('upstream')) throw new Error('Colisão: upstream já existe. Nenhum remoto ou documento foi alterado.');
  const origem = config.role === 'template' && remotos.includes('origin') ? git(root, 'remote', 'get-url', 'origin') : '';
  const empresa = fs.readFileSync(path.join(root, '_memoria/empresa.md'), 'utf8');
  const tarefas = fs.readFileSync(path.join(root, 'tarefas.md'), 'utf8');
  return { config, existe, origem, empresa, tarefas };
}

const PASTAS_DE_ENTREGA = ['specs', 'adrs', 'releases', 'saidas', 'sites', 'conteudo', 'ads', 'seo', 'relatorios', 'reunioes', 'dados', 'apps', 'projects'];

function limparPasta(root, nome) {
  const dir = path.join(root, nome);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  for (const entry of fs.readdirSync(dir)) {
    if (entry === '.gitkeep') continue;
    fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
  }
  const keep = path.join(dir, '.gitkeep');
  if (!fs.existsSync(keep)) fs.writeFileSync(keep, '');
}

function limparArtefatosTemplate(root) {
  PASTAS_DE_ENTREGA.forEach(nome => limparPasta(root, nome));
  fs.rmSync(path.join(root, 'ROADMAP.md'), { force: true });
}

function reiniciarHistorico(root, existia) {
  if (existia) fs.rmSync(path.join(root, '.git'), { recursive: true, force: true });
  git(root, 'init', '-q');
  git(root, 'branch', '-M', 'main');
  git(root, 'config', '--local', 'core.hooksPath', '.githooks');
}

function inicializar(root, nome, segmento = '', options = {}) {
  if (typeof nome !== 'string' || !nome.trim()) throw new Error('O nome do projeto é obrigatório.');
  const role = options.role || 'client';
  if (!['client', 'product'].includes(role)) throw new Error('Role de destino inválido.');
  const estado = preflightInicializacao(root);
  if (estado.config.role === 'template') {
    reiniciarHistorico(root, estado.existe);
    limparArtefatosTemplate(root);
    let empresa = preencherCampo(estado.empresa, 'Nome', nome.trim()).conteudo;
    if (segmento.trim()) empresa = preencherCampo(empresa, 'Setor', segmento.trim()).conteudo;
    fs.writeFileSync(path.join(root, '_memoria/empresa.md'), empresa);
    fs.writeFileSync(path.join(root, 'tarefas.md'), estado.tarefas.replace(/^#\s+Tarefas.*$/m, `# Tarefas — ${nome.trim()}`));
    const kind = typeof options.description === 'string' ? options.description.trim() : '';
    const config = {
      ...estado.config,
      schemaVersion: 3,
      role,
      projects: [],
      repositorio: '',
      repositorioTemplate: '',
      workspace: { name: nome.trim(), ...(kind ? { kind } : {}) },
    };
    fs.writeFileSync(path.join(root, 'baseos.config.json'), JSON.stringify(config, null, 2) + '\n');
  } else {
    git(root, 'config', '--local', 'core.hooksPath', '.githooks');
  }
  return { convertido: estado.config.role === 'template', historicoExistente: estado.existe };
}
module.exports = { git, lerManifesto, preflightInicializacao, inicializar, limparArtefatosTemplate, reiniciarHistorico };
