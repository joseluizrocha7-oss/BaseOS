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

// rl.question só captura a linha que chega DEPOIS da pergunta. Com entrada por
// pipe, o readline despeja tudo de uma vez e as respostas seguintes se perdem —
// o script morria calado no meio, e era por isso que ninguém conseguia testá-lo.
// A fila abaixo guarda a linha adiantada e entrega quando a pergunta vier.
const respostasPendentes = [];
const linhasAdiantadas = [];
let entradaFechada = false;

rl.on('line', linha => {
  const resolver = respostasPendentes.shift();
  if (resolver) resolver(linha);
  else linhasAdiantadas.push(linha);
});

rl.on('close', () => {
  entradaFechada = true;
  respostasPendentes.splice(0).forEach(resolver => resolver(''));
});

function askQuestion(query) {
  process.stdout.write(query);
  if (linhasAdiantadas.length) return Promise.resolve(linhasAdiantadas.shift());
  if (entradaFechada) return Promise.resolve('');
  return new Promise(resolve => respostasPendentes.push(resolve));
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

// Preenche um rótulo de _memoria/empresa.md só quando ele ainda está vazio.
// A âncora de fim de linha é o que impede a segunda execução de produzir
// "- **Nome:** Acme Acme"; o marcador de lista opcional é o formato real do
// template, que a versão anterior não casava — o segmento era descartado calado.
function preencherCampo(conteudo, rotulo, valor) {
  const vazio = new RegExp(`^([ \\t]*(?:[-*][ \\t]+)?\\*\\*${rotulo}:\\*\\*)[ \\t]*$`, 'm');
  if (!vazio.test(conteudo)) {
    console.log(`⚠️  Campo **${rotulo}:** não encontrado vazio em _memoria/empresa.md.`);
    console.log(`   "${valor}" NÃO foi gravado — preencha à mão ou rode /instalar.`);
    return conteudo;
  }
  return conteudo.replace(vazio, `$1 ${valor}`);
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
  empresaContent = preencherCampo(empresaContent, 'Nome', nomeCliente.trim());
  if (segmento.trim()) {
    empresaContent = preencherCampo(empresaContent, 'Setor', segmento.trim());
  }
  fs.writeFileSync(empresaPath, empresaContent, 'utf8');
  console.log('✅ MEMÓRIA: dados registrados em _memoria/empresa.md');

  // 2. Atualizar tarefas.md
  const tarefasPath = path.join(rootDir, 'tarefas.md');
  const tarefasContent = `# Tarefas — ${nomeCliente}\n\n- [x] Clonar esqueleto BaseOS\n- [x] Executar script init:cliente\n- [ ] Rodar skill /instalar para mapeamento estratégico\n- [ ] Definir identidade visual em identidade/design-guide.md\n- [ ] Criar repositório Git privado para o cliente\n`;
  fs.writeFileSync(tarefasPath, tarefasContent, 'utf8');
  console.log('✅ TAREFAS: tarefas.md inicializado com o nome do cliente');

  // 3. Reset do repositório Git — destrutivo, então exige confirmação explícita
  //    e renomeia em vez de apagar. Antes o default era destruir num prompt (S/n).
  const resposta = (await askQuestion(
    '\n⚠️  Resetar o histórico Git do template e começar um repositório limpo?\n' +
    '    O .git atual será RENOMEADO (não apagado) e dá pra voltar atrás.\n' +
    '    Digite "s" para confirmar [s/N]: '
  )).trim().toLowerCase();

  if (['s', 'sim', 'y', 'yes'].includes(resposta)) {
    try {
      const gitDir = path.join(rootDir, '.git');
      if (fs.existsSync(gitDir)) {
        const carimbo = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
        const backup = path.join(rootDir, `.git-template-backup-${carimbo}`);
        fs.renameSync(gitDir, backup);
        execSync('git init', { cwd: rootDir });
        // git init pode cair em master conforme o init.defaultBranch do usuário,
        // e core.hooksPath não sobrevive ao init — sem isso o hook nasce inativo.
        execSync('git branch -M main', { cwd: rootDir });
        execSync('git config core.hooksPath .githooks', { cwd: rootDir });
        console.log('✅ GIT: repositório novo criado na branch main, com o hook de proteção ativo.');
        console.log(`   Histórico antigo em ${path.basename(backup)} — apague quando tiver certeza.`);
        console.log(`   Pra desfazer: rm -rf .git && mv ${path.basename(backup)} .git`);
      }
    } catch (err) {
      console.log('⚠️  Aviso ao resetar Git:', err.message);
    }
  } else {
    console.log('↩️  Histórico Git preservado.');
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
