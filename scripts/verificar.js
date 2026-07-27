#!/usr/bin/env node

/**
 * BaseOS — Script de Verificação Automática de Integridade (Boris Cherny Hábito #1)
 * Executa uma varredura completa no workspace garantindo qualidade e ausência de falhas.
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

let totalAlerts = 0;

console.log('\n======================================================');
console.log('🔍 BaseOS — Loop de Verificação Automática de Integridade');
console.log('======================================================\n');

// Uma linha é "estrutura do template" (não conteúdo real) se, depois de remover
// título, citação, marcador de lista, rótulo em negrito e exemplo em itálico, não
// sobra nada. Cobre "**Nome:**" solto e "- **Site:** *(ex: ...)*".
// Comentários HTML são instrução pra quem preenche, então também não contam.
function hasRealContent(content) {
  // remove blocos <!-- ... -->, inclusive os que ocupam várias linhas
  const semComentarios = content.replace(/<!--[\s\S]*?-->/g, '');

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

function checkFile(relPath, label) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    console.log(`  [ALERT] ${label} (${relPath}) não encontrado!`);
    totalAlerts++;
    return;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (fullPath.endsWith('.json')) {
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (err) {
      console.log(`  [ALERT] ${label} (${relPath}) tem JSON inválido: ${err.message}`);
      totalAlerts++;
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
        console.log(`  [ALERT] ${label} (${relPath}) ainda com valor(es) padrão: ${naoConfigurado.map(([campo]) => campo).join(', ')}.`);
        totalAlerts++;
        return;
      }
    }
    console.log(`  [OK] ${label} (${relPath})`);
    return;
  }
  if (hasRealContent(content)) {
    console.log(`  [OK] ${label} (${relPath})`);
  } else {
    console.log(`  [ALERT] ${label} (${relPath}) ainda é só o template — nenhum campo preenchido.`);
    totalAlerts++;
  }
}

console.log('📌 1. Verificando Arquivos de Memória Central (_memoria/):');
checkFile('_memoria/empresa.md', 'Empresa & Negócio');
checkFile('_memoria/mercado.md', 'Mercado & Concorrência');
checkFile('_memoria/preferencias.md', 'Preferências & Tom de Voz');
checkFile('_memoria/estrategia.md', 'Estratégia & Foco Atual');
checkFile('_memoria/stack.md', 'Stack & Ferramentas');

console.log('\n📌 2. Verificando Diretrizes de IA & White Label:');
checkFile('baseos.config.json', 'Configuração White Label');
checkFile('AGENTS.md', 'Instruções Multi-Agente');
checkFile('CLAUDE.md', 'Instruções Claude Code');

console.log('\n📌 3. Verificando Projetos Web em (sites/):');
const sitesDir = path.join(rootDir, 'sites');
if (fs.existsSync(sitesDir)) {
  const sites = fs.readdirSync(sitesDir).filter(f => fs.statSync(path.join(sitesDir, f)).isDirectory());
  if (sites.length === 0) {
    console.log('  [INFO] Nenhum site/LP criado em sites/ ainda.');
  } else {
    sites.forEach(siteName => {
      const sitePath = path.join(sitesDir, siteName);
      const hasIndex = fs.existsSync(path.join(sitePath, 'index.html')) || fs.existsSync(path.join(sitePath, 'src/index.html'));
      if (hasIndex) {
        console.log(`  [OK] Site '${siteName}' possui index.html.`);
      } else {
        console.log(`  [ALERT] Site '${siteName}' não possui index.html válido.`);
        totalAlerts++;
      }
    });
  }
}

console.log('\n======================================================');
if (totalAlerts === 0) {
  console.log('🎉 VERIFICAÇÃO CONCLUÍDA: Todos os componentes estão íntegros!');
} else {
  console.log(`⚠️  VERIFICAÇÃO CONCLUÍDA COM ${totalAlerts} ALERTA(S). Revise os itens acima.`);
}
console.log('======================================================\n');
