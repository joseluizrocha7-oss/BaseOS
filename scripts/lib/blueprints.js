'use strict';

const fs = require('node:fs');
const path = require('node:path');

const validProjectType = value => typeof value === 'string' && /^[a-z][a-z0-9-]*$/.test(value);

function posix(...parts) {
  return parts.filter(Boolean).join('/').replace(/\\/g, '/').replace(/\/+/g, '/');
}

function lerCatalogo(root) {
  const file = path.join(root, 'templates', 'project-blueprints', 'registry.json');
  const catalogo = JSON.parse(fs.readFileSync(file, 'utf8'));
  Object.defineProperty(catalogo, '__root', { value: root, enumerable: false });
  return catalogo;
}

function validarCatalogo(catalogo, root) {
  const erros = [];
  const baseDir = path.join(root, 'templates', 'project-blueprints');
  if (!catalogo || catalogo.schemaVersion !== 1) erros.push('schemaVersion do catálogo precisa ser 1');
  if (!catalogo || typeof catalogo.base !== 'string' || !fs.existsSync(path.join(baseDir, catalogo.base || ''))) {
    erros.push('template base do catálogo não existe');
  }
  const fallback = catalogo && catalogo.default;
  if (!fallback || !validProjectType(fallback.projectType) || fallback.root !== 'projects'
      || typeof fallback.template !== 'string' || !fs.existsSync(path.join(baseDir, fallback.template || ''))) {
    erros.push('plano universal padrão inválido');
  }
  const blueprints = catalogo && catalogo.blueprints;
  if (!blueprints || typeof blueprints !== 'object' || Array.isArray(blueprints)) {
    erros.push('catálogo sem objeto blueprints');
    return { ok: false, erros };
  }
  for (const [id, item] of Object.entries(blueprints)) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) erros.push(`id de blueprint inválido: ${id}`);
    if (!item || !validProjectType(item.projectType)) erros.push(`projectType inválido no blueprint ${id}`);
    if (!item || !['apps', 'sites', 'scripts'].includes(item.root)) erros.push(`root inválido no blueprint ${id}`);
    if (!item || typeof item.template !== 'string' || !fs.existsSync(path.join(baseDir, item.template || ''))) {
      erros.push(`template ausente no blueprint ${id}`);
    }
    if (!item || typeof item.label !== 'string' || !item.label.trim()) erros.push(`label ausente no blueprint ${id}`);
  }
  return { ok: erros.length === 0, erros };
}

function interpolar(texto, dados) {
  return texto.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) => (
    Object.prototype.hasOwnProperty.call(dados, key) ? dados[key] : match
  ));
}

function montarPlanoCriacao({ workspaceRoot, catalogo, blueprint, nome, natureza, objetivo, data }) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(nome || '')) {
    throw new Error('nome inválido: use minúsculas, números e hífen');
  }
  const item = blueprint ? catalogo && catalogo.blueprints && catalogo.blueprints[blueprint] : catalogo && catalogo.default;
  if (!item) throw new Error(blueprint ? `blueprint desconhecido: ${blueprint}` : 'plano universal ausente');
  if (typeof objetivo !== 'string' || !objetivo.trim()) throw new Error('objetivo é obrigatório');
  const kind = typeof natureza === 'string' && natureza.trim()
    ? natureza.trim()
    : blueprint ? item.label : '';
  if (!kind) throw new Error('natureza é obrigatória quando não há blueprint');

  const templateRoot = catalogo.__root || workspaceRoot;
  const baseDir = path.join(templateRoot, 'templates', 'project-blueprints');
  const base = fs.readFileSync(path.join(baseDir, catalogo.base), 'utf8').trim();
  const complemento = fs.readFileSync(path.join(baseDir, item.template), 'utf8').trim();
  const openedAt = data || new Date().toISOString().slice(0, 10);
  const projectRoot = posix(item.root, nome);
  const spec = posix('specs', nome, 'spec.md');
  const dados = {
    PROJECT_NAME: nome,
    BLUEPRINT_LABEL: item.label,
    PROJECT_KIND: kind,
    OBJECTIVE: objetivo.trim(),
    DATE: openedAt,
  };

  return {
    project: { id: nome, type: item.projectType, kind, root: projectRoot, ...(blueprint ? { blueprint } : {}), commands: {} },
    files: {
      briefing: posix(projectRoot, 'briefing.md'),
      agents: posix(projectRoot, 'AGENTS.md'),
      spec,
    },
    contents: {
      briefing: `# ${nome}\n\n- **Aberto em:** ${openedAt}\n- **Blueprint:** ${item.label}\n- **Objetivo:** ${objetivo.trim()}\n`,
      agents: `# ${nome}\n\n> Projeto aberto em ${openedAt}. Instruções locais prevalecem dentro desta pasta.\n\n## Objetivo\n\n${objetivo.trim()}\n\n## Herda da raiz\n\nNegócio, voz e identidade vêm de \`_memoria/\` e \`identidade/\`.\n\n## Contrato\n\nA fonte de requisitos é \`${spec}\`. Decisões caras de reverter vão para \`adrs/\`.\nNenhuma entrega é concluída sem gates e evidência compatíveis com o risco.\n`,
      spec: interpolar(`${base}\n\n${complemento}\n`, dados),
    },
  };
}

function criarProjeto(options) {
  const workspaceRoot = path.resolve(options.workspaceRoot);
  const plano = montarPlanoCriacao({ ...options, workspaceRoot });
  const configPath = path.join(workspaceRoot, 'baseos.config.json');
  if (!fs.existsSync(configPath)) throw new Error('baseos.config.json não encontrado');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const projects = Array.isArray(config.projects) ? [...config.projects] : [];
  if (projects.some(project => project && project.id === plano.project.id)) {
    throw new Error(`projeto ${plano.project.id} já existe no manifesto`);
  }

  const targets = Object.values(plano.files).map(rel => path.join(workspaceRoot, rel));
  const projectDir = path.join(workspaceRoot, plano.project.root);
  const specDir = path.dirname(path.join(workspaceRoot, plano.files.spec));
  if (fs.existsSync(projectDir) || fs.existsSync(specDir) || targets.some(target => fs.existsSync(target))) {
    throw new Error(`destino do projeto ${plano.project.id} já existe`);
  }

  fs.mkdirSync(projectDir, { recursive: true });
  fs.mkdirSync(specDir, { recursive: true });
  fs.writeFileSync(path.join(workspaceRoot, plano.files.briefing), plano.contents.briefing, 'utf8');
  fs.writeFileSync(path.join(workspaceRoot, plano.files.agents), plano.contents.agents, 'utf8');
  fs.writeFileSync(path.join(workspaceRoot, plano.files.spec), plano.contents.spec, 'utf8');

  config.projects = [...projects, plano.project];
  if (plano.project.type !== 'site') {
    const capabilities = Array.isArray(config.capabilities) ? [...config.capabilities] : [];
    if (!capabilities.includes('engineering')) capabilities.push('engineering');
    config.capabilities = capabilities;
  }
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
  return plano;
}

module.exports = {
  lerCatalogo,
  validarCatalogo,
  montarPlanoCriacao,
  criarProjeto,
};
