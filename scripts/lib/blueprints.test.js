'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const modulePath = path.join(__dirname, 'blueprints.js');
const productRoot = path.resolve(__dirname, '..', '..');

function carregarModulo() {
  assert.equal(fs.existsSync(modulePath), true, 'scripts/lib/blueprints.js precisa existir');
  return require('./blueprints');
}

function copiarBlueprints(destino) {
  fs.cpSync(
    path.join(productRoot, 'templates', 'project-blueprints'),
    path.join(destino, 'templates', 'project-blueprints'),
    { recursive: true },
  );
}

test('catálogo oferece aceleradores e um plano universal sem limitar domínios', () => {
  const { lerCatalogo, validarCatalogo } = carregarModulo();
  const catalogo = lerCatalogo(productRoot);
  const resultado = validarCatalogo(catalogo, productRoot);

  assert.equal(resultado.ok, true, resultado.erros.join('\n'));
  assert.deepEqual(Object.keys(catalogo.blueprints).sort(), [
    'automation', 'erp', 'landing-page', 'saas', 'site',
  ]);
  assert.equal(catalogo.default.projectType, 'project');
  assert.equal(catalogo.default.root, 'projects');
});

test('plano universal nasce sem blueprint e preserva a descrição livre', () => {
  const { lerCatalogo, montarPlanoCriacao } = carregarModulo();
  const plano = montarPlanoCriacao({
    workspaceRoot: productRoot,
    catalogo: lerCatalogo(productRoot),
    nome: 'aventura-cooperativa',
    natureza: 'Jogo cooperativo de exploração espacial',
    objetivo: 'Publicar uma demo jogável para quatro pessoas.',
    data: '2026-09-12',
  });
  assert.equal(plano.project.type, 'project');
  assert.equal(plano.project.kind, 'Jogo cooperativo de exploração espacial');
  assert.equal(Object.hasOwn(plano.project, 'blueprint'), false);
  assert.equal(plano.project.root, 'projects/aventura-cooperativa');
  assert.match(plano.contents.spec, /Jogo cooperativo de exploração espacial/);
  assert.doesNotMatch(plano.contents.spec, /Next\.js|Unity|Godot|\.NET/);
});

test('plano de criação separa código, briefing e spec sem escolher stack', () => {
  const { lerCatalogo, montarPlanoCriacao } = carregarModulo();
  const catalogo = lerCatalogo(productRoot);
  const plano = montarPlanoCriacao({
    workspaceRoot: 'C:\\workspace',
    catalogo,
    blueprint: 'saas',
    nome: 'controle-financeiro',
    objetivo: 'Dar visibilidade diária ao caixa.',
    data: '2026-08-31',
  });

  assert.equal(plano.project.type, 'software');
  assert.equal(plano.project.blueprint, 'saas');
  assert.equal(plano.project.root, 'apps/controle-financeiro');
  assert.equal(plano.files.spec, 'specs/controle-financeiro/spec.md');
  assert.match(plano.contents.spec, /Dar visibilidade diária ao caixa\./);
  assert.match(plano.contents.spec, /SaaS/);
  assert.doesNotMatch(plano.contents.spec, /Next\.js|PostgreSQL|SQLite/);
});

test('criação materializa o projeto e registra o blueprint no manifesto', () => {
  const { lerCatalogo, criarProjeto } = carregarModulo();
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-project-'));
  copiarBlueprints(workspace);
  fs.writeFileSync(path.join(workspace, 'baseos.config.json'), JSON.stringify({
    schemaVersion: 2,
    role: 'client',
    capabilities: ['engineering'],
    projects: [],
  }, null, 2));

  const resultado = criarProjeto({
    workspaceRoot: workspace,
    catalogo: lerCatalogo(workspace),
    blueprint: 'erp',
    nome: 'operacao-central',
    objetivo: 'Unificar pedidos, estoque e faturamento.',
    data: '2026-08-31',
  });

  assert.equal(resultado.project.root, 'apps/operacao-central');
  assert.equal(fs.existsSync(path.join(workspace, 'apps', 'operacao-central', 'briefing.md')), true);
  assert.equal(fs.existsSync(path.join(workspace, 'apps', 'operacao-central', 'AGENTS.md')), true);
  assert.equal(fs.existsSync(path.join(workspace, 'specs', 'operacao-central', 'spec.md')), true);
  const config = JSON.parse(fs.readFileSync(path.join(workspace, 'baseos.config.json'), 'utf8'));
  assert.equal(config.projects[0].blueprint, 'erp');
});

test('destino existente falha antes de alterar o manifesto', () => {
  const { lerCatalogo, criarProjeto } = carregarModulo();
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-project-collision-'));
  copiarBlueprints(workspace);
  fs.mkdirSync(path.join(workspace, 'sites', 'portal'), { recursive: true });
  const original = JSON.stringify({ schemaVersion: 2, role: 'client', capabilities: ['engineering'], projects: [] }, null, 2);
  fs.writeFileSync(path.join(workspace, 'baseos.config.json'), original);

  assert.throws(() => criarProjeto({
    workspaceRoot: workspace,
    catalogo: lerCatalogo(workspace),
    blueprint: 'site',
    nome: 'portal',
    objetivo: 'Apresentar a empresa.',
  }), /já existe/);
  assert.equal(fs.readFileSync(path.join(workspace, 'baseos.config.json'), 'utf8'), original);
  assert.equal(fs.existsSync(path.join(workspace, 'specs', 'portal')), false);
});

test('slug inválido e blueprint desconhecido são recusados', () => {
  const { lerCatalogo, montarPlanoCriacao } = carregarModulo();
  const catalogo = lerCatalogo(productRoot);
  assert.throws(() => montarPlanoCriacao({
    workspaceRoot: productRoot, catalogo, blueprint: 'saas', nome: 'Meu SaaS', objetivo: 'X',
  }), /nome inválido/);
  assert.throws(() => montarPlanoCriacao({
    workspaceRoot: productRoot, catalogo, blueprint: 'marketplace', nome: 'marketplace', objetivo: 'X',
  }), /blueprint desconhecido/);
});

test('cada categoria cria no território correto sem compartilhar decisões de stack', () => {
  const { lerCatalogo, criarProjeto } = carregarModulo();
  const expectedRoots = {
    site: 'sites/site-demo',
    'landing-page': 'sites/landing-page-demo',
    saas: 'apps/saas-demo',
    erp: 'apps/erp-demo',
    automation: 'scripts/automation-demo',
  };

  for (const [blueprint, expectedRoot] of Object.entries(expectedRoots)) {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), `baseos-${blueprint}-`));
    copiarBlueprints(workspace);
    fs.writeFileSync(path.join(workspace, 'baseos.config.json'), JSON.stringify({
      schemaVersion: 2, role: 'client', capabilities: ['marketing'], projects: [],
    }, null, 2));
    const nome = `${blueprint}-demo`;
    const result = criarProjeto({
      workspaceRoot: workspace,
      catalogo: lerCatalogo(workspace),
      blueprint,
      nome,
      objetivo: `Validar ${blueprint}.`,
      data: '2026-08-31',
    });
    assert.equal(result.project.root, expectedRoot);
    assert.equal(fs.existsSync(path.join(workspace, 'specs', nome, 'spec.md')), true);
  }
});
