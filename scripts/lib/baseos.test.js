'use strict';

const { test } = require('node:test');
const assert = require('node:assert');

const {
  lerConfig,
  papel,
  perfil,
  hasRealContent,
  preencherCampo,
  extrairBloco,
  skillDaLinha,
  skillDaLinhaBarra,
  mesclarIndiceSkills,
  checarDirecaoSync,
  normalizarEOL,
  mesmoConteudo,
  classificarRepositorio,
  pluginAtivo,
  capacidades,
  projetos,
  validarRegistry,
  migrarConfigV2,
} = require('./baseos');

// Monta um AGENTS.md mínimo com prosa antes e depois do bloco marcado.
function agents(prosa, skills) {
  const linhas = skills.map(s => `| \`/${s}\` | gatilho | \`.claude/skills/${s}/SKILL.md\` |`);
  return [
    `# ${prosa}`,
    '',
    '<!-- BASEOS:SKILLS:INICIO -->',
    '',
    '| Skill | Dispara quando | Arquivo |',
    '|---|---|---|',
    ...linhas,
    '',
    '<!-- BASEOS:SKILLS:FIM -->',
    '',
    `Rodapé ${prosa}`,
    '',
  ].join('\n');
}

// ---------- hasRealContent ----------
// Dois arquivos de memória vazios já passaram como preenchidos por causa de
// texto de exemplo em bloco de código. É o caso 4 abaixo.

test('hasRealContent: template só com rótulos vazios não conta como preenchido', () => {
  const md = '# Empresa\n\n> Instrução no topo.\n\n- **Nome:**\n- **Setor:**\n';
  assert.equal(hasRealContent(md), false);
});

test('hasRealContent: rótulo preenchido conta', () => {
  const md = '# Empresa\n\n- **Nome:** Padaria do João\n- **Setor:**\n';
  assert.equal(hasRealContent(md), true);
});

test('hasRealContent: comentário HTML é instrução, não conteúdo', () => {
  const md = '# Preferências\n\n<!-- Ex: direto, sem formalidade, trata por você -->\n';
  assert.equal(hasRealContent(md), false);
});

test('hasRealContent: bloco de código cercado é modelo de entrada, não conteúdo', () => {
  const md = [
    '# Decisões',
    '',
    '> Uma entrada por decisão, mais recente no topo:',
    '',
    '```',
    '### YYYY-MM-DD — Título curto',
    '- **Decisão:** o que foi decidido, em uma frase',
    '```',
    '',
  ].join('\n');
  assert.equal(hasRealContent(md), false);
});

test('hasRealContent: exemplo em itálico depois do rótulo não conta', () => {
  const md = '- **Onde entra:** *(último slide de carrossel, rodapé de site)*\n';
  assert.equal(hasRealContent(md), false);
});

test('hasRealContent: linha de tabela vazia é esqueleto', () => {
  const md = '| Uso | Cor |\n|---|---|\n| Fundo | |\n';
  assert.equal(hasRealContent(md), false);
});

// ---------- preencherCampo ----------
// Esta regex já teve dois bugs em produção: descartava o segmento em silêncio
// (rótulo errado) e duplicava o valor na segunda execução (sem âncora de fim).

test('preencherCampo: casa com o marcador de lista do template', () => {
  const { conteudo, gravado } = preencherCampo('- **Nome:**\n', 'Nome', 'Acme');
  assert.equal(gravado, true);
  assert.equal(conteudo, '- **Nome:** Acme\n');
});

test('preencherCampo: casa também sem marcador de lista', () => {
  const { conteudo, gravado } = preencherCampo('**Setor:**\n', 'Setor', 'Metalurgia');
  assert.equal(gravado, true);
  assert.equal(conteudo, '**Setor:** Metalurgia\n');
});

test('preencherCampo: não sobrescreve campo já preenchido', () => {
  const original = '- **Nome:** Acme\n';
  const { conteudo, gravado } = preencherCampo(original, 'Nome', 'Outro');
  assert.equal(gravado, false, 'campo preenchido não pode ser regravado');
  assert.equal(conteudo, original, 'conteúdo tem que voltar intacto');
});

test('preencherCampo: rodar duas vezes não duplica o valor', () => {
  const passo1 = preencherCampo('- **Nome:**\n', 'Nome', 'Acme');
  const passo2 = preencherCampo(passo1.conteudo, 'Nome', 'Acme');
  assert.equal(passo2.conteudo, '- **Nome:** Acme\n');
});

test('preencherCampo: rótulo inexistente devolve gravado=false', () => {
  const { gravado } = preencherCampo('- **Nome:**\n', 'Negócio', 'x');
  assert.equal(gravado, false);
});

test('preencherCampo: funciona com final de linha do Windows', () => {
  const { conteudo, gravado } = preencherCampo('- **Nome:**\r\n', 'Nome', 'Acme');
  assert.equal(gravado, true, 'CRLF não pode impedir o casamento');
  assert.equal(conteudo, '- **Nome:** Acme\r\n');
});

test('preencherCampo: só o primeiro campo vazio daquele rótulo é preenchido', () => {
  const { conteudo } = preencherCampo('- **Nome:**\n- **Nome:**\n', 'Nome', 'Acme');
  assert.equal(conteudo, '- **Nome:** Acme\n- **Nome:**\n');
});

// ---------- extrairBloco ----------

test('extrairBloco: devolve o conteúdo entre os marcadores', () => {
  const md = 'antes\n<!-- BASEOS:SKILLS:INICIO -->\nMIOLO\n<!-- BASEOS:SKILLS:FIM -->\ndepois';
  assert.equal(extrairBloco(md).trim(), 'MIOLO');
});

test('extrairBloco: sem marcador devolve null', () => {
  assert.equal(extrairBloco('`/seo` citado solto na prosa'), null);
});

// ---------- manifesto ----------

test('papel: workspace sem o campo é tratado como template', () => {
  assert.equal(papel({}), 'template');
  assert.equal(papel(undefined), 'template');
});

test('papel: valor desconhecido não passa', () => {
  assert.equal(papel({ role: 'qualquer' }), 'template');
});

test('papel e perfil: valores válidos são respeitados', () => {
  assert.equal(papel({ role: 'client' }), 'client');
  assert.equal(perfil({ profile: 'produto-digital' }), 'produto-digital');
});

test('perfil: workspace sem o campo é marketing', () => {
  assert.equal(perfil({}), 'marketing');
});

test('perfil: valor previsto no roadmap mas ainda sem implementação cai no padrão', () => {
  assert.equal(perfil({ profile: 'consultoria' }), 'marketing');
});

test('lerConfig: pasta sem config devolve objeto vazio em vez de quebrar', () => {
  assert.deepEqual(lerConfig(__dirname), {});
});

// ---------- mesclarIndiceSkills ----------
// Sobrescrever o AGENTS.md do cliente apagaria as skills que ele criou pelo
// /mapear-rotinas — a skill manda registrar cada uma nessa mesma tabela.

test('skillDaLinha: extrai o nome pelo caminho do SKILL.md', () => {
  assert.equal(skillDaLinha('| `/carrossel` | x | `.claude/skills/carrossel/SKILL.md` |'), 'carrossel');
  assert.equal(skillDaLinha('| Skill | Dispara quando | Arquivo |'), null);
});

test('mesclar: skill customizada do cliente sobrevive à atualização', () => {
  const template = agents('template', ['abrir', 'salvar']);
  const cliente = agents('cliente', ['abrir', 'salvar', 'cobranca-mensal']);
  const r = mesclarIndiceSkills(template, cliente, ['abrir', 'salvar']);
  assert.deepEqual(r.preservadas, ['cobranca-mensal']);
  assert.match(r.conteudo, /cobranca-mensal/);
});

test('mesclar: skill nova do template chega ao cliente', () => {
  const template = agents('template', ['abrir', 'salvar', 'ingerir']);
  const cliente = agents('cliente', ['abrir', 'salvar']);
  const r = mesclarIndiceSkills(template, cliente, ['abrir', 'salvar', 'ingerir']);
  assert.match(r.conteudo, /ingerir/);
});

test('mesclar: a prosa fora dos marcadores vem do template', () => {
  const r = mesclarIndiceSkills(agents('template', ['abrir']), agents('cliente', ['abrir']), ['abrir']);
  assert.match(r.conteudo, /# template/);
  assert.match(r.conteudo, /Rodapé template/);
  assert.doesNotMatch(r.conteudo, /cliente/);
});

test('mesclar: linha do cliente entra dentro da tabela, não depois dela', () => {
  const cliente = agents('cliente', ['abrir', 'cobranca-mensal']);
  const r = mesclarIndiceSkills(agents('template', ['abrir']), cliente, ['abrir']);
  const linhas = r.conteudo.split('\n');
  const iCustom = linhas.findIndex(l => l.includes('cobranca-mensal'));
  const iFim = linhas.findIndex(l => l.includes('BASEOS:SKILLS:FIM'));
  assert.ok(iCustom < iFim, 'linha customizada tem que ficar antes do marcador de fim');
  assert.ok(linhas[iCustom - 1].startsWith('|'), 'tem que seguir outra linha de tabela');
});

test('mesclar: skill que o template removeu some do cliente', () => {
  const cliente = agents('cliente', ['abrir', 'obsoleta']);
  const r = mesclarIndiceSkills(agents('template', ['abrir']), cliente, ['abrir', 'obsoleta']);
  assert.doesNotMatch(r.conteudo, /obsoleta/, 'skill do template que saiu não pode ficar órfã');
});

test('mesclar: sem marcador em qualquer lado, recusa em vez de sobrescrever', () => {
  assert.equal(mesclarIndiceSkills(agents('t', ['abrir']), '# cliente sem marcador', ['abrir']), null);
  assert.equal(mesclarIndiceSkills('# template sem marcador', agents('c', ['abrir']), ['abrir']), null);
});

// --- direção do sync ---------------------------------------------------------

test('direcao: do modelo para o cliente é o caminho normal', () => {
  assert.equal(checarDirecaoSync({ role: 'template' }, { role: 'client' }).ok, true);
});

test('direcao: rodar de dentro de um cliente é recusado', () => {
  const r = checarDirecaoSync({ role: 'client' }, { role: 'template' });
  assert.equal(r.ok, false);
  assert.match(r.motivo, /marcada como "client"/);
});

test('direcao: apontar para outra cópia-modelo é recusado', () => {
  const r = checarDirecaoSync({ role: 'template' }, { role: 'template' });
  assert.equal(r.ok, false);
  assert.match(r.motivo, /outra cópia-modelo/);
});

// O caso que mais precisa de sync é o workspace antigo, de antes do manifesto.
// Ele não tem "role", e papel() o leria como template — recusá-lo por isso
// quebraria justamente a atualização que o sync existe para fazer.
test('direcao: cliente antigo, sem o campo role, continua podendo receber sync', () => {
  assert.equal(checarDirecaoSync({ role: 'template' }, {}).ok, true);
  assert.equal(checarDirecaoSync({ role: 'template' }, { nome: 'Acme' }).ok, true);
});

test('direcao: workspace de produto não serve de origem', () => {
  assert.equal(checarDirecaoSync({ role: 'product' }, { role: 'client' }).ok, false);
});

// --- fim de linha ------------------------------------------------------------

const buf = (s) => Buffer.from(s, 'utf8');

test('eol: o mesmo arquivo em CRLF e em LF é o mesmo arquivo', () => {
  assert.equal(mesmoConteudo(buf('---\r\nname: abrir\r\n'), buf('---\nname: abrir\n')), true);
});

test('eol: conteúdo realmente diferente continua diferente', () => {
  assert.equal(mesmoConteudo(buf('name: abrir\r\n'), buf('name: salvar\n')), false);
});

test('eol: arquivo idêntico byte a byte passa sem normalizar', () => {
  assert.equal(mesmoConteudo(buf('igual'), buf('igual')), true);
});

// Normalizar bytes de um PNG trocaria conteúdo legítimo e faria dois arquivos
// diferentes passarem por iguais.
test('eol: binário é comparado byte a byte, sem normalização', () => {
  const a = Buffer.from([0x89, 0x50, 0x00, 0x0d, 0x0a, 0x1a]);
  const b = Buffer.from([0x89, 0x50, 0x00, 0x0a, 0x1a]);
  assert.equal(mesmoConteudo(a, b), false);
  assert.equal(mesmoConteudo(a, Buffer.from(a)), true);
});

test('eol: normalizarEOL não mexe em \r solto nem em texto já em LF', () => {
  assert.equal(normalizarEOL('a\r\nb'), 'a\nb');
  assert.equal(normalizarEOL('a\nb'), 'a\nb');
  assert.equal(normalizarEOL('a\rb'), 'a\rb');
});

// --- índice do CLAUDE.md (chave por comando, prosa do cliente) ----------------

// No CLAUDE.md a linha não cita o SKILL.md, e a prosa é do cliente: ele pode ter
// escrito regras próprias no arquivo e não pode perdê-las num sync.
function claudeMd(prosa, skills) {
  return [
    '# ' + prosa,
    '<!-- BASEOS:SKILLS:INICIO -->',
    ...skills.map(s => '- `/' + s + '` — descricao de ' + s),
    '<!-- BASEOS:SKILLS:FIM -->',
    'rodape ' + prosa,
  ].join('\n');
}

const OPC = { chave: skillDaLinhaBarra, prosa: 'cliente' };

test('claude: skill nova do template entra na lista do cliente', () => {
  const r = mesclarIndiceSkills(
    claudeMd('template', ['abrir', 'promocao']),
    claudeMd('cliente', ['abrir']),
    ['abrir', 'promocao'],
    OPC
  );
  assert.match(r.conteudo, /- `\/promocao`/);
});

test('claude: skill própria do cliente sobrevive', () => {
  const r = mesclarIndiceSkills(
    claudeMd('template', ['abrir']),
    claudeMd('cliente', ['abrir', 'fiado']),
    ['abrir'],
    OPC
  );
  assert.match(r.conteudo, /- `\/fiado`/);
  assert.deepEqual(r.preservadas, ['fiado']);
});

test('claude: a prosa do cliente fora do bloco não é substituída pela do template', () => {
  const r = mesclarIndiceSkills(
    claudeMd('template', ['abrir']),
    claudeMd('cliente', ['abrir', 'fiado']),
    ['abrir'],
    OPC
  );
  assert.match(r.conteudo, /^# cliente/);
  assert.match(r.conteudo, /rodape cliente$/);
  assert.doesNotMatch(r.conteudo, /template/);
});

// O AGENTS.md é documento do produto e continua com a prosa do template — se o
// padrão mudasse junto, o sync passaria a congelar o texto do produto no cliente.
test('claude: o padrão (AGENTS.md) não mudou — prosa continua vindo do template', () => {
  const r = mesclarIndiceSkills(
    agents('template', ['abrir']),
    agents('cliente', ['abrir']),
    ['abrir']
  );
  assert.match(r.conteudo, /template/);
});

test('claude: bloco inserido acompanha o fim de linha do arquivo do cliente', () => {
  const r = mesclarIndiceSkills(
    claudeMd('template', ['abrir', 'promocao']),
    claudeMd('cliente', ['abrir']).replace(/\n/g, '\r\n'),
    ['abrir', 'promocao'],
    OPC
  );
  assert.doesNotMatch(r.conteudo, /[^\r]\n/);
});

// --- campo repositorio -------------------------------------------------------

// Caminho local dá pra conferir com o sistema de arquivos; URL não dá, e tentar
// rede aqui faria o /verificar falhar sem internet — o oposto do que ele existe
// pra fazer. A classificação acontece antes de qualquer acesso a disco.
test('repositorio: campo vazio ou só espaço não é apontamento', () => {
  assert.equal(classificarRepositorio('').tipo, 'vazio');
  assert.equal(classificarRepositorio('   ').tipo, 'vazio');
  assert.equal(classificarRepositorio(undefined).tipo, 'vazio');
  assert.equal(classificarRepositorio(null).tipo, 'vazio');
});

test('repositorio: URL é reconhecida e não vira caminho de disco', () => {
  assert.equal(classificarRepositorio('https://github.com/acme/app').tipo, 'url');
  assert.equal(classificarRepositorio('http://git.interno/acme').tipo, 'url');
  assert.equal(classificarRepositorio('HTTPS://GitHub.com/A/B').tipo, 'url');
});

test('repositorio: caminho local é caminho, no Windows e no resto', () => {
  assert.equal(classificarRepositorio('C:/dev/app').tipo, 'caminho');
  assert.equal(classificarRepositorio('../app-do-cliente').tipo, 'caminho');
  assert.equal(classificarRepositorio('/home/jose/app').tipo, 'caminho');
});

test('repositorio: espaço em volta é aparado antes de classificar', () => {
  const r = classificarRepositorio('  https://github.com/acme/app  ');
  assert.equal(r.tipo, 'url');
  assert.equal(r.valor, 'https://github.com/acme/app');
});

// git@github.com:acme/app.git não é URL http — cai como caminho e o verificador
// vai dizer que não existe. É o comportamento certo: SSH não dá pra conferir
// localmente, e alerta falso é melhor que silêncio sobre repositório errado.
test('repositorio: endereço SSH cai como caminho, de propósito', () => {
  assert.equal(classificarRepositorio('git@github.com:acme/app.git').tipo, 'caminho');
});

// --- plugin ativo ------------------------------------------------------------

// A chave do enabledPlugins inclui o marketplace de onde veio, e o mesmo plugin
// pode chegar por mais de um. Comparar a chave inteira faria o verificar acusar
// ausência num cliente que instalou pelo marketplace do autor.
test('plugin: reconhece independente do marketplace de origem', () => {
  assert.equal(pluginAtivo({ 'superpowers@claude-plugins-official': true }, 'superpowers'), true);
  assert.equal(pluginAtivo({ 'superpowers@superpowers-marketplace': true }, 'superpowers'), true);
});

test('plugin: instalado mas desligado não conta como ativo', () => {
  assert.equal(pluginAtivo({ 'superpowers@claude-plugins-official': false }, 'superpowers'), false);
});

test('plugin: ausência não quebra nem vira falso positivo', () => {
  assert.equal(pluginAtivo(undefined, 'superpowers'), false);
  assert.equal(pluginAtivo(null, 'superpowers'), false);
  assert.equal(pluginAtivo({}, 'superpowers'), false);
  assert.equal(pluginAtivo('nao é objeto', 'superpowers'), false);
});

// "superpowers-lab" não é "superpowers": prefixo parecido não pode passar.
test('plugin: nome parecido não conta', () => {
  assert.equal(pluginAtivo({ 'superpowers-lab@x': true }, 'superpowers'), false);
  assert.equal(pluginAtivo({ 'outro@x': true, 'superpowers@y': true }, 'superpowers'), true);
});

test('manifesto v2: expõe as APIs de capabilities, projetos e registry', () => {
  assert.equal(typeof capacidades, 'function');
  assert.equal(typeof projetos, 'function');
  assert.equal(typeof validarRegistry, 'function');
});

test('capabilities: manifesto v2 aceita marketing e engineering juntas', () => {
  assert.deepEqual(capacidades({ capabilities: ['marketing', 'engineering'] }), {
    ativas: ['marketing', 'engineering'], erros: [], origem: 'capabilities',
  });
});

test('capabilities: profile antigo migra para uma capability', () => {
  assert.deepEqual(capacidades({ profile: 'produto-digital' }).ativas, ['engineering']);
  assert.deepEqual(capacidades({ profile: 'marketing' }).ativas, ['marketing']);
});

test('capabilities: valor desconhecido é erro, não fallback silencioso', () => {
  const result = capacidades({ capabilities: ['engineering', 'vendas'] });
  assert.deepEqual(result.ativas, ['engineering']);
  assert.match(result.erros[0], /vendas/);
});

test('projetos: lista v2 preserva projeto local e comandos em arrays', () => {
  const result = projetos({ projects: [{
    id: 'app', type: 'software', root: 'apps/app', blueprint: 'saas', commands: { test: ['npm', 'test'] },
  }] });
  assert.equal(result.erros.length, 0);
  assert.deepEqual(result.itens[0], {
    id: 'app', type: 'software', root: 'apps/app', blueprint: 'saas', commands: { test: ['npm', 'test'] },
  });
});

test('projetos: repositorio legado vira projeto software', () => {
  const result = projetos({ repositorio: 'C:\\codigo\\app' });
  assert.equal(result.origem, 'repositorio');
  assert.equal(result.itens[0].id, 'produto');
  assert.equal(result.itens[0].root, 'C:\\codigo\\app');
});

test('projetos: ids duplicados e comando string são recusados', () => {
  const result = projetos({ projects: [
    { id: 'app', type: 'software', root: '.', commands: { test: 'npm test' } },
    { id: 'app', type: 'software', root: 'outro' },
  ] });
  assert.equal(result.erros.length, 2);
});

test('registry: cobre exatamente as skills e recusa duplicata', () => {
  const registry = { capabilities: {
    core: { skills: ['abrir'] }, marketing: { skills: ['seo'] }, engineering: { skills: ['tdd'] },
  } };
  assert.equal(validarRegistry(registry, ['abrir', 'seo', 'tdd']).ok, true);
  const duplicado = { capabilities: {
    core: { skills: ['abrir'] }, marketing: { skills: ['abrir'] }, engineering: { skills: [] },
  } };
  assert.equal(validarRegistry(duplicado, ['abrir']).ok, false);
  assert.match(validarRegistry(duplicado, ['abrir']).erros.join(' '), /mais de uma/);
});

test('manifesto v2: migra profile e repositorio sem apagar campos próprios', () => {
  assert.equal(typeof migrarConfigV2, 'function');
  const migrated = migrarConfigV2({
    schemaVersion: 1, profile: 'produto-digital', repositorio: 'apps/app', nomeAgencia: 'Acme',
  });
  assert.equal(migrated.schemaVersion, 2);
  assert.deepEqual(migrated.capabilities, ['engineering']);
  assert.equal(migrated.projects[0].root, 'apps/app');
  assert.equal(migrated.nomeAgencia, 'Acme');
});

test('config strict rejeita JSON inválido preservando leitura permissiva', () => {
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-strict-'));
 fs.writeFileSync(path.join(tmp,'baseos.config.json'),'{bad');
 assert.deepEqual(require('./baseos').lerConfig(tmp),{});
 assert.throws(()=>require('./baseos').lerConfig(tmp,{strict:true}),/config/);
});
test('projetos valida profile, comando vazio e ambiente explícito', () => {
 const parse=p=>require('./baseos').projetos({projects:[{id:'a',root:'.',type:'software',...p}]});
 assert.ok(parse({validation:{profile:'fake'}}).erros.length);
 assert.ok(parse({commands:{test:['']}}).erros.length);
 assert.ok(parse({execution:{env:['BAD=VALUE']}}).erros.length);
 assert.deepEqual(parse({validation:{profile:'frontend'},execution:{env:['BASEOS_BROWSER']}}).itens[0].execution.env,['BASEOS_BROWSER']);
});

test('config strict rejeita tipos de campos e manifesto v2 incompleto', () => {
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-strict-'));
 for(const config of [{schemaVersion:'2'},{role:'wrong'},{schemaVersion:2,projects:[]},{capabilities:null}]){
  fs.writeFileSync(path.join(tmp,'baseos.config.json'),JSON.stringify(config));
  assert.throws(()=>require('./baseos').lerConfig(tmp,{strict:true}),/config/);
 }
});

test('manifesto v3 aceita natureza livre e tipo operacional aberto', () => {
  const result = projetos({ projects: [{
    id: 'jogo-cooperativo',
    type: 'game',
    kind: 'Jogo cooperativo 3D para PC e consoles',
    root: 'projects/jogo-cooperativo',
    commands: { test: ['dotnet', 'test'] },
    validation: { profile: 'custom', requiredGates: ['test'] },
  }] });
  assert.equal(result.erros.length, 0, result.erros.join('\n'));
  assert.equal(result.itens[0].type, 'game');
  assert.equal(result.itens[0].kind, 'Jogo cooperativo 3D para PC e consoles');
});

test('manifesto v3 exige slug no tipo e texto real na natureza quando informada', () => {
  assert.match(projetos({ projects: [{ id: 'a', type: 'Jogo 3D', root: '.' }] }).erros.join(' '), /tipo/);
  assert.match(projetos({ projects: [{ id: 'a', type: 'game', kind: '   ', root: '.' }] }).erros.join(' '), /natureza/);
});

test('migração v3 preserva V2 e acrescenta contrato universal', () => {
  const { migrarConfigV3 } = require('./baseos');
  const migrated = migrarConfigV3({
    schemaVersion: 2,
    role: 'client',
    capabilities: ['engineering'],
    projects: [{ id: 'crm', type: 'software', root: 'apps/crm', commands: {} }],
  });
  assert.equal(migrated.schemaVersion, 3);
  assert.equal(migrated.projects[0].kind, 'software');
});

test('projetos valida o bloco verificacao: formato, audit e chaves desconhecidas', () => {
  const parse = verificacao => projetos({ projects: [{ id: 'a', root: '.', type: 'software', verificacao }] });
  const ok = parse({
    rapida: { lint: ['npm', 'run', 'lint'], 'test:relacionados': ['npm', 'run', 'test:rel'] },
    frente: { lint: ['npm', 'run', 'lint'], build: ['npm', 'run', 'build'] },
    completa: { e2e: ['npm', 'run', 'e2e'] },
    caminhosDeRisco: ['src/pedidos/**'],
  });
  assert.equal(ok.erros.length, 0, ok.erros.join('\n'));
  assert.deepEqual(ok.itens[0].verificacao.rapida.lint, ['npm', 'run', 'lint']);
  assert.equal(projetos({ projects: [{ id: 'a', root: '.', type: 'software' }] }).itens[0].verificacao, undefined);
  for (const ruim of [
    'texto', [], { rapida: [] }, { rapida: {} }, { frente: {} }, { rapida: { lint: 'npm run lint' } },
    { rapida: { lint: [] } }, { rapida: { Lint: ['x'] } }, { rapida: { audit: ['npm', 'audit'] } },
    { frente: { audit: ['npm', 'audit'] } }, { completa: { audit: ['npm', 'audit'] } },
    { caminhosDeRisco: 'src/**' }, { caminhosDeRisco: [''] }, { caminhosDeRisco: [1] }, { atalho: {} },
  ]) {
    assert.ok(parse(ruim).erros.length, `deveria recusar ${JSON.stringify(ruim)}`);
  }
});

test('schema declara o bloco verificacao com as mesmas chaves que o validador aceita', () => {
  const schema = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', 'baseos.schema.json'), 'utf8'));
  const bloco = schema.properties.projects.items.properties.verificacao;
  assert.equal(bloco.additionalProperties, false);
  assert.deepEqual(Object.keys(bloco.properties).sort(), ['caminhosDeRisco', 'completa', 'frente', 'rapida']);
  assert.equal(bloco.properties.rapida.minProperties, 1);
  assert.equal(bloco.properties.frente.minProperties, 1);
  assert.equal(new RegExp(bloco.properties.rapida.propertyNames.pattern).test('audit'), false);
  assert.equal(new RegExp(bloco.properties.rapida.propertyNames.pattern).test('test:relacionados'), true);
});
