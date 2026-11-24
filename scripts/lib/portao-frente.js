'use strict';

/**
 * Portão automático da frente — hook Stop do Claude Code (BaseOS 6.0.0).
 *
 * Quando o agente principal tenta encerrar, roda a trilha `frente` do projeto
 * (verificacao.frente: testes ligados aos arquivos mudados, typecheck, lint, build).
 * Se falhar, o hook sai com código 2 e devolve o erro: o agente continua e corrige.
 *
 * Contrato conferido na documentação do Claude Code (hooks reference) e no changelog,
 * versão instalada 2.1.325:
 *  - Stop não tem matcher; recebe o evento em JSON na entrada padrão, com `cwd`,
 *    `stop_hook_active` e `last_assistant_message`.
 *  - Código 2 impede o agente de parar. Com JSON {"decision":"block","reason":...} na
 *    saída padrão, o `reason` vira a explicação. Código 2 sem nada na saída padrão e com
 *    "No such file or directory" no erro padrão conta como erro sem bloqueio: por isso o
 *    motivo vai sempre em JSON.
 *  - Limite de 8 bloqueios seguidos (zera quando o agente chama uma ferramenta); depois
 *    disso o Claude Code encerra o turno. CLAUDE_CODE_STOP_HOOK_BLOCK_CAP muda o limite.
 *  - SubagentStop é outro evento e não está ligado aqui: subagentes de uma onda dividem a
 *    árvore de trabalho, e o portão de um barraria pelo código ainda não pronto do outro.
 *
 * É hook de CONVENIÊNCIA e falha ABERTA (ADR 0006): sem verificacao.frente, sem Git, sem
 * arquivo mudado, evento ilegível ou erro interno, o agente encerra normalmente. Só uma
 * falha real de gate bloqueia. Desligar: BASEOS_PORTAO_FRENTE=0 no ambiente da sessão.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { lerConfig, capacidades, projetos } = require('./baseos');
const { lerEvento } = require('./hooks');
const {
  montarPlanoProjeto, decidirTrilha, aplicarTrilha, executarPlano, arquivosMudados,
} = require('./engineering');

const VALORES_DE_DESLIGAR = new Set(['0', 'off', 'false', 'nao', 'não', 'desligado']);
const LIMITE_DE_SAIDA = 3000;
const LINHAS_DE_SAIDA = 40;

function desligado(env) {
  return VALORES_DE_DESLIGAR.has(String(env.BASEOS_PORTAO_FRENTE ?? '').trim().toLowerCase());
}

// A raiz do workspace é a pasta do baseos.config.json mais próxima do `cwd` do agente. Em
// worktree o `cwd` segue o agente, e o worktree tem o próprio config.
function acharRaiz(...inicios) {
  for (const inicio of inicios.filter(Boolean)) {
    let dir = path.resolve(inicio);
    for (;;) {
      if (fs.existsSync(path.join(dir, 'baseos.config.json'))) return dir;
      const pai = path.dirname(dir);
      if (pai === dir) break;
      dir = pai;
    }
  }
  return null;
}

// Identifica o estado do código mudado: nome e conteúdo de cada arquivo. Serve para não rodar o
// portão de novo quando nada mudou desde a última vez nesta sessão.
function impressaoDigital(cwd, arquivos) {
  const hash = crypto.createHash('sha256');
  for (const { arquivo } of arquivos) {
    hash.update(`${arquivo}\0`);
    try {
      const completo = path.join(cwd, arquivo);
      const { size, mtimeMs } = fs.statSync(completo);
      hash.update(size > 20 * 1024 * 1024 ? `${size}:${mtimeMs}` : fs.readFileSync(completo));
    } catch {
      hash.update('(removido)');
    }
    hash.update('\0');
  }
  return hash.digest('hex');
}

function arquivoDeEstado(raiz, sessao, pastaTemporaria) {
  const nome = crypto.createHash('sha256').update(`${raiz}|${sessao || ''}`).digest('hex').slice(0, 16);
  return path.join(pastaTemporaria, 'baseos-portao-frente', `${nome}.json`);
}

function lerEstado(arquivo) {
  try {
    const estado = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    return estado && typeof estado === 'object' && !Array.isArray(estado) ? estado : {};
  } catch {
    return {};
  }
}

function gravarEstado(arquivo, estado) {
  try {
    fs.mkdirSync(path.dirname(arquivo), { recursive: true });
    fs.writeFileSync(arquivo, JSON.stringify(estado));
  } catch {
    // Sem estado, o portão roda de novo na próxima vez: custo de tempo, nunca de correção.
  }
}

// Runner que guarda o fim da saída de cada gate, para o agente ver o erro sem rodar de novo.
function executorComSaida(base = spawnSync) {
  const saidas = new Map();
  const chave = (cmd, args) => JSON.stringify([cmd, ...args]);
  const runner = (cmd, args, opcoes) => {
    const resultado = base(cmd, args, opcoes);
    saidas.set(chave(cmd, args), `${resultado.stdout || ''}${resultado.stderr || ''}`);
    return resultado;
  };
  return { runner, saidaDe: comando => saidas.get(chave(comando[0], comando.slice(1))) || '' };
}

function fimDaSaida(texto) {
  const limpo = String(texto).replace(/\u001b\[[0-9;]*[A-Za-z]/g, '').replace(/\r/g, '').trimEnd();
  const linhas = limpo.split('\n').slice(-LINHAS_DE_SAIDA).join('\n');
  return linhas.length > LIMITE_DE_SAIDA ? '...' + linhas.slice(-LIMITE_DE_SAIDA) : linhas;
}

function descreverFalhas(projeto, resultado, saidaDe) {
  const linhas = [`Projeto ${projeto.id} · trilha frente:`];
  for (const gate of resultado.gates.filter(item => item.status === 'failed')) {
    const motivo = gate.errorCode ? `erro ${gate.errorCode}` : `código ${gate.exitCode}`;
    linhas.push(`- ${gate.name} falhou (${motivo}). Comando: ${gate.command.join(' ')}`);
    const saida = fimDaSaida(saidaDe(gate.command));
    if (saida) linhas.push(saida);
  }
  const pulados = resultado.gates.filter(item => item.status === 'skipped').map(item => item.name);
  if (pulados.length) linhas.push(`Não rodaram: ${pulados.join(', ')}.`);
  return linhas.join('\n');
}

// Decide o que o hook faz. Devolve { acao: 'liberar' | 'bloquear', motivo, mensagem?, aviso? }.
// opcoes: { env, pastaTemporaria, listar, executarPlano } — existem para teste.
function decidirPortaoFrente(evento, opcoes = {}) {
  const env = opcoes.env || process.env;
  const liberar = (motivo, aviso) => ({ acao: 'liberar', motivo, ...(aviso ? { aviso } : {}) });
  if (!evento) return liberar('evento ilegível');
  if (desligado(env)) return liberar('desligado por BASEOS_PORTAO_FRENTE');

  const raiz = acharRaiz(evento.cwd, env.CLAUDE_PROJECT_DIR);
  if (!raiz) return liberar('sem baseos.config.json');
  let config;
  try {
    config = lerConfig(raiz, { strict: true });
  } catch {
    return liberar('baseos.config.json inválido', 'Portão da frente não rodou: baseos.config.json inválido.');
  }
  const caps = capacidades(config);
  const lista = projetos(config);
  if (caps.erros.length || lista.erros.length) {
    return liberar('manifesto com erro', `Portão da frente não rodou: ${[...caps.erros, ...lista.erros].join('; ')}`);
  }
  if (!caps.ativas.includes('engineering')) return liberar('sem a capability engineering');
  const alvos = lista.itens.filter(projeto => Object.keys(projeto.verificacao?.frente || {}).length > 0);
  if (!alvos.length) return liberar('nenhum projeto declara verificacao.frente');

  const arquivoEstado = arquivoDeEstado(raiz, evento.session_id, opcoes.pastaTemporaria || os.tmpdir());
  const estado = lerEstado(arquivoEstado);
  const listar = opcoes.listar || arquivosMudados;
  const executar = opcoes.executarPlano || executarPlano;
  const falhas = [];
  const avisos = [];
  let rodou = 0;

  for (const projeto of alvos) {
    const plano = montarPlanoProjeto(raiz, projeto);
    if (!plano.cwd) continue;
    const mudados = listar(plano.cwd, {});
    const dentro = mudados.ok ? mudados.arquivos.filter(item => item.dentro) : [];
    if (!dentro.length) continue;

    const digital = impressaoDigital(plano.cwd, dentro);
    const anterior = estado[projeto.id];
    if (anterior?.digital === digital && anterior.ok) continue;
    if (anterior?.digital === digital && evento.stop_hook_active) {
      avisos.push(`Portão da frente: ${projeto.id} segue com falha e nada mudou desde a última tentativa. Encerrando sem corrigir.`);
      continue;
    }

    const decisao = decidirTrilha(projeto, { trilha: 'frente', cwd: plano.cwd, listar: () => mudados });
    const planoFrente = aplicarTrilha(plano, projeto, decisao);
    if (planoFrente.error) {
      avisos.push(`Portão da frente: plano de ${projeto.id} inválido (${planoFrente.error}).`);
      continue;
    }
    const { runner, saidaDe } = executorComSaida();
    const resultado = executar(planoFrente, runner);
    rodou += 1;
    estado[projeto.id] = { digital, ok: resultado.ok };
    if (!resultado.ok) falhas.push(descreverFalhas(projeto, resultado, saidaDe));
  }
  gravarEstado(arquivoEstado, estado);

  if (falhas.length) {
    return {
      acao: 'bloquear',
      motivo: 'gate da frente falhou',
      mensagem: [
        'Portão da frente falhou. Não encerre ainda: corrija e tente encerrar de novo.',
        ...falhas,
      ].join('\n'),
    };
  }
  return liberar(rodou ? 'portão da frente verde' : 'nada a verificar', avisos.join(' ') || undefined);
}

// Traduz a decisão para o contrato do hook Stop: código 2 e JSON {"decision":"block"} bloqueiam;
// {"systemMessage"} avisa o usuário; o resto sai calado com código 0.
function paraSaida(decisao) {
  if (decisao.acao === 'bloquear') {
    return {
      codigo: 2,
      stdout: JSON.stringify({ decision: 'block', reason: decisao.mensagem }),
      stderr: 'Portão da frente falhou: o agente continua para corrigir.\n',
    };
  }
  return { codigo: 0, stdout: decisao.aviso ? JSON.stringify({ systemMessage: decisao.aviso }) : '', stderr: '' };
}

function executar(opcoes) {
  let entrada = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', parte => { entrada += parte; });
  process.stdin.on('end', () => {
    let saida;
    try {
      saida = paraSaida(decidirPortaoFrente(lerEvento(entrada), opcoes));
    } catch (erro) {
      // Erro interno não pode segurar o agente: código 1 mostra o aviso e deixa encerrar.
      process.stderr.write(`Portão da frente: erro interno (${erro.message}); o portão não rodou.\n`);
      process.exitCode = 1;
      return;
    }
    if (saida.stdout) process.stdout.write(saida.stdout);
    if (saida.stderr) process.stderr.write(saida.stderr);
    process.exitCode = saida.codigo;
  });
}

module.exports = { decidirPortaoFrente, paraSaida, executar, desligado, acharRaiz, impressaoDigital };
