#!/usr/bin/env node

/**
 * BaseOS — Sincronização de workspace de cliente com o template.
 *
 * Uso (a partir da pasta do template):
 *   npm run sincronizar -- "<caminho do workspace>"             relatório — nada é alterado
 *   npm run sincronizar -- "<caminho do workspace>" --aplicar   aplica, com backup de .claude/
 *
 * Sincroniza: .claude/skills/ (as skills padrão do template), .claude/agents/
 *             e baseos.config.json (este só quando ausente no cliente).
 * Preserva:   skills que só existem no cliente e arquivos extras dentro das skills padrão.
 * Nunca toca: _memoria/, identidade/, conteudo/, ads/, seo/, sites/, relatorios/,
 *             reunioes/, saidas/, dados/, scripts/, CLAUDE.md, tarefas.md.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const template = path.resolve(__dirname, '..');
const aplicar = process.argv.includes('--aplicar');
const args = process.argv.slice(2).filter((a) => a !== '--aplicar');
const alvo = args[0] ? path.resolve(args[0]) : null;

function erro(msg) {
  console.error('\n[ERRO] ' + msg + '\n');
  process.exit(1);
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
  return fs.readFileSync(a).equals(fs.readFileSync(b));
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

console.log('\nConfig');
console.log(configExiste
  ? '  = baseos.config.json existe — conteúdo mantido' + (aplicar && versaoTemplate ? ', versaoBaseOS vira ' + versaoTemplate : '')
  : '  + criar baseos.config.json a partir do template');

console.log('\nFora do escopo (nunca tocados): _memoria/, identidade/, conteudo/, ads/, seo/,');
console.log('sites/, relatorios/, reunioes/, saidas/, dados/, scripts/, CLAUDE.md, tarefas.md');

if (updSkills.length) {
  console.log('\nAtenção: skills marcadas com ~ têm versão local diferente da do template.');
  console.log('A versão do cliente vai pro backup antes de ser sobrescrita.');
}
if (sujo) {
  console.log('\nAtenção: o alvo tem alterações não commitadas. Recomendado commitar antes de aplicar.');
}

const nadaAFazer =
  !skills.novos.length && !skills.alterados.length &&
  !agents.novos.length && !agents.alterados.length && configExiste;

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

if (fs.existsSync(claudeAlvo)) {
  fs.cpSync(claudeAlvo, path.join(backup, '.claude'), { recursive: true });
  console.log('\nBackup criado: ' + path.join(backup, '.claude'));
}

let copiados = 0;
for (const [rel, plano] of [['.claude/skills', skills], ['.claude/agents', agents]]) {
  for (const f of [...plano.novos, ...plano.alterados]) {
    const origem = path.join(template, rel, f);
    const destino = path.join(alvo, rel, f);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.copyFileSync(origem, destino);
    copiados++;
  }
}

if (!configExiste) {
  fs.copyFileSync(path.join(template, 'baseos.config.json'), configAlvo);
  console.log('baseos.config.json criado — revisar os campos da agência.');
} else if (versaoTemplate) {
  try {
    const cfg = JSON.parse(fs.readFileSync(configAlvo, 'utf8'));
    cfg.versaoBaseOS = versaoTemplate;
    fs.writeFileSync(configAlvo, JSON.stringify(cfg, null, 2) + '\n');
  } catch (e) {
    console.log('Aviso: baseos.config.json do alvo não é JSON válido — versão não atualizada.');
  }
}

console.log('\n' + copiados + ' arquivo(s) sincronizado(s).');
console.log('Skills customizadas do cliente: intocadas.');
console.log('Pra reverter: restaurar .claude/ a partir de ' + backup);
console.log('Depois de conferir, o backup pode ser apagado e o resultado commitado no repo do cliente.\n');
