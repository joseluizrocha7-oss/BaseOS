'use strict';

/**
 * Regra pura do hook que nega o apagar recursivo sem volta (ADR 0006).
 *
 * Diferente das outras travas do produto, esta falha ABERTA: evento ilegível ou
 * erro interno não decide nada. O pior caso aqui não pode ser travar limpeza
 * legítima (node_modules, dist, pasta temporária) em sessão sem ninguém no
 * teclado — por isso a regra "Bash(rm -rf:*)" saiu do deny do settings.json.
 *
 * Nega só quando o alvo resolvido é: raiz do disco, pasta pessoal, pasta que
 * contém a pasta pessoal, pasta de 1º nível da pasta pessoal, um .git, raiz de
 * repositório (pasta com .git) ou pasta que contém a pasta atual quando a atual
 * é uma dessas. O resto passa sem pergunta.
 *
 * Glob: "*", ".*", "**" (sem parte literal) vale pela pasta-base inteira. Glob com
 * parte literal (*.log, ~/Doc*, repos/* /.git) é resolvido contra o disco, e cada
 * item que casa é conferido. Se o disco tem entradas demais, nega por precaução só
 * quando o caminho termina em .git ou em pasta de 1º nível da pasta pessoal.
 *
 * Variável: o hook acompanha NOME=valor, export, "for x in ...", $x = '...' e
 * foreach do PowerShell, na ordem dos trechos. Variável que ninguém definiu vira
 * vazio, como no shell ("$X/" vira "/"). Substituição que o hook não sabe calcular
 * ($(realpath x)) vira um nome qualquer dentro da pasta atual e passa.
 *
 * Limite declarado: a regra lê o texto do comando. Caminho montado em variável que
 * o hook não conhece, expansão ${VAR%padrão}, link simbólico e nome curto 8.3 do
 * Windows não são seguidos — é trava contra atalho, não contra ataque.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PASTAS_DA_CASA = new Set([
  'documents', 'desktop', 'downloads', 'pictures', 'music', 'videos', 'movies',
  'appdata', 'library', '.claude', '.codex', '.ssh', '.gnupg', '.config', '.aws',
]);
// Worktree dentro do projeto é descartável: tem .git (arquivo), mas apagar é rotina.
const WORKTREE_DESCARTAVEL = /\/(?:\.claude\/worktrees|\.worktrees)\/[^/]+(?:\/|$)/i;
// Abreviações do -Recurse do PowerShell: -r, -re, -rec ... -recurse (com -Recurse:$true).
const RECURSIVO_PS = /^-r(?:e(?:c(?:u(?:r(?:s(?:e)?)?)?)?)?)?(?::\S*)?$/i;
// Opções do cmd, soltas ou coladas: /s /q /s/q /q/s.
const OPCOES_CMD = /^(?:\/[a-z](?::\S*)?)+$/i;
// Parâmetros do PowerShell que consomem o argumento seguinte e não são alvo.
const PS_COM_VALOR = new Set([
  'include', 'exclude', 'filter', 'credential', 'stream', 'erroraction', 'ea', 'warningaction', 'wa',
  'errorvariable', 'ev', 'warningvariable', 'wv', 'informationaction', 'ia', 'informationvariable', 'iv',
  'outvariable', 'ov', 'outbuffer', 'ob', 'pipelinevariable', 'pv', 'depth', 'attributes',
]);
const APAGADORES_CMD = new Set(['del', 'erase', 'rd', 'rmdir']);
const APAGADORES = new Set(['rm', 'remove-item', 'ri', ...APAGADORES_CMD]);
const LISTADORES = new Set(['get-childitem', 'gci', 'ls', 'dir']);
const ITENS = new Set(['get-item', 'gi']);
const MUDA_PASTA = new Set(['cd', 'pushd', 'chdir', 'set-location', 'sl']);
const DECLARA_VARIAVEL = new Set(['export', 'declare', 'local', 'readonly', 'typeset']);
const SHELLS_POSIX = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
const SHELLS_PS = new Set(['pwsh', 'powershell']);
const PREFIXOS = new Set(['command', 'exec', 'time', 'nohup', 'builtin',
  'then', 'do', 'else', 'elif', 'if', 'while', 'until']);
// Opções que levam o argumento seguinte.
const SUDO_COM_VALOR = new Set(['-u', '-g', '-U', '-h', '-p', '-C', '-r', '-t', '-D', '-R', '-T']);
const TIMEOUT_COM_VALOR = new Set(['-k', '-s', '--kill-after', '--signal']);
const XARGS_COM_VALOR = new Set(['-n', '-I', '-L', '-P', '-d', '-E', '-s', '-a']);
const PROFUNDIDADE_MAXIMA = 4;
const LIMITE_ENTRADAS = 5000;
const LIMITE_GLOBS = 4;
const LIMITE_COMBINACOES = 50;
const DINAMICO = '__dinamico__';

const temGlob = texto => /[*?[]/.test(texto);
// "*", ".*", "*.*", "**", "?*": só curinga e ponto, nenhuma parte literal.
const globPuro = segmento => temGlob(segmento) && segmento.replace(/[*?.]/g, '') === '';

function paraBarraNormal(texto) {
  return String(texto).replace(/\\/g, '/');
}

// Sem barra final, exceto a raiz: "C:/" e "/" ficam como estão.
function semBarraFinal(p) {
  if (/^[a-z]:\/*$/i.test(p)) return `${p.slice(0, 2)}/`;
  return p.replace(/\/+$/, '') || '/';
}

function juntar(base, segmento) {
  return semBarraFinal(path.posix.normalize(`${base.replace(/\/+$/, '')}/${segmento}`));
}

function pastaPessoal() {
  return semBarraFinal(paraBarraNormal(os.homedir()));
}

// ---------- leitura do comando ----------

// Divide em trechos em ; && || | & e quebra de linha, fora de aspas e de $( ).
// "aposPipe" marca o trecho que recebe a saída do anterior (um "|" simples).
// Escape: no PowerShell é a crase; no shell POSIX é a barra invertida, e só diante de
// aspas ou de outra barra — o resto da barra é caminho do Windows (C:\Users).
function dividir(comando, ferramenta) {
  const ps = ferramenta === 'PowerShell';
  const escape = ps ? '`' : '\\';
  const trechos = [];
  let buf = '';
  let aspas = null;
  let sub = 0;
  let pipe = false;
  const fecha = proximoPipe => {
    if (buf.trim() !== '') trechos.push({ texto: buf, aposPipe: pipe });
    buf = '';
    pipe = proximoPipe;
  };
  for (let i = 0; i < comando.length; i++) {
    const c = comando[i];
    const d = comando[i + 1];
    if (aspas) {
      buf += c;
      if (aspas === '"' && c === escape && d !== undefined && (ps || d === '"' || d === '\\')) {
        buf += d;
        i++;
      } else if (c === aspas) aspas = null;
      continue;
    }
    if (c === escape && d !== undefined && (ps || d === '"' || d === "'")) { buf += c + d; i++; continue; }
    if (c === '"' || c === "'") { aspas = c; buf += c; continue; }
    if (c === '$' && d === '(') { sub++; buf += '$('; i++; continue; }
    if (sub > 0) {
      buf += c;
      if (c === '(') sub++;
      else if (c === ')') sub--;
      continue;
    }
    if (c === '\n' || c === ';') { fecha(false); continue; }
    if (c === '|') {
      if (d === '|') { i++; fecha(false); } else fecha(true);
      continue;
    }
    if (c === '&') {
      if (d === '&') { i++; fecha(false); continue; }
      // "&>" e ">&" são redirecionamento, não separador.
      if (d === '>' || /[<>]\s*$/.test(buf)) { buf += c; continue; }
      fecha(false);
      continue;
    }
    buf += c;
  }
  fecha(false);
  return trechos;
}

// Palavras do trecho, tirando as aspas e os escapes. '' (aspas vazias) é uma palavra.
// $( ) fica inteiro numa palavra só, com os espaços de dentro.
function palavras(texto, ferramenta) {
  const ps = ferramenta === 'PowerShell';
  const escape = ps ? '`' : '\\';
  const saida = [];
  let atual = '';
  let tem = false;
  let aspas = null;
  let sub = 0;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    const d = texto[i + 1];
    if (aspas) {
      if (aspas === '"' && c === escape && d !== undefined && (ps || d === '"' || d === '\\')) {
        atual += d;
        i++;
      } else if (c === aspas) aspas = null;
      else atual += c;
      continue;
    }
    if (sub > 0) {
      atual += c;
      if (c === '(') sub++;
      else if (c === ')') sub--;
      continue;
    }
    if (c === escape && d !== undefined && (ps || d === '"' || d === "'")) { atual += d; tem = true; i++; continue; }
    if (c === '"' || c === "'") { aspas = c; tem = true; continue; }
    if (c === '$' && d === '(') { sub = 1; atual += '$('; tem = true; i++; continue; }
    if (/\s/.test(c)) {
      if (tem) { saida.push(atual); atual = ''; tem = false; }
      continue;
    }
    atual += c;
    tem = true;
  }
  if (tem) saida.push(atual);
  return saida;
}

// $(...) e `...` fora de aspas simples: o comando de dentro também roda.
// No PowerShell a crase é escape, não substituição.
function subcomandos(comando, ferramenta) {
  const saida = [];
  let simples = false;
  for (let i = 0; i < comando.length; i++) {
    const c = comando[i];
    if (c === "'") { simples = !simples; continue; }
    if (simples) continue;
    if (c === '$' && comando[i + 1] === '(') {
      let nivel = 1;
      let j = i + 2;
      for (; j < comando.length && nivel > 0; j++) {
        if (comando[j] === '(') nivel++;
        else if (comando[j] === ')') nivel--;
      }
      saida.push(comando.slice(i + 2, nivel === 0 ? j - 1 : j));
    } else if (c === '`' && ferramenta !== 'PowerShell') {
      const fim = comando.indexOf('`', i + 1);
      if (fim === -1) break;
      saida.push(comando.slice(i + 1, fim));
      i = fim;
    }
  }
  return saida;
}

function nomeDoComando(token) {
  return String(token ?? '')
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .toLowerCase()
    .replace(/\.(exe|cmd|bat)$/, '');
}

// Tira o que não muda o comando: ( { ! & então/senão, sudo [-u x], timeout n, nice, xargs,
// VAR=x, env ... O que sobra começa no comando de verdade.
function tirarPrefixos(tokens) {
  const t = [...tokens];
  for (;;) {
    if (!t.length) return t;
    if (/^[({!&]+$/.test(t[0])) { t.shift(); continue; }
    if (/^[({!&]+./.test(t[0])) { t[0] = t[0].replace(/^[({!&]+/, ''); continue; }
    if (/^[A-Za-z_]\w*=/.test(t[0])) { t.shift(); continue; }
    const nome = nomeDoComando(t[0]);
    if (PREFIXOS.has(nome)) { t.shift(); continue; }
    if (nome === 'env') {
      t.shift();
      while (t.length && (t[0].startsWith('-') || /^[A-Za-z_]\w*=/.test(t[0]))) t.shift();
      continue;
    }
    if (nome === 'sudo') {
      t.shift();
      while (t.length && t[0].startsWith('-')) {
        const opcao = t.shift();
        if (SUDO_COM_VALOR.has(opcao) && t.length) t.shift();
      }
      continue;
    }
    if (nome === 'timeout' && t.length > 1 && !t[1].startsWith('/')) {
      t.shift();
      while (t.length && t[0].startsWith('-')) {
        const opcao = t.shift();
        if (TIMEOUT_COM_VALOR.has(opcao) && t.length) t.shift();
      }
      if (t.length) t.shift(); // a duração
      continue;
    }
    if (nome === 'nice') {
      t.shift();
      while (t.length && t[0].startsWith('-')) {
        const opcao = t.shift();
        if (opcao === '-n' && t.length) t.shift();
      }
      continue;
    }
    if (nome === 'xargs') {
      t.shift();
      while (t.length && t[0].startsWith('-')) {
        const opcao = t.shift();
        if (XARGS_COM_VALOR.has(opcao) && t.length) t.shift();
      }
      continue;
    }
    return t;
  }
}

// ---------- variáveis e caminhos ----------

function raizGit(origem) {
  let dir = origem;
  for (let i = 0; i < 64; i++) {
    if (fs.existsSync(`${dir}/.git`)) return dir;
    const pai = path.posix.dirname(dir);
    if (pai === dir) return null;
    dir = pai;
  }
  return null;
}

// Substituição de comando que o hook sabe calcular; null quando não sabe.
function substituicaoConhecida(comando, ctx) {
  const c = comando.trim().replace(/\s+/g, ' ');
  if (c === 'pwd') return ctx.atual;
  if (/^mktemp(?: .*)?$/.test(c)) return `${paraBarraNormal(os.tmpdir())}/baseos-mktemp`;
  if (c === 'git rev-parse --show-toplevel') return raizGit(ctx.atual) ?? '';
  return null;
}

function valorDeVariavel(nome, ctx) {
  const n = nome.toUpperCase();
  if (ctx.vars.has(n)) return ctx.vars.get(n);
  if (n === 'HOME' || n === 'USERPROFILE') return os.homedir();
  if (n === 'PWD') return ctx.atual;
  if (n === 'TEMP' || n === 'TMP' || n === 'TMPDIR') {
    return process.env.TEMP || process.env.TMP || process.env.TMPDIR || os.tmpdir();
  }
  return process.env[nome] ?? null;
}

// Devolve a lista de textos possíveis: variável de "for" tem um valor por volta.
// Variável desconhecida vira vazio quando "vazia" é true; senão o texto fica como está.
function expandirVariaveis(texto, ctx, vazia) {
  let t = String(texto)
    .replace(/\$\(\s*([^()]*?)\s*\)|`([^`]*)`/g, (todo, a, b) => {
      if (b !== undefined && ctx.ferramenta === 'PowerShell') return todo;
      return substituicaoConhecida(a ?? b, ctx) ?? todo;
    })
    // PowerShell: "$($env:X)" e "$($HOME)" valem o mesmo que "$env:X" e "$HOME".
    .replace(/\$\(\s*(\$\{env:\w+\}|\$env:\w+|\$\{\w+\}|\$\w+)\s*\)/gi, '$1');
  const re = /\$\{env:(\w+)\}|\$env:(\w+)|\$\{(\w+)[^}]*\}|\$(\w+)|%(\w+)%/gi;
  let saidas = [''];
  let ultimo = 0;
  for (const m of t.matchAll(re)) {
    const valor = valorDeVariavel(m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5], ctx);
    const opcoes = Array.isArray(valor) ? valor : [valor ?? (vazia ? '' : m[0])];
    const prefixo = t.slice(ultimo, m.index);
    saidas = saidas.flatMap(s => opcoes.map(o => s + prefixo + o)).slice(0, LIMITE_COMBINACOES);
    ultimo = m.index + m[0].length;
  }
  saidas = saidas.map(s => s + t.slice(ultimo));
  // Substituição que não dá para calcular: um nome qualquer, não a raiz.
  return vazia ? saidas.map(s => s.replace(/\$\([^()]*\)|`[^`]*`/g, DINAMICO)) : saidas;
}

function definirVariavel(ctx, nome, valor) {
  const valores = expandirVariaveis(valor, ctx, true);
  ctx.vars.set(nome.toUpperCase(), valores.length === 1 ? valores[0] : valores);
}

// "a{b,c}d" vira ["abd", "acd"].
function expandirChaves(texto, nivel = 0) {
  const m = /^(.*?)\{([^{}]*,[^{}]*)\}(.*)$/.exec(texto);
  if (!m || nivel > 3) return [texto];
  return m[2].split(',').flatMap(parte => expandirChaves(m[1] + parte + m[3], nivel + 1));
}

// Caminho absoluto com barra normal. "/c/x" do Git Bash vira "C:/x" (só no Windows);
// letra de drive é lida igual em qualquer sistema; ~ é a pasta pessoal.
function resolverCaminho(texto, atual) {
  let s = paraBarraNormal(texto);
  if (s === '~' || s.startsWith('~/')) s = paraBarraNormal(os.homedir()) + s.slice(1);
  if (process.platform === 'win32') {
    const git = /^\/([a-zA-Z])(?:\/(.*))?$/.exec(s);
    if (git) s = `${git[1].toUpperCase()}:/${git[2] ?? ''}`;
  }
  const drive = /^([a-zA-Z]):\/?(.*)$/.exec(s);
  if (drive) return semBarraFinal(path.posix.normalize(`${drive[1].toUpperCase()}:/${drive[2]}`));
  return semBarraFinal(paraBarraNormal(path.resolve(atual, s)));
}

// Por que apagar este caminho (absoluto, com "/") não tem volta, ou null se pode.
function motivoPerigo(p) {
  const l = p.toLowerCase();
  if (/^[a-z]:\/$/.test(l) || l === '/') return 'a raiz do disco';
  const casa = pastaPessoal().toLowerCase();
  if (l === casa) return 'a pasta pessoal';
  if (`${casa}/`.startsWith(`${l}/`)) return 'uma pasta que contém a pasta pessoal';
  if (l.startsWith(`${casa}/`)) {
    const rel = l.slice(casa.length + 1);
    if (!rel.includes('/') && ehPastaDaCasa(rel)) return `a pasta ${p.slice(casa.length + 1)} da pasta pessoal`;
  }
  if (WORKTREE_DESCARTAVEL.test(p)) return null;
  if (l.endsWith('/.git')) return 'o .git de um repositório';
  if (fs.existsSync(`${p}/.git`)) return 'a raiz de um repositório git (tem .git)';
  return null;
}

function ehPastaDaCasa(nome) {
  const n = nome.toLowerCase();
  return PASTAS_DA_CASA.has(n) || n.startsWith('onedrive');
}

// ---------- glob ----------

function regexDoGlob(segmento) {
  let r = '';
  for (let i = 0; i < segmento.length; i++) {
    const c = segmento[i];
    if (c === '*') r += '[^/]*';
    else if (c === '?') r += '[^/]';
    else if (c === '[') {
      const fim = segmento.indexOf(']', i + 2);
      if (fim === -1) r += '\\[';
      else {
        r += `[${segmento.slice(i + 1, fim).replace(/^!/, '^').replace(/\\/g, '\\\\')}]`;
        i = fim;
      }
    } else r += c.replace(/[.+^${}()|\\\]]/g, '\\$&');
  }
  try {
    return new RegExp(`^${r}$`, process.platform === 'win32' ? 'i' : '');
  } catch {
    return null;
  }
}

// Entradas de uma pasta, gastando do orçamento da decisão inteira.
function listar(base, ctx) {
  let entradas;
  try {
    entradas = fs.readdirSync(base, { withFileTypes: true });
  } catch {
    return { itens: [], excedeu: false };
  }
  const sobra = Math.max(0, LIMITE_ENTRADAS - ctx.orcamento.usadas);
  const usadas = entradas.slice(0, sobra);
  ctx.orcamento.usadas += usadas.length;
  return {
    itens: usadas.map(e => ({ nome: e.name, ehPasta: e.isDirectory() || e.isSymbolicLink() })),
    excedeu: usadas.length < entradas.length,
  };
}

// Caminhos que o glob alcança. Último segmento só com curinga vale pela pasta-base
// inteira; com parte literal (*.log), vale pelos itens do disco que casam.
function expandirGlob(limpo, ctx) {
  const segmentos = limpo.split('/');
  const primeiro = segmentos.findIndex(temGlob);
  if (segmentos.filter(temGlob).length > LIMITE_GLOBS) return { alvos: [], excedeu: true };
  let baseTexto = primeiro === 0 ? '.' : segmentos.slice(0, primeiro).join('/');
  if (baseTexto === '') baseTexto = '/';
  const alvos = [];
  let excedeu = false;
  const descer = (base, restantes) => {
    if (!restantes.length) { alvos.push(base); return; }
    const [segmento, ...depois] = restantes;
    if (!temGlob(segmento)) { descer(juntar(base, segmento), depois); return; }
    if (!depois.length && globPuro(segmento)) { alvos.push(base); return; }
    const re = regexDoGlob(segmento);
    if (!re) return;
    const lista = listar(base, ctx);
    if (lista.excedeu) excedeu = true;
    for (const item of lista.itens) {
      if (!re.test(item.nome)) continue;
      if (depois.length && !item.ehPasta) continue;
      descer(juntar(base, item.nome), depois);
    }
  };
  descer(resolverCaminho(baseTexto, ctx.atual), segmentos.slice(primeiro));
  return { alvos, excedeu };
}

function terminaEmAlvoSensivel(limpo) {
  const ultimo = limpo.split('/').pop().toLowerCase();
  return ultimo === '.git' || ehPastaDaCasa(ultimo);
}

// { resolvido, motivo } do primeiro alvo perigoso de uma palavra, ou null.
function alvoPerigoso(bruto, ctx) {
  const candidatos = expandirVariaveis(bruto, ctx, true).flatMap(t => expandirChaves(t));
  // "(rm -rf ~)" e "{ rm -rf ~; }": o fecha-grupo cola no alvo, então vale também sem ele.
  for (const c of [...candidatos]) if (/[)}]$/.test(c)) candidatos.push(c.replace(/[)}]+$/, ''));
  for (const candidato of candidatos) {
    if (candidato === '') continue;
    const limpo = semBarraFinal(paraBarraNormal(candidato));
    let resolvidos = [];
    let excedeu = false;
    if (temGlob(limpo)) ({ alvos: resolvidos, excedeu } = expandirGlob(limpo, ctx));
    else resolvidos = [resolverCaminho(limpo, ctx.atual)];
    for (const resolvido of resolvidos) {
      let motivo = motivoPerigo(resolvido);
      if (motivo) return { resolvido, motivo };
      // Apagar uma pasta que contém a pasta atual apaga a atual junto (rm -rf ..).
      const atual = semBarraFinal(ctx.atual);
      if (`${atual.toLowerCase()}/`.startsWith(`${resolvido.toLowerCase()}/`) && (motivo = motivoPerigo(atual))) {
        return { resolvido, motivo: `a pasta atual, que é ${motivo}` };
      }
    }
    if (excedeu && terminaEmAlvoSensivel(limpo)) {
      return { resolvido: limpo, motivo: 'um caminho com glob grande demais para conferir, que termina em pasta sensível' };
    }
  }
  return null;
}

// ---------- o apagar ----------

function temOpcaoS(a) {
  return OPCOES_CMD.test(a) && a.split('/').some(parte => /^s(?::.*)?$/i.test(parte));
}

function ehRecursivo(cmd, resto, ferramenta) {
  const fim = resto.indexOf('--');
  const flags = fim === -1 ? resto : resto.slice(0, fim);
  if (cmd === 'rm') {
    if (flags.some(a => RECURSIVO_PS.test(a) || a === '--recursive')) return true;
    // No PowerShell, "-Force" tem r: só vale como recursivo o grupo curto estilo POSIX (-rf).
    return ferramenta === 'PowerShell'
      ? flags.some(a => /^-[fFvViI]*[rR][fFvViI]*$/.test(a))
      : flags.some(a => /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(a));
  }
  if (cmd === 'remove-item' || cmd === 'ri') return flags.some(a => RECURSIVO_PS.test(a));
  return flags.some(a => RECURSIVO_PS.test(a) || temOpcaoS(a));
}

function alvosDoApagar(cmd, resto, ferramenta) {
  const alvos = [];
  const barraEOpcao = APAGADORES_CMD.has(cmd);
  let aposTracos = false;
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (!aposTracos && a === '--') { aposTracos = true; continue; }
    if (!aposTracos && a.startsWith('-')) {
      const doisPontos = a.indexOf(':');
      const nome = a.slice(1, doisPontos === -1 ? undefined : doisPontos).toLowerCase();
      const inline = doisPontos === -1 ? null : a.slice(doisPontos + 1);
      if ((nome.length >= 2 && 'path'.startsWith(nome)) || (nome[0] === 'l' && 'literalpath'.startsWith(nome))) {
        const valor = inline ?? resto[++i];
        if (valor !== undefined) alvos.push(valor);
      } else if (PS_COM_VALOR.has(nome) && inline === null) i++;
      continue;
    }
    if (!aposTracos && barraEOpcao && OPCOES_CMD.test(a)) continue;
    alvos.push(a);
  }
  // No PowerShell o alvo pode ser uma lista separada por vírgula.
  const virgula = cmd !== 'rm' || ferramenta === 'PowerShell';
  return alvos.flatMap(a => (virgula ? a.split(',') : [a]));
}

// "Get-ChildItem X | Remove-Item -Recurse": o alvo é o que o comando da esquerda lista.
// Devolve o texto do alvo (glob puro da pasta, ou glob com parte literal quando há
// -Filter/-Include), ou null se o trecho anterior não é uma listagem.
function alvoDaListagem(anterior) {
  if (!anterior?.length) return null;
  const cmd = nomeDoComando(anterior[0]);
  const lista = LISTADORES.has(cmd);
  if (!lista && !ITENS.has(cmd)) return null;
  const resto = anterior.slice(1);
  let caminho = null;
  let filtro = null;
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (a.startsWith('-')) {
      const doisPontos = a.indexOf(':');
      const nome = a.slice(1, doisPontos === -1 ? undefined : doisPontos).toLowerCase();
      const inline = doisPontos === -1 ? null : a.slice(doisPontos + 1);
      if ((nome.length >= 2 && 'path'.startsWith(nome)) || (nome.length >= 2 && 'literalpath'.startsWith(nome))) {
        caminho = inline ?? resto[++i];
      } else if ((nome.length >= 4 && 'filter'.startsWith(nome)) || (nome.length >= 3 && 'include'.startsWith(nome))) {
        filtro = inline ?? resto[++i];
      } else if (PS_COM_VALOR.has(nome) && inline === null) i++;
      continue;
    }
    if (caminho === null) caminho = a;
    else if (filtro === null) filtro = a;
  }
  const base = (caminho ?? '.').replace(/[\\/]+$/, '') || '/';
  if (!lista) return base;
  if (filtro) return `${base}/${filtro}`;
  const ultimo = paraBarraNormal(base).split('/').pop();
  return temGlob(ultimo) ? base : `${base}/*`;
}

// Texto de um shell dentro de outro: bash -c "...", pwsh -Command ..., cmd /c ..., eval ...
function scriptInterno(cmd, resto) {
  // Um só argumento já é o script inteiro; vários são palavras soltas e as com espaço voltam entre aspas.
  const juntarArgs = lista => (lista.length === 1 ? lista[0] : lista.map(a => (/\s/.test(a) ? `"${a}"` : a)).join(' '));
  if (SHELLS_POSIX.has(cmd)) {
    const i = resto.findIndex(a => /^-[a-zA-Z]*c[a-zA-Z]*$/.test(a));
    return i !== -1 && resto[i + 1] !== undefined ? resto[i + 1] : null;
  }
  if (SHELLS_PS.has(cmd)) {
    const i = resto.findIndex(a => /^-c(?:o(?:m(?:m(?:a(?:n(?:d)?)?)?)?)?)?$/i.test(a));
    if (i !== -1) return juntarArgs(resto.slice(i + 1));
    const e = resto.findIndex(a => /^-(?:e|ec|enc|encodedcommand)$/i.test(a));
    if (e !== -1 && /^[A-Za-z0-9+/=]{8,}$/.test(resto[e + 1] ?? '')) {
      return Buffer.from(resto[e + 1], 'base64').toString('utf16le');
    }
    return null;
  }
  if (cmd === 'cmd') {
    const i = resto.findIndex(a => /^\/[ck]$/i.test(a));
    return i === -1 ? null : juntarArgs(resto.slice(i + 1));
  }
  // eval concatena os argumentos e relê o resultado como comando: as aspas já foram tiradas.
  if (cmd === 'eval' || cmd === 'iex' || cmd === 'invoke-expression') return resto.join(' ');
  return null;
}

// Muda a pasta atual do contexto quando o trecho é cd/pushd/Set-Location.
function acompanharCd(resto, ctx) {
  let i = 0;
  while (i < resto.length && (/^\/d$/i.test(resto[i]) || /^-(?:l|p|path|literalpath|-)$/i.test(resto[i]) || resto[i] === '--')) i++;
  const destino = resto[i];
  if (destino === undefined) {
    if (ctx.ferramenta === 'Bash') ctx.atual = resolverCaminho('~', ctx.atual);
    return;
  }
  if (destino === '-' || destino.startsWith('-')) return;
  ctx.atual = resolverCaminho(expandirVariaveis(destino, ctx, false)[0], ctx.atual);
}

// Valor de uma palavra da lista de um "for": glob e substituição que o hook não calcula
// viram um nome qualquer, não a pasta inteira.
function valoresDaLista(palavrasDaLista, ctx) {
  return palavrasDaLista
    .flatMap(p => expandirVariaveis(p, ctx, true))
    .map(v => (temGlob(v) ? DINAMICO : v));
}

// NOME=valor sozinho, ou export/declare/local NOME=valor. Devolve true se o trecho era só isso.
function registrarAtribuicao(brutos, ctx) {
  let t = brutos;
  if (t.length && DECLARA_VARIAVEL.has(nomeDoComando(t[0]))) t = t.slice(1).filter(a => !a.startsWith('-'));
  if (!t.length || !t.every(a => /^[A-Za-z_]\w*=/.test(a))) return false;
  for (const a of t) {
    const i = a.indexOf('=');
    definirVariavel(ctx, a.slice(0, i), a.slice(i + 1));
  }
  return true;
}

// PowerShell: $x = 'dist'  e  $env:X = 'dist'.
function registrarAtribuicaoPs(trecho, ctx) {
  const m = /^\s*\$(?:env:)?(\w+)\s*=(?!=)\s*(.*?)\s*$/i.exec(trecho);
  if (!m) return false;
  definirVariavel(ctx, m[1], palavras(m[2], 'PowerShell')[0] ?? '');
  return true;
}

// PowerShell: foreach ($d in 'dist','build') { Remove-Item ... }. Devolve o corpo na mesma linha.
function registrarForeachPs(trecho, ctx) {
  const m = /^\s*foreach\s*\(\s*\$(\w+)\s+in\s+(.+?)\s*\)\s*\{?\s*(.*)$/i.exec(trecho);
  if (!m) return null;
  const lista = valoresDaLista(m[2].split(',').map(p => palavras(p, 'PowerShell')[0] ?? ''), ctx);
  ctx.vars.set(m[1].toUpperCase(), lista.length === 1 ? lista[0] : lista);
  return m[3].replace(/\}\s*$/, '');
}

function avaliarTrecho(trecho, ctx, profundidade, anterior) {
  const brutos = palavras(trecho, ctx.ferramenta).filter(t => !/^\d*(?:>>?|<)/.test(t) && t !== '&');
  if (ctx.ferramenta === 'PowerShell') {
    if (registrarAtribuicaoPs(trecho, ctx)) return null;
    const corpo = registrarForeachPs(trecho, ctx);
    if (corpo !== null) return corpo.trim() ? avaliarTrecho(corpo, ctx, profundidade, null) : null;
  }
  if (registrarAtribuicao(brutos, ctx)) return null;

  const tokens = tirarPrefixos(brutos);
  if (!tokens.length) return null;
  const cmd = nomeDoComando(tokens[0]);
  const resto = tokens.slice(1);

  if (cmd === 'for' && resto[1] === 'in') {
    const lista = valoresDaLista(resto.slice(2), ctx);
    ctx.vars.set(resto[0].toUpperCase(), lista.length === 1 ? lista[0] : lista);
    return null;
  }
  if (MUDA_PASTA.has(cmd)) { acompanharCd(resto, ctx); return null; }

  const interno = scriptInterno(cmd, resto);
  if (interno !== null && profundidade < PROFUNDIDADE_MAXIMA) {
    // eval roda no mesmo shell de quem chamou; os outros trocam de shell.
    let ferramenta = 'Bash';
    if (SHELLS_PS.has(cmd)) ferramenta = 'PowerShell';
    else if (cmd === 'eval' || cmd === 'iex' || cmd === 'invoke-expression') ferramenta = ctx.ferramenta;
    return avaliarComando(interno, { ...ctx, vars: new Map(ctx.vars), ferramenta }, profundidade + 1);
  }

  if (!APAGADORES.has(cmd) || !ehRecursivo(cmd, resto, ctx.ferramenta)) return null;
  let alvos = alvosDoApagar(cmd, resto, ctx.ferramenta);
  // No PowerShell o alvo pode vir pelo pipeline, sem -Path.
  if (!alvos.length && anterior && (cmd === 'remove-item' || cmd === 'ri' || ctx.ferramenta === 'PowerShell')) {
    const listado = alvoDaListagem(anterior);
    if (listado) alvos = [listado];
  }
  for (const bruto of alvos) {
    const achado = alvoPerigoso(bruto, ctx);
    if (achado) return { ...achado, bruto };
  }
  return null;
}

function tokensDoTrecho(trecho, ferramenta) {
  return tirarPrefixos(palavras(trecho, ferramenta).filter(t => !/^\d*(?:>>?|<)/.test(t) && t !== '&'));
}

function avaliarComando(comando, ctx, profundidade) {
  let anteriorTexto = null;
  for (const { texto, aposPipe } of dividir(comando, ctx.ferramenta)) {
    const anterior = aposPipe && anteriorTexto !== null ? tokensDoTrecho(anteriorTexto, ctx.ferramenta) : null;
    const achado = avaliarTrecho(texto, ctx, profundidade, anterior);
    if (achado) return achado;
    anteriorTexto = texto;
  }
  if (profundidade < PROFUNDIDADE_MAXIMA) {
    for (const interno of subcomandos(comando, ctx.ferramenta)) {
      const achado = avaliarComando(interno, { ...ctx }, profundidade + 1);
      if (achado) return achado;
    }
  }
  return null;
}

function resumir(texto, limite = 120) {
  const t = String(texto).trim();
  return t.length > limite ? `${t.slice(0, limite)}...` : t;
}

// Hook PreToolUse de Bash e PowerShell. Devolve a decisão de negar ou null (não decide).
function decidirApagarRecursivo(evento) {
  try {
    const comando = evento?.tool_input?.command;
    if (typeof comando !== 'string' || comando.trim() === '') return null;
    const ferramenta = evento.tool_name === undefined || evento.tool_name === 'Bash' ? 'Bash'
      : evento.tool_name === 'PowerShell' ? 'PowerShell' : null;
    if (!ferramenta) return null;
    const cwd = typeof evento.cwd === 'string' && evento.cwd ? evento.cwd : process.cwd();
    const ctx = {
      atual: semBarraFinal(paraBarraNormal(path.resolve(cwd))),
      ferramenta,
      vars: new Map(),
      orcamento: { usadas: 0 },
    };
    const achado = avaliarComando(comando, ctx, 0);
    if (!achado) return null;
    return {
      permissionDecision: 'deny',
      permissionDecisionReason:
        `Apagar "${resumir(achado.bruto)}" em modo recursivo alcança ${achado.motivo} (${achado.resolvido}). ` +
        'Não tem volta. Se for intencional, peça ao operador que rode o comando.',
    };
  } catch {
    return null;
  }
}

module.exports = { decidirApagarRecursivo };
