#!/usr/bin/env node

/**
 * BaseOS — Script de Inicialização de Novo Cliente (White Label Kickoff)
 * Reseta o repositório git do template e parametriza os dados iniciais do cliente.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

// Versão vem só do baseos.config.json — mesmo padrão do scripts/sincronizar.js.
// Hardcodar aqui foi como o script passou duas versões inteiras anunciando v2.0.
function versaoBaseOS() {
  try {
    return JSON.parse(fs.readFileSync(path.join(rootDir, 'baseos.config.json'), 'utf8')).versaoBaseOS || '';
  } catch (err) {
    return '';
  }
}

async function main() {
  const versao = versaoBaseOS();
  console.log('\n======================================================');
  console.log(`🚀  BaseOS${versao ? ' v' + versao : ''} — Inicialização de Novo Cliente`);
  console.log('======================================================\n');

  const nomeCliente = await askQuestion('👉 Nome do Cliente / Projeto: ');
  if (!nomeCliente.trim()) {
    console.log('❌ O nome do cliente é obrigatório. Cancelado.');
    rl.close();
    return;
  }

  const segmento = await askQuestion('👉 Segmento / Ramo de Atuação: ');

  console.log('\n⏳ Processando inicialização limpa...\n');

  // 1. Atualizar _memoria/empresa.md
  const empresaPath = path.join(rootDir, '_memoria', 'empresa.md');
  let empresaContent = fs.readFileSync(empresaPath, 'utf8');
  empresaContent = empresaContent.replace(/\*\*Nome:\*\*/g, `**Nome:** ${nomeCliente}`);
  if (segmento.trim()) {
    empresaContent = empresaContent.replace(/\*\*Negócio:\*\*/g, `**Negócio:** ${segmento}`);
  }
  fs.writeFileSync(empresaPath, empresaContent, 'utf8');
  console.log('✅ MEMÓRIA: Nome do cliente registrado em _memoria/empresa.md');

  // 2. Atualizar tarefas.md
  const tarefasPath = path.join(rootDir, 'tarefas.md');
  const tarefasContent = `# Tarefas — ${nomeCliente}\n\n- [x] Clonar esqueleto BaseOS\n- [x] Executar script init:cliente\n- [ ] Rodar skill /instalar para mapeamento estratégico\n- [ ] Definir identidade visual em identidade/design-guide.md\n- [ ] Criar repositório Git privado para o cliente\n`;
  fs.writeFileSync(tarefasPath, tarefasContent, 'utf8');
  console.log('✅ TAREFAS: tarefas.md inicializado com o nome do cliente');

  // 3. Reset do Repositório Git (Clean Slate)
  const resetGit = await askQuestion('\n⚠️  Deseja resetar o histórico Git para criar um repositório limpo do cliente? (S/n): ');
  if (resetGit.toLowerCase() !== 'n') {
    try {
      const gitDir = path.join(rootDir, '.git');
      if (fs.existsSync(gitDir)) {
        fs.rmSync(gitDir, { recursive: true, force: true });
        execSync('git init', { cwd: rootDir });
        console.log('✅ GIT: Histórico Git resetado com sucesso. Novo repositório limpo criado!');
      }
    } catch (err) {
      console.log('⚠️  Aviso ao resetar Git:', err.message);
    }
  }

  console.log('\n======================================================');
  console.log(`🎉 BaseOS pronto para ${nomeCliente}!`);
  console.log('======================================================');
  console.log('👉 Próximo passo: Abra o assistente de IA e execute /instalar\n');

  rl.close();
}

main().catch(err => {
  console.error('Erro na inicialização:', err);
  rl.close();
});
