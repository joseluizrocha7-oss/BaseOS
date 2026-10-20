const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

const skillsDeConteudo = [
  'carrossel',
  'publicar-tema',
  'anuncio-google',
  'proposta',
  'responder-avaliacoes',
  'email-profissional',
];

function lerSkill(nome) {
  return fs.readFileSync(path.join(root, '.claude', 'skills', nome, 'SKILL.md'), 'utf8');
}

test('as seis skills de conteudo citam alegacoes.md e a regra de so afirmar o comprovado', () => {
  for (const nome of skillsDeConteudo) {
    const texto = lerSkill(nome);
    assert.match(
      texto,
      /_memoria\/alegacoes\.md/,
      `skill ${nome} precisa citar _memoria/alegacoes.md`,
    );
    assert.match(
      texto,
      /comprovad/i,
      `skill ${nome} precisa citar a regra de so afirmar o comprovado`,
    );
    assert.match(
      texto,
      /pedir a prova/i,
      `skill ${nome} precisa instruir a pedir a prova em vez de parafrasear`,
    );
  }
});

test('o revisor confere promessas contra alegacoes.md na lente entrega ao cliente', () => {
  const texto = fs.readFileSync(path.join(root, '.claude', 'agents', 'revisor.md'), 'utf8');
  assert.match(texto, /_memoria\/alegacoes\.md/, 'revisor precisa citar _memoria/alegacoes.md');
  assert.match(texto, /comprovad/i, 'revisor precisa citar a regra de so afirmar o comprovado');
});

test('instalar, abrir e atualizar citam alegacoes.md', () => {
  const instalar = fs.readFileSync(
    path.join(root, '.claude', 'skills', 'instalar', 'SKILL.md'),
    'utf8',
  );
  assert.match(
    instalar,
    /alegacoes\.md/,
    'instalar precisa citar alegacoes.md nas perguntas da entrevista',
  );
  assert.match(instalar, /comprovad/i, 'instalar precisa citar comprovadas/a comprovar');

  const abrir = fs.readFileSync(path.join(root, '.claude', 'skills', 'abrir', 'SKILL.md'), 'utf8');
  assert.match(
    abrir,
    /_memoria\/alegacoes\.md/,
    'abrir precisa ler _memoria/alegacoes.md junto com o resto da memoria',
  );

  const atualizar = fs.readFileSync(
    path.join(root, '.claude', 'skills', 'atualizar', 'SKILL.md'),
    'utf8',
  );
  assert.match(atualizar, /alegacoes\.md/, 'atualizar precisa citar alegacoes.md');
  assert.match(
    atualizar,
    /proposta|propor/i,
    'atualizar precisa tratar alegacao vencida como proposta de correcao, nao edicao direta',
  );
});

test('_memoria/alegacoes.md existe no template com as duas secoes', () => {
  const caminho = path.join(root, '_memoria', 'alegacoes.md');
  assert.ok(fs.existsSync(caminho), '_memoria/alegacoes.md precisa existir no template');

  const texto = fs.readFileSync(caminho, 'utf8');
  assert.match(texto, /##\s*Comprovadas/i, 'alegacoes.md precisa da secao Comprovadas');
  assert.match(texto, /##\s*A comprovar/i, 'alegacoes.md precisa da secao A comprovar');
});

// Critério 9 da spec: a regra também vive nos arquivos de instrução sempre carregados.
// GEMINI.md não repete texto — importa o AGENTS.md, e é isso que se confere nele.
test('CLAUDE.md e AGENTS.md trazem a regra de alegações; GEMINI.md herda pelo import', () => {
  for (const arquivo of ['CLAUDE.md', 'AGENTS.md']) {
    const texto = fs.readFileSync(path.join(root, arquivo), 'utf8');
    assert.match(texto, /_memoria\/alegacoes\.md/, `${arquivo} precisa citar _memoria/alegacoes.md`);
    assert.match(texto, /Comprovadas/, `${arquivo} precisa dizer que só se afirma o comprovado`);
    assert.match(texto, /pede\s+a\s+prova/, `${arquivo} precisa mandar pedir a prova`);
  }
  assert.match(fs.readFileSync(path.join(root, 'GEMINI.md'), 'utf8'), /^@\.\/AGENTS\.md$/m);
});
