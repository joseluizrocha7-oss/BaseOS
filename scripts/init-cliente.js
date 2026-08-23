#!/usr/bin/env node

/**
 * BaseOS — prepara uma cópia do template para um cliente específico.
 *
 * O BaseOS é distribuído em ZIP, então o caso normal é uma pasta SEM histórico.
 * Aqui ela ganha um: repositório local, primeiro commit e proteção ativa — sem
 * conta em lugar nenhum, sem nada saindo do computador. É o "desfazer" do
 * produto, e ele precisa existir antes de o usuário começar a trabalhar.
 *
 * Regra deste arquivo: nunca anunciar etapa que não aconteceu.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');
const { preencherCampo } = require('./lib/baseos');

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

// Envolve o preencherCampo do lib com a mensagem — a função em si é pura pra
// poder ser testada; avisar é decisão de quem chama.
function gravarCampo(conteudo, rotulo, valor) {
  const resultado = preencherCampo(conteudo, rotulo, valor);
  if (!resultado.gravado) {
    console.log(`⚠️  O campo "${rotulo}" de _memoria/empresa.md já estava preenchido.`);
    console.log(`   "${valor}" não foi gravado — o que já estava lá foi mantido.`);
  }
  return resultado;
}

function git(comando) {
  return execSync(`git ${comando}`, { cwd: rootDir, stdio: ['pipe', 'pipe', 'pipe'] })
    .toString().trim();
}

function gitDisponivel() {
  try {
    git('--version');
    return true;
  } catch (err) {
    return false;
  }
}

// Instala o superpowers, que traz o método de desenvolvimento (TDD, depuração
// sistemática, revisão) direto no assistente do cliente. O marketplace oficial
// já vem conhecido pelo Claude Code, então basta o install.
//
// Nada aqui pode travar a instalação: é rede, é CLI de terceiro, e o BaseOS
// funciona inteiro sem o plugin — as skills próprias cobrem o essencial. Por
// isso todo caminho de erro devolve estado em vez de estourar, e o timeout
// existe para máquina sem internet não deixar o usuário olhando o cursor.
function prepararSuperpowers() {
  const pular = process.argv.includes('--sem-plugin') ||
    process.env.BASEOS_SKIP_OPTIONAL_SETUP === '1';
  if (pular) return { estado: 'pulado' };

  const claude = (comando) =>
    execSync(`claude ${comando}`, {
      cwd: rootDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 90000,
    }).toString();

  try {
    claude('--version');
  } catch (err) {
    return { estado: 'sem-claude' };
  }

  try {
    if (/superpowers@/.test(claude('plugin list'))) return { estado: 'ja-instalado' };
  } catch (err) {
    // Listagem falhou por motivo qualquer: seguir e tentar instalar mesmo assim.
  }

  try {
    claude('plugin install superpowers@claude-plugins-official -y');
    return { estado: 'instalado' };
  } catch (err) {
    return { estado: 'falhou', erro: (err.message || '').split('\n')[0] };
  }
}

// Cria o histórico local do cliente. Devolve o que de fato aconteceu para a
// mensagem final poder ser verdadeira.
function prepararHistorico() {
  if (!gitDisponivel()) return { estado: 'sem-git' };
  if (fs.existsSync(path.join(rootDir, '.git'))) return { estado: 'ja-existe' };

  try {
    git('init -q');
    // git init pode cair em master conforme o init.defaultBranch do usuário, e
    // core.hooksPath não sobrevive ao init — sem isso a proteção nasce inativa.
    git('branch -M main');
    git('config core.hooksPath .githooks');

    // Sem identidade configurada o commit falha. Numa máquina recém-formatada
    // isso é o caso comum, e travar a instalação por causa disso seria absurdo:
    // o histórico é local. Só define quando não há nada, e só nesta pasta.
    let identidadeGenerica = false;
    try {
      git('config user.email');
    } catch (err) {
      git('config user.name "BaseOS"');
      git('config user.email "baseos@local"');
      identidadeGenerica = true;
    }

    git('add -A');
    git('commit -q -m "Ponto de partida do BaseOS"');
    return { estado: 'criado', identidadeGenerica };
  } catch (err) {
    return { estado: 'falhou', erro: err.message.split('\n')[0] };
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

  console.log('\nPreparando a pasta...\n');

  const cliente = nomeCliente.trim();

  // 1. Nome e setor na memória
  const empresaPath = path.join(rootDir, '_memoria', 'empresa.md');
  let empresa = fs.readFileSync(empresaPath, 'utf8');
  const nomeGravado = gravarCampo(empresa, 'Nome', cliente);
  empresa = nomeGravado.conteudo;
  let setorGravado = { gravado: false };
  if (segmento.trim()) {
    setorGravado = gravarCampo(empresa, 'Setor', segmento.trim());
    empresa = setorGravado.conteudo;
  }
  fs.writeFileSync(empresaPath, empresa, 'utf8');
  if (nomeGravado.gravado) {
    console.log('✅ Nome do cliente registrado na memória.');
  }

  // 2. Título do tarefas.md — só o título. As quatro tabelas abaixo são a
  //    estrutura de trabalho que o manual documenta; a versão anterior
  //    sobrescrevia o arquivo inteiro e destruía todas elas.
  const tarefasPath = path.join(rootDir, 'tarefas.md');
  const tarefas = fs.readFileSync(tarefasPath, 'utf8');
  fs.writeFileSync(tarefasPath, tarefas.replace(/^#\s+Tarefas.*$/m, `# Tarefas — ${cliente}`), 'utf8');
  console.log('✅ Quadro de tarefas com o nome do cliente.');

  // 3. Esta pasta deixa de ser o modelo e passa a ser o cliente
  const configPath = path.join(rootDir, 'baseos.config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  config.role = 'client';
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');

  // Material de venda e de desenvolvimento do BaseOS não pertence à pasta de um
  // cliente — o README explica como distribuir o produto e o ROADMAP é backlog
  // interno. O manual fica: é o guia de quem opera, e é útil ter à mão.
  const internos = [
    'README.md',
    'ROADMAP.md',
    ...['specs', 'adrs'].flatMap(dir => fs.existsSync(path.join(rootDir, dir))
      ? fs.readdirSync(path.join(rootDir, dir)).filter(nome => nome.endsWith('.md')).map(nome => `${dir}/${nome}`)
      : []),
  ];
  const removidos = internos.filter(arq => {
    const alvo = path.join(rootDir, arq);
    if (!fs.existsSync(alvo)) return false;
    fs.rmSync(alvo);
    return true;
  });
  console.log('✅ Pasta marcada como workspace de cliente.');
  if (removidos.length) {
    console.log(`   (${removidos.length} documento(s) interno(s) saíram — são do produto BaseOS, não deste cliente.)`);
  }

  // 4. Histórico local
  const historico = prepararHistorico();
  if (historico.estado === 'criado') {
    console.log('✅ Histórico criado. Daqui pra frente dá pra desfazer qualquer coisa,');
    console.log('   e nada sai do seu computador.');
    if (historico.identidadeGenerica) {
      console.log('   (As alterações vão ser assinadas como "BaseOS" — dá pra trocar depois.)');
    }
  } else if (historico.estado === 'ja-existe') {
    console.log('ℹ️  Esta pasta já tinha histórico próprio — mantive como estava.');
  } else if (historico.estado === 'sem-git') {
    console.log('⚠️  O Git não está instalado, então o "desfazer" não vai funcionar.');
    console.log('   O resto do BaseOS funciona normalmente. Para ativar depois:');
    console.log('   instale em git-scm.com e rode este comando de novo.');
  } else {
    console.log('⚠️  Não consegui criar o histórico, então o "desfazer" não vai funcionar.');
    console.log(`   O resto do BaseOS funciona normalmente. Motivo: ${historico.erro}`);
  }

  // 5. Método de desenvolvimento no assistente
  const sp = prepararSuperpowers();
  if (sp.estado === 'instalado') {
    console.log('✅ Método de desenvolvimento instalado no assistente.');
    console.log('   Ele passa a testar antes de codar, investigar a causa antes de');
    console.log('   consertar e revisar o próprio trabalho — sem você pedir.');
  } else if (sp.estado === 'ja-instalado') {
    console.log('ℹ️  Método de desenvolvimento já estava instalado no assistente.');
  } else if (sp.estado === 'sem-claude') {
    console.log('ℹ️  Claude Code não encontrado — pulei o método de desenvolvimento.');
    console.log('   Nada quebrou: as skills do BaseOS cobrem o essencial. Para ativar');
    console.log('   depois, rode: claude plugin install superpowers@claude-plugins-official');
  } else if (sp.estado === 'pulado') {
    console.log('ℹ️  Método de desenvolvimento opcional pulado nesta execução.');
  } else {
    console.log('⚠️  Não consegui instalar o método de desenvolvimento no assistente.');
    console.log('   O BaseOS funciona normalmente sem ele. Para tentar de novo:');
    console.log('   claude plugin install superpowers@claude-plugins-official');
  }

  console.log('\n======================================================');
  console.log(`BaseOS preparado para ${cliente}`);
  console.log('======================================================');
  console.log('Próximo passo: abra o assistente de IA e digite  /instalar');
  console.log('São ~10 minutos de perguntas sobre o negócio.\n');

  rl.close();
}

main().catch(err => {
  console.error('Erro na inicialização:', err);
  rl.close();
});
