#!/usr/bin/env node

/**
 * BaseOS — Verificação de integridade do workspace.
 *
 * Uso:
 *   npm run verificar              alerta quebra integridade (exit 1); memória vazia só avisa
 *   npm run verificar -- --estrito memória vazia também falha — usar em workspace de cliente
 *
 * Dois níveis, de propósito: num template recém-clonado a memória em branco é o estado
 * correto, e um exit code que é sempre 1 vira ruído que ninguém lê. ALERTA é integridade
 * quebrada; PENDENTE é campo que ainda falta preencher.
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const estrito = process.argv.includes('--estrito');

let alertas = 0;
let pendencias = 0;

function registrar(nivel, msg) {
  if (nivel === 'ALERTA') alertas++;
  else pendencias++;
  console.log(`  [${nivel}] ${msg}`);
}

function ok(msg) {
  console.log(`  [OK] ${msg}`);
}

function ler(relPath) {
  const full = path.join(rootDir, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
}

// Uma linha é "estrutura do template" (não conteúdo real) se, depois de remover
// título, citação, marcador de lista, rótulo em negrito e exemplo em itálico, não
// sobra nada. Cobre "**Nome:**" solto e "- **Site:** *(ex: ...)*".
// Comentário HTML e bloco de código cercado são instrução pra quem preenche —
// sem descartar os dois, o modelo de entrada do decisoes.md conta como preenchido.
function hasRealContent(content) {
  const semComentarios = content
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^```[\s\S]*?^```/gm, '');

  return semComentarios.split('\n').some(rawLine => {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#') || line.startsWith('>')) return false;
    if (line.startsWith('|')) return false; // linha de tabela vazia é esqueleto
    const stripped = line
      .replace(/^-\s*/, '')
      .replace(/\*\*[^*]+:\*\*/g, '')
      .replace(/\*\([^)]*\)\*/g, '')
      .replace(/[|:\-\s]/g, '')
      .trim();
    return stripped !== '';
  });
}

// nivelSeVazio permite marcar um arquivo cujo estado vazio é legítimo: o
// _memoria/decisoes.md nasce em branco por decisão do /instalar e só cresce
// quando o /reuniao registra a primeira decisão. Cobrá-lo faria uma instalação
// correta falhar no --estrito.
function checkFile(relPath, label, nivelSeVazio = 'PENDENTE') {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    registrar('ALERTA', `${label} (${relPath}) não encontrado.`);
    return;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (fullPath.endsWith('.json')) {
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (err) {
      registrar('ALERTA', `${label} (${relPath}) tem JSON inválido: ${err.message}`);
      return;
    }
    if (relPath === 'baseos.config.json') {
      const placeholders = [
        ['nomeAgencia', 'Sua Agência / Estúdio Digital'],
        ['suporteEmail', 'contato@suaagencia.com'],
        ['repositorioTemplate', 'https://github.com/seu-usuario/BaseOS'],
      ];
      const naoConfigurado = placeholders.filter(([campo, valor]) => parsed[campo] === valor);
      if (naoConfigurado.length > 0) {
        registrar('PENDENTE', `${label} (${relPath}) ainda com valor(es) padrão: ${naoConfigurado.map(([campo]) => campo).join(', ')}.`);
        return;
      }
    }
    ok(`${label} (${relPath})`);
    return;
  }
  if (hasRealContent(content)) {
    ok(`${label} (${relPath})`);
  } else if (nivelSeVazio === 'INFO') {
    console.log(`  [INFO] ${label} (${relPath}) ainda sem registros — estado válido.`);
  } else {
    registrar(nivelSeVazio, `${label} (${relPath}) ainda é só o template — nenhum campo preenchido.`);
  }
}

// ---------- índice de skills ----------

function skillsInstaladas() {
  const dir = path.join(rootDir, '.claude', 'skills');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(n => fs.statSync(path.join(dir, n)).isDirectory())
    .sort();
}

// Conteúdo entre <!-- BASEOS:SKILLS:INICIO --> e <!-- BASEOS:SKILLS:FIM -->.
// Sem o marcador, uma menção solta a /seo na prosa contaria como cobertura.
function blocoMarcado(relPath) {
  const content = ler(relPath);
  if (content === null) return undefined;
  const m = content.match(/<!--\s*BASEOS:SKILLS:INICIO\s*-->([\s\S]*?)<!--\s*BASEOS:SKILLS:FIM\s*-->/);
  return m ? m[1] : null;
}

function checarIndice(relPath, padrao, nivel) {
  const bloco = blocoMarcado(relPath);
  if (bloco === undefined) {
    registrar('ALERTA', `${relPath} não encontrado.`);
    return;
  }
  if (bloco === null) {
    registrar(nivel, `${relPath} sem o bloco <!-- BASEOS:SKILLS:INICIO/FIM -->.`);
    return;
  }
  const citadas = new Set([...bloco.matchAll(padrao)].map(m => m[1]));
  const reais = skillsInstaladas();
  const faltando = reais.filter(s => !citadas.has(s));
  const fantasmas = [...citadas].filter(s => !reais.includes(s));
  if (faltando.length) registrar(nivel, `${relPath}: skill(s) fora do índice: ${faltando.join(', ')}`);
  if (fantasmas.length) registrar(nivel, `${relPath}: skill(s) citada(s) que não existem: ${fantasmas.join(', ')}`);
  if (!faltando.length && !fantasmas.length) ok(`${relPath} — índice cobre as ${reais.length} skills.`);
}

function checarSkills() {
  const skills = skillsInstaladas();
  if (skills.length === 0) {
    registrar('ALERTA', '.claude/skills/ está vazio ou não existe.');
    return;
  }
  let quebradas = 0;
  for (const nome of skills) {
    const rel = `.claude/skills/${nome}/SKILL.md`;
    const content = ler(rel);
    if (content === null) {
      registrar('ALERTA', `${rel} não encontrado — a pasta existe sem o procedimento.`);
      quebradas++;
      continue;
    }
    const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) {
      registrar('ALERTA', `${rel} sem frontmatter delimitado por ---.`);
      quebradas++;
      continue;
    }
    const nomeDeclarado = (fm[1].match(/^name:\s*(\S+)/m) || [])[1];
    if (nomeDeclarado !== nome) {
      registrar('ALERTA', `${rel}: name "${nomeDeclarado || '(ausente)'}" difere do nome da pasta "${nome}".`);
      quebradas++;
    }
    // description aceita valor na mesma linha ou bloco dobrado (>) nas linhas seguintes
    const desc = fm[1].match(/^description:\s*(>[-+]?)?[ \t]*(.*)$([\s\S]*)/m);
    const temTexto = desc && (desc[2].trim() !== '' || /^\s+\S/m.test(desc[3] || ''));
    if (!temTexto) {
      registrar('ALERTA', `${rel}: description vazia — a skill fica invisível pros agentes.`);
      quebradas++;
    }
  }
  if (quebradas === 0) ok(`${skills.length} skills com frontmatter válido.`);
}

// ---------- versão ----------

function checarVersao() {
  let config, pkg;
  try {
    config = JSON.parse(ler('baseos.config.json'));
    pkg = JSON.parse(ler('package.json'));
  } catch (err) {
    registrar('ALERTA', `não foi possível comparar versões: ${err.message}`);
    return;
  }
  const versao = config.versaoBaseOS;
  if (!versao) {
    registrar('ALERTA', 'baseos.config.json sem versaoBaseOS.');
    return;
  }
  if (pkg.version !== versao) {
    registrar('ALERTA', `versão divergente: baseos.config.json=${versao}, package.json=${pkg.version}.`);
    return;
  }
  const manual = ler('manual.html');
  if (manual === null) {
    registrar('ALERTA', 'manual.html não encontrado.');
    return;
  }
  if (!manual.includes(`v${versao}`)) {
    registrar('ALERTA', `manual.html não cita a versão atual (v${versao}).`);
    return;
  }
  ok(`versão ${versao} consistente em config, package.json e manual.html.`);
}

// ---------- contexto por agente e higiene ----------

function checarContextoDeAgentes() {
  for (const arq of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
    if (ler(arq) === null) registrar('ALERTA', `${arq} não encontrado — agente sem instruções nesse arquivo trabalha no escuro.`);
    else ok(arq);
  }
}

function checarHigiene() {
  const claudeIgnore = ler('.claudeignore');
  const geminiIgnore = ler('.geminiignore');
  if (claudeIgnore === null || geminiIgnore === null) {
    registrar('PENDENTE', 'falta .claudeignore ou .geminiignore.');
  } else if (claudeIgnore !== geminiIgnore) {
    registrar('PENDENTE', '.claudeignore e .geminiignore divergem — um agente vai ler o que o outro ignora.');
  } else {
    ok('.claudeignore e .geminiignore idênticos.');
  }

  const gitignore = ler('.gitignore') || '';
  if (!gitignore.includes('.baseos-backup/')) {
    registrar('PENDENTE', '.gitignore não cobre .baseos-backup/ — o backup do /atualizar-baseos entra no commit.');
  } else {
    ok('.gitignore cobre os backups do BaseOS.');
  }
}

// ---------- execução ----------

console.log('\n======================================================');
console.log('BaseOS — Verificação de integridade' + (estrito ? ' (modo estrito)' : ''));
console.log('======================================================\n');

console.log('1. Memória do cliente (_memoria/) e identidade:');
checkFile('_memoria/empresa.md', 'Empresa & Negócio');
checkFile('_memoria/mercado.md', 'Mercado & Concorrência');
checkFile('_memoria/preferencias.md', 'Preferências & Tom de Voz');
checkFile('_memoria/estrategia.md', 'Estratégia & Foco Atual');
checkFile('_memoria/decisoes.md', 'Decisões Registradas', 'INFO');
checkFile('_memoria/stack.md', 'Stack & Ferramentas');
checkFile('identidade/design-guide.md', 'Guia Visual');

console.log('\n2. Configuração e instruções de agente:');
checkFile('baseos.config.json', 'Configuração White Label');
checarContextoDeAgentes();

console.log('\n3. Skills instaladas:');
checarSkills();

console.log('\n4. Índice de skills por arquivo de contexto:');
checarIndice('AGENTS.md', /\.claude\/skills\/([a-z0-9-]+)\/SKILL\.md/g, 'ALERTA');
checarIndice('CLAUDE.md', /`\/([a-z0-9-]+)`/g, 'ALERTA');
checarIndice('README.md', /`\/([a-z0-9-]+)`/g, 'PENDENTE');
checarIndice('manual.html', /<code>\/([a-z0-9-]+)<\/code>/g, 'PENDENTE');

console.log('\n5. Versão:');
checarVersao();

console.log('\n6. Higiene do repositório:');
checarHigiene();

console.log('\n7. Projetos web em sites/:');
const sitesDir = path.join(rootDir, 'sites');
if (fs.existsSync(sitesDir)) {
  const sites = fs.readdirSync(sitesDir).filter(f => fs.statSync(path.join(sitesDir, f)).isDirectory());
  if (sites.length === 0) {
    console.log('  [INFO] Nenhum site/LP criado ainda.');
  } else {
    sites.forEach(siteName => {
      const sitePath = path.join(sitesDir, siteName);
      const hasIndex = fs.existsSync(path.join(sitePath, 'index.html')) || fs.existsSync(path.join(sitePath, 'src/index.html'));
      if (hasIndex) ok(`site '${siteName}' possui index.html.`);
      else registrar('ALERTA', `site '${siteName}' não possui index.html.`);
    });
  }
} else {
  console.log('  [INFO] Pasta sites/ não existe.');
}

console.log('\n======================================================');
if (alertas === 0 && pendencias === 0) {
  console.log('VERIFICAÇÃO OK — integridade e conteúdo em dia.');
} else {
  if (alertas) console.log(`${alertas} ALERTA(S) de integridade — corrigir antes de entregar.`);
  if (pendencias) {
    console.log(`${pendencias} PENDÊNCIA(S) de preenchimento` +
      (estrito ? ' — modo estrito: contam como falha.' : ' — normal num template ainda não instalado.'));
  }
}
console.log('======================================================\n');

process.exitCode = (alertas > 0 || (estrito && pendencias > 0)) ? 1 : 0;
