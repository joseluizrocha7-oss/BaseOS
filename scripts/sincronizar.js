#!/usr/bin/env node

/**
 * BaseOS — Sincronização de workspace de cliente com o template.
 *
 * Uso (a partir da pasta do template):
 *   npm run sincronizar -- "<caminho>"                            relatório — nada é alterado
 *   npm run sincronizar -- "<caminho>" --aplicar                  aplica, com backup
 *   npm run sincronizar -- "<caminho>" --aplicar --sobrescrever-editados
 *                                        substitui também o que o cliente alterou
 *
 * Por padrão o sync NUNCA sobrescreve arquivo com versão local diferente nem
 * apaga nada: o que existe só no cliente fica, e o que difere recebe a versão
 * do template ao lado, como .baseos-novo, para um humano comparar.
 *
 * Sincroniza: .claude/skills/, .claude/agents/, o núcleo listado em NUCLEO,
 *             o AGENTS.md (mesclado, nunca sobrescrito), a lista de skills dentro
 *             dos marcadores do CLAUDE.md, baseos.config.json, os hooks de
 *             enforcement que faltam no .claude/settings.json e arquivos aditivos
 *             de governança que ainda não existem.
 * Preserva:   skills que só existem no cliente, arquivos extras dentro das skills
 *             padrão e as linhas de skill própria nos índices.
 * Nunca toca: conteúdo existente em _memoria/, identidade/, conteudo/, ads/, seo/, sites/, relatorios/,
 *             reunioes/, saidas/, dados/, tarefas.md, o CLAUDE.md fora do bloco
 *             marcado, e os scripts que não são do BaseOS.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const {
  mesclarIndiceSkills,
  skillDaLinhaBarra,
  lerConfig,
  checarDirecaoSync,
  normalizarEOL,
  mesmoConteudo,
  migrarConfigV3,
} = require('./lib/baseos');
const { mesclarHooks } = require('./lib/hooks');

// Arquivos do BaseOS que vivem fora de .claude/ e podem ser atualizados por
// sobrescrita simples. scripts/ é declarado território do cliente no CLAUDE.md
// e no AGENTS.md, então a pasta nunca é varrida — só os arquivos do produto,
// por nome. O AGENTS.md fica de fora: ele é mesclado, não sobrescrito.
// O .claude/settings.json também: o cliente pode ter liberado permissões
// próprias, e sobrescrever apagaria a decisão dele sem aviso.
// Pastas padrão do workspace. No git elas viajam como .gitkeep, mas o sync copia
// arquivo e não estrutura — e cliente instalado antes de uma pasta existir nunca
// a receberia. Sem specs/ e adrs/, as skills novas gravariam em pasta inexistente.
// Só cria o que falta; pasta com conteúdo nunca é tocada.
const PASTAS = ['specs', 'adrs', 'releases', 'apps', 'projects'];

// Exceção estritamente aditiva à proteção de _memoria/: clientes antigos precisam
// receber a quarentena, mas uma fila existente pertence ao cliente e nunca é
// comparada, sobrescrita nem recebe .baseos-novo.
const ADITIVOS = ['_memoria/pendentes.md', '_memoria/projeto.md', '_memoria/alegacoes.md'];

const NUCLEO = [
  'package.json',
  'GEMINI.md',
  '.claudeignore',
  '.geminiignore',
  '.githooks/pre-commit',
  'scripts/verificar.js',
  'scripts/seguranca.js',
  'scripts/contexto.js',
  'scripts/memoria.js',
  'scripts/projeto.js',
  'scripts/lib/baseos.js',
  'scripts/lib/baseos.test.js',
  'scripts/lib/blueprints.js',
  'scripts/lib/blueprints.test.js',
  'scripts/lib/governance.js',
  'scripts/lib/governance.test.js',
  'scripts/lib/engineering.js',
  'scripts/lib/engineering.test.js',
  'scripts/lib/hooks.js',
  'scripts/lib/hooks.test.js',
  'scripts/hooks/proteger-quarentena.js',
  'scripts/hooks/checkpoint-publicacao.js',
  'scripts/hooks/proteger-apagar.js',
  'scripts/lib/apagar.js',
  'scripts/lib/apagar.test.js',
  'templates/referencias/seo-tecnico.md',
  'templates/referencias/seo/LEIA-ME.md',
  'templates/referencias/seo/alegacoes-seo.md',
  'templates/referencias/seo/ferramentas.md',
  'templates/referencias/seo/fundamentos-google.md',
  'scripts/hooks/portao-frente.js',
  'scripts/lib/portao-frente.js',
  'scripts/lib/portao-frente.test.js',
  'scripts/engenharia.js',
  'scripts/engenharia.test.js',
  'baseos.schema.json',
  'baseos.registry.json',
  'templates/project-blueprints/registry.json',
  'templates/project-blueprints/base.md',
  'templates/project-blueprints/generic.md',
  'templates/project-blueprints/site.md',
  'templates/project-blueprints/landing-page.md',
  'templates/project-blueprints/saas.md',
  'templates/project-blueprints/erp.md',
  'templates/project-blueprints/automation.md',
];

const template = path.resolve(__dirname, '..');
const aplicar = process.argv.includes('--aplicar');
// Arquivo que o cliente alterou não é sobrescrito por padrão. Não há como
// distinguir "o cliente editou" de "o template avançou" — os dois aparecem como
// diferença — então o lado seguro é não decidir sozinho: a versão nova é gravada
// ao lado como .baseos-novo e um humano compara.
const sobrescrever = process.argv.includes('--sobrescrever-editados');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const alvo = args[0] ? path.resolve(args[0]) : null;

function erro(msg) {
  console.error('\n[ERRO] ' + msg + '\n');
  process.exit(1);
}

// Opção escrita errada era engolida em silêncio e o valor dela caía como se
// fosse o caminho do cliente — que é como se troca a direção do sync sem notar.
const FLAGS = ['--aplicar', '--sobrescrever-editados'];
const invalidas = process.argv.slice(2).filter((a) => a.startsWith('--') && !FLAGS.includes(a));
if (invalidas.length) {
  erro(
    'Opção que não existe: ' + invalidas.join(', ') + '\n' +
      'Uso: npm run sincronizar -- "<caminho do cliente>" [--aplicar] [--sobrescrever-editados]'
  );
}

if (!alvo) {
  erro('Informe o caminho do workspace do cliente.\nUso: npm run sincronizar -- "<caminho>" [--aplicar]');
}
if (!fs.existsSync(alvo)) erro('Pasta não encontrada: ' + alvo);
if (path.relative(template, alvo) === '') erro('O alvo é o próprio template.');
if (
  !fs.existsSync(path.join(alvo, '_memoria')) &&
  !fs.existsSync(path.join(alvo, '.claude', 'skills'))
) {
  erro('O alvo não parece um workspace BaseOS (sem _memoria/ nem .claude/skills/): ' + alvo);
}

const direcao = checarDirecaoSync(lerConfig(template), lerConfig(alvo));
if (!direcao.ok) erro(direcao.motivo);

// ---------- helpers ----------

function arquivos(dir) {
  const out = [];
  (function walk(d, rel) {
    for (const nome of fs.readdirSync(d)) {
      const abs = path.join(d, nome);
      const r = rel ? rel + '/' + nome : nome;
      if (fs.statSync(abs).isDirectory()) walk(abs, r);
      else out.push(r);
    }
  })(dir, '');
  return out;
}

function iguais(a, b) {
  return mesmoConteudo(fs.readFileSync(a), fs.readFileSync(b));
}

// Compara uma área (skills ou agents) do template contra o cliente.
// Devolve arquivos novos, alterados e os extras que só o cliente tem.
function planoArea(rel) {
  const src = path.join(template, rel);
  const dst = path.join(alvo, rel);
  const plano = { novos: [], alterados: [], emDia: 0, extras: [] };
  if (!fs.existsSync(src)) return plano;

  for (const f of arquivos(src)) {
    const destino = path.join(dst, f);
    if (!fs.existsSync(destino)) plano.novos.push(f);
    else if (!iguais(path.join(src, f), destino)) plano.alterados.push(f);
    else plano.emDia++;
  }
  if (fs.existsSync(dst)) {
    const doTemplate = new Set(arquivos(src));
    plano.extras = arquivos(dst).filter((f) => !doTemplate.has(f));
  }
  return plano;
}

// Agrupa caminhos de arquivo pelo primeiro segmento (nome da skill)
function porSkill(lista) {
  return [...new Set(lista.map((f) => f.split('/')[0]))].sort();
}

// ---------- montar o plano ----------

const skills = planoArea('.claude/skills');
const agents = planoArea('.claude/agents');
const configAlvo = path.join(alvo, 'baseos.config.json');
const configExiste = fs.existsSync(configAlvo);

// Núcleo: o que falta e o que está desatualizado no cliente.
const nucleo = NUCLEO.filter(rel => fs.existsSync(path.join(template, rel)))
  .map(rel => {
    const destino = path.join(alvo, rel);
    if (!fs.existsSync(destino)) return { rel, estado: 'novo' };
    if (!iguais(path.join(template, rel), destino)) return { rel, estado: 'alterado' };
    return { rel, estado: 'em-dia' };
  })
  .filter(a => a.estado !== 'em-dia');

const aditivos = ADITIVOS.filter(rel =>
  fs.existsSync(path.join(template, rel)) && !fs.existsSync(path.join(alvo, rel))
);

// AGENTS.md é mesclado: o índice de skills do cliente pode ter linhas que só
// ele tem, registradas pelo /mapear-rotinas. Sobrescrever apagaria as skills
// próprias dele e faria o /verificar dele acusar índice divergente.
function planoAgents() {
  const origem = path.join(template, 'AGENTS.md');
  const destino = path.join(alvo, 'AGENTS.md');
  if (!fs.existsSync(origem)) return { acao: 'nada' };
  if (!fs.existsSync(destino)) return { acao: 'criar' };
  if (iguais(origem, destino)) return { acao: 'nada' };

  const merge = mesclarIndiceSkills(
    fs.readFileSync(origem, 'utf8'),
    fs.readFileSync(destino, 'utf8'),
    arquivos(path.join(template, '.claude/skills')).map(f => f.split('/')[0])
  );
  if (merge === null) return { acao: 'manual' };
  // Comparar com o resultado do merge, não com o arquivo do template: um cliente
  // com skill própria nunca fica byte-idêntico ao template, e sem isso o
  // relatório proporia a mesma mesclagem para sempre.
  const atual = fs.readFileSync(destino, 'utf8');
  if (normalizarEOL(merge.conteudo) === normalizarEOL(atual)) return { acao: 'nada' };

  // O merge protege as linhas do índice, mas o texto fora dos marcadores vem
  // inteiro do template. Se o cliente escreveu algo ali, sobrescrever apaga.
  const semIndice = (txt) => txt.replace(
    /<!--\s*BASEOS:SKILLS:INICIO\s*-->[\s\S]*?<!--\s*BASEOS:SKILLS:FIM\s*-->/, '@@'
  );
  const prosaDivergente =
    normalizarEOL(semIndice(atual)) !== normalizarEOL(semIndice(fs.readFileSync(origem, 'utf8')));

  // Prosa divergente segurava o arquivo inteiro — e junto ia o índice, deixando o
  // cliente com skill instalada e fora da lista, que é exatamente o que faz o
  // /verificar dele sair com código 1. Entregar melhoria não pode quebrar o cliente.
  // Então a prosa continua segura para conferência humana, mas o índice vai assim
  // mesmo: só o miolo entre os marcadores, com a prosa do cliente intacta.
  const soIndice = prosaDivergente
    ? mesclarIndiceSkills(
        fs.readFileSync(origem, 'utf8'),
        atual,
        arquivos(path.join(template, '.claude/skills')).map(f => f.split('/')[0]),
        { prosa: 'cliente' }
      )
    : null;

  return {
    acao: 'mesclar',
    conteudo: merge.conteudo,
    preservadas: [...new Set(merge.preservadas)],
    prosaDivergente,
    // Aplicado no lugar do merge completo quando a prosa diverge e não há
    // --sobrescrever-editados. null quando não é o caso.
    conteudoSoIndice: soIndice && normalizarEOL(soIndice.conteudo) !== normalizarEOL(atual)
      ? soIndice.conteudo
      : null,
  };
}

// O CLAUDE.md é do cliente e continua fora do escopo — com uma exceção: o bloco
// marcado, que é a lista de skills e existe exatamente para ser mantido por
// máquina. Sem essa exceção, toda skill nova entregue pelo sync deixava o
// /verificar do cliente acusando "skill instalada que não aparece na lista" e
// saindo com código 1 — ou seja, entregar melhoria quebrava o cliente.
// Fora dos marcadores nada é tocado, então regra própria que ele tenha escrito
// no arquivo continua onde está.
function planoClaude() {
  const origem = path.join(template, 'CLAUDE.md');
  const destino = path.join(alvo, 'CLAUDE.md');
  if (!fs.existsSync(origem) || !fs.existsSync(destino)) return { acao: 'nada' };

  const merge = mesclarIndiceSkills(
    fs.readFileSync(origem, 'utf8'),
    fs.readFileSync(destino, 'utf8'),
    arquivos(path.join(template, '.claude/skills')).map(f => f.split('/')[0]),
    { chave: skillDaLinhaBarra, prosa: 'cliente' }
  );
  if (merge === null) return { acao: 'manual' };

  const atual = fs.readFileSync(destino, 'utf8');
  if (normalizarEOL(merge.conteudo) === normalizarEOL(atual)) return { acao: 'nada' };

  return {
    acao: 'mesclar',
    conteudo: merge.conteudo,
    preservadas: [...new Set(merge.preservadas)],
  };
}

// .claude/settings.json é do cliente (permissões liberadas ou travadas por ele).
// Exceção estreita, como a do CLAUDE.md: só entram as entradas de hook do produto
// que faltam (ADR 0006). JSON inválido no cliente fica intocado e vira aviso.
function planoSettings() {
  const origem = path.join(template, '.claude', 'settings.json');
  const destino = path.join(alvo, '.claude', 'settings.json');
  if (!fs.existsSync(origem)) return { acao: 'nada' };
  let doTemplate;
  let doCliente = {};
  try { doTemplate = JSON.parse(fs.readFileSync(origem, 'utf8')); } catch (e) { return { acao: 'nada' }; }
  if (fs.existsSync(destino)) {
    try { doCliente = JSON.parse(fs.readFileSync(destino, 'utf8')); } catch (e) { return { acao: 'invalido' }; }
  }
  const { settings, adicionados, conflito } = mesclarHooks(doTemplate, doCliente);
  if (conflito) return { acao: 'conflito' };
  if (!adicionados.length) return { acao: 'nada' };
  return { acao: 'mesclar', conteudo: JSON.stringify(settings, null, 2) + '\n', adicionados };
}

const planoDoAgents = planoAgents();
const planoDoSettings = planoSettings();
const planoDoClaude = planoClaude();

let versaoTemplate = '';
try {
  versaoTemplate = JSON.parse(
    fs.readFileSync(path.join(template, 'baseos.config.json'), 'utf8')
  ).versaoBaseOS || '';
} catch (e) { /* sem versão, segue sem ela */ }

let sujo = false;
try {
  sujo = execSync('git -C "' + alvo + '" status --porcelain', { stdio: ['pipe', 'pipe', 'ignore'] })
    .toString().trim().length > 0;
} catch (e) { /* alvo sem git — sem aviso de árvore suja */ }

// ---------- relatório ----------

console.log('\n======================================================');
console.log('BaseOS — Sincronização de workspace' + (versaoTemplate ? ' (template v' + versaoTemplate + ')' : ''));
console.log('Alvo: ' + alvo);
console.log('Modo: ' + (aplicar ? 'APLICAR (com backup)' : 'RELATÓRIO — nada será alterado'));
console.log('======================================================\n');

const addSkills = porSkill(skills.novos);
const updSkills = porSkill(skills.alterados);
const customSkills = porSkill(skills.extras).filter(
  (s) => !fs.existsSync(path.join(template, '.claude/skills', s))
);

console.log('Skills padrão');
console.log('  + adicionar   ' + (addSkills.join(', ') || 'nenhuma'));
console.log('  ~ atualizar   ' + (updSkills.join(', ') || 'nenhuma'));
console.log('  * preservadas (só do cliente): ' + (customSkills.join(', ') || 'nenhuma'));

console.log('\nAgentes');
console.log('  + adicionar   ' + (agents.novos.join(', ') || 'nenhum'));
console.log('  ~ atualizar   ' + (agents.alterados.join(', ') || 'nenhum'));

console.log('\nNúcleo do BaseOS');
const nucleoNovos = nucleo.filter(a => a.estado === 'novo').map(a => a.rel);
const nucleoAlterados = nucleo.filter(a => a.estado === 'alterado').map(a => a.rel);
console.log('  + adicionar   ' + (nucleoNovos.join(', ') || 'nenhum'));
console.log('  ~ atualizar   ' + (nucleoAlterados.join(', ') || 'nenhum'));

console.log('\nGovernança aditiva');
console.log('  + criar se ausente ' + (aditivos.join(', ') || 'nenhum'));
console.log('  = arquivos existentes são sempre preservados');

console.log('\nAGENTS.md');
if (planoDoAgents.acao === 'nada') {
  console.log('  = já está em dia');
} else if (planoDoAgents.acao === 'criar') {
  console.log('  + criar a partir do template');
} else if (planoDoAgents.acao === 'manual') {
  console.log('  ! não dá pra mesclar com segurança: falta o bloco');
  console.log('    <!-- BASEOS:SKILLS:INICIO/FIM --> em um dos dois arquivos.');
  console.log('    Este arquivo fica intocado — resolva à mão.');
} else {
  console.log('  ~ mesclar (texto do template + skills próprias do cliente)');
  console.log('    preservadas: ' + (planoDoAgents.preservadas.join(', ') || 'nenhuma skill própria'));
}

console.log('\nCLAUDE.md');
if (planoDoClaude.acao === 'nada') {
  console.log('  = lista de skills já está em dia');
} else if (planoDoClaude.acao === 'manual') {
  console.log('  ! sem o bloco <!-- BASEOS:SKILLS:INICIO/FIM --> — intocado');
} else {
  console.log('  ~ atualizar só a lista de skills (o resto do arquivo é do cliente)');
}

console.log('\n.claude/settings.json');
if (planoDoSettings.acao === 'mesclar') {
  console.log('  + acrescentar ' + planoDoSettings.adicionados.length + ' hook(s) de enforcement — permissões do cliente intocadas');
} else if (planoDoSettings.acao === 'invalido') {
  console.log('  ! JSON inválido no cliente — intocado; hooks de enforcement não instalados');
} else if (planoDoSettings.acao === 'conflito') {
  console.log('  ! bloco "hooks" fora do formato esperado — intocado; acrescente os hooks do');
  console.log('    template à mão (.claude/settings.json do template, ADR 0006)');
} else {
  console.log('  = hooks de enforcement já presentes');
}

console.log('\nConfig');
console.log(configExiste
  ? '  = baseos.config.json existe — conteúdo mantido' + (aplicar && versaoTemplate ? ', versaoBaseOS vira ' + versaoTemplate : '')
  : '  + criar baseos.config.json a partir do template');

console.log('\nFora do escopo (nunca tocados): conteúdo existente em _memoria/, identidade/, conteudo/, ads/, seo/,');
console.log('sites/, relatorios/, reunioes/, saidas/, dados/, tarefas.md, o CLAUDE.md fora');
console.log('da lista de skills, .claude/settings.json fora do bloco de hooks e os scripts que não são do BaseOS.');

const editados = [
  ...updSkills.map((s) => 'skill ' + s),
  ...nucleoAlterados,
  ...(planoDoAgents.prosaDivergente ? ['AGENTS.md (texto fora do índice)'] : []),
];

if (editados.length) {
  console.log('\n' + '-'.repeat(54));
  if (sobrescrever) {
    console.log('SOBRESCREVER EDITADOS ligado. Estes têm versão local diferente e');
    console.log('vão ser substituídos pela do template (a atual vai pro backup):');
  } else {
    console.log('Estes têm versão local diferente da do template e NÃO vão ser tocados:');
  }
  editados.forEach((e) => console.log('  · ' + e));
  if (!sobrescrever) {
    console.log('\nNão dá pra saber se a diferença é edição do cliente ou avanço do');
    console.log('template, então o script não decide sozinho. A versão nova é gravada');
    console.log('ao lado como <arquivo>.baseos-novo — compare e resolva à mão.');
    console.log('Para substituir mesmo assim: acrescente --sobrescrever-editados');
  }
  console.log('-'.repeat(54));
}
if (sujo) {
  console.log('\nAtenção: o alvo tem alterações não commitadas. Recomendado commitar antes de aplicar.');
}

const nadaAFazer =
  !skills.novos.length && !skills.alterados.length &&
  !agents.novos.length && !agents.alterados.length &&
  !nucleo.length && !aditivos.length && ['nada', 'manual'].includes(planoDoAgents.acao) && configExiste &&
  planoDoSettings.acao !== 'mesclar';

if (nadaAFazer) {
  console.log('\nWorkspace já está em dia com o template. Nada a fazer.\n');
  process.exit(0);
}

if (!aplicar) {
  console.log('\nPara aplicar: npm run sincronizar -- "' + alvo + '" --aplicar\n');
  process.exit(0);
}

// ---------- aplicar ----------

const carimbo = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
const backup = path.join(alvo, '.baseos-backup', 'sync-' + carimbo);
const claudeAlvo = path.join(alvo, '.claude');

// O backup precisa cobrir tudo que vai ser escrito. Enquanto o sync mexia só em
// .claude/, copiar essa pasta bastava; agora que ele toca arquivos da raiz, a
// promessa de "pra reverter, restaure o backup" só é verdadeira se eles entrarem.
if (fs.existsSync(claudeAlvo)) {
  fs.cpSync(claudeAlvo, path.join(backup, '.claude'), { recursive: true });
}

function guardar(rel) {
  const origem = path.join(alvo, rel);
  if (!fs.existsSync(origem)) return;
  const destino = path.join(backup, rel);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(origem, destino);
}

nucleo.forEach(a => guardar(a.rel));
if (['mesclar', 'criar'].includes(planoDoAgents.acao)) guardar('AGENTS.md');
if (planoDoClaude.acao === 'mesclar') guardar('CLAUDE.md');
if (planoDoSettings.acao === 'mesclar') guardar('.claude/settings.json');
guardar('baseos.config.json');
console.log('\nBackup criado: ' + backup);

let copiados = 0;
let adiados = 0;

// Arquivo novo no cliente entra direto: não há nada para perder. Arquivo que já
// existe e difere só é substituído com --sobrescrever-editados; senão a versão
// do template fica ao lado, como .baseos-novo.
function escrever(destino, conteudo, jaExistiaDiferente) {
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  if (jaExistiaDiferente && !sobrescrever) {
    fs.writeFileSync(destino + '.baseos-novo', conteudo);
    adiados++;
    return;
  }
  fs.writeFileSync(destino, conteudo);
  copiados++;
}

for (const [rel, plano] of [['.claude/skills', skills], ['.claude/agents', agents]]) {
  for (const f of plano.novos) {
    escrever(path.join(alvo, rel, f), fs.readFileSync(path.join(template, rel, f)), false);
  }
  for (const f of plano.alterados) {
    escrever(path.join(alvo, rel, f), fs.readFileSync(path.join(template, rel, f)), true);
  }
}

for (const { rel, estado } of nucleo) {
  escrever(path.join(alvo, rel), fs.readFileSync(path.join(template, rel)), estado === 'alterado');
}

for (const rel of aditivos) {
  // O plano só inclui caminho ausente. Não usar escrever() com estado alterado:
  // esta área não admite sobrescrita nem arquivo paralelo.
  const destination = path.join(alvo, rel);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(template, rel), destination);
  copiados++;
}

const pastasCriadas = PASTAS.filter(p => !fs.existsSync(path.join(alvo, p)));
for (const p of pastasCriadas) {
  fs.mkdirSync(path.join(alvo, p), { recursive: true });
  fs.writeFileSync(path.join(alvo, p, '.gitkeep'), '');
}
if (pastasCriadas.length) {
  console.log('Pastas criadas: ' + pastasCriadas.join(', ') + '.');
}

if (planoDoAgents.acao === 'criar') {
  escrever(path.join(alvo, 'AGENTS.md'), fs.readFileSync(path.join(template, 'AGENTS.md')), false);
} else if (planoDoAgents.acao === 'mesclar') {
  escrever(path.join(alvo, 'AGENTS.md'), planoDoAgents.conteudo, planoDoAgents.prosaDivergente);
  if (planoDoAgents.preservadas.length && !(planoDoAgents.prosaDivergente && !sobrescrever)) {
    console.log('AGENTS.md mesclado — skills próprias mantidas: ' + planoDoAgents.preservadas.join(', '));
  }
  // A prosa ficou no .baseos-novo para conferência, mas o índice não pode ficar
  // velho: skill instalada fora da lista faz o /verificar do cliente sair com 1.
  if (planoDoAgents.prosaDivergente && !sobrescrever && planoDoAgents.conteudoSoIndice) {
    fs.writeFileSync(path.join(alvo, 'AGENTS.md'), planoDoAgents.conteudoSoIndice);
    console.log('AGENTS.md: lista de skills atualizada mesmo assim — o texto novo do');
    console.log('  template ficou ao lado, em AGENTS.md.baseos-novo, para você comparar.');
  }
}

if (planoDoClaude.acao === 'mesclar') {
  // Sem terceiro argumento "editado": aqui só o miolo marcado muda, e o texto
  // do cliente sai intacto por construção — não há edição dele a preservar.
  escrever(path.join(alvo, 'CLAUDE.md'), planoDoClaude.conteudo, false);
  console.log('CLAUDE.md: lista de skills atualizada — o resto do arquivo ficou como estava.');
}

if (planoDoSettings.acao === 'mesclar') {
  // Sem .baseos-novo: a mescla só acrescenta, e o que o cliente tinha sai intacto.
  escrever(path.join(alvo, '.claude', 'settings.json'), planoDoSettings.conteudo, false);
  console.log('.claude/settings.json: hooks de enforcement acrescentados — permissões do cliente intocadas.');
}

if (!configExiste) {
  const cfg = JSON.parse(fs.readFileSync(path.join(template, 'baseos.config.json'), 'utf8'));
  cfg.role = 'client';
  fs.writeFileSync(configAlvo, JSON.stringify(cfg, null, 2) + '\n');
  console.log('baseos.config.json criado — revisar os campos da agência.');
} else {
  try {
    let cfg = JSON.parse(fs.readFileSync(configAlvo, 'utf8'));
    cfg = migrarConfigV3(cfg);
    if (versaoTemplate) cfg.versaoBaseOS = versaoTemplate;
    // Workspace criado antes do manifesto não tem "role", e o pre-commit novo
    // trata a ausência como template — ou seja, passaria a bloquear os commits
    // de memória deste cliente. O alvo do sync é sempre um workspace de cliente
    // (o script recusa rodar sobre o próprio template), então marcar é seguro.
    if (!cfg.role) {
      cfg.role = 'client';
      console.log('baseos.config.json: marcado como workspace de cliente (role=client).');
    }
    fs.writeFileSync(configAlvo, JSON.stringify(cfg, null, 2) + '\n');
  } catch (e) {
    console.log('Aviso: baseos.config.json do alvo não é JSON válido — não foi atualizado.');
  }
}

console.log('\n' + copiados + ' arquivo(s) sincronizado(s).');
if (adiados) {
  console.log(adiados + ' com versão local diferente: NÃO foram tocados. A versão do');
  console.log('template está ao lado, com final .baseos-novo — compare e resolva.');
  console.log('Achando que a sua não importa: rode de novo com --sobrescrever-editados.');
}
console.log('Skills customizadas do cliente: intocadas.');
console.log('Pra reverter: copiar de volta o conteúdo de ' + backup);
console.log('Depois de conferir, o backup pode ser apagado e o resultado commitado no repo do cliente.\n');
