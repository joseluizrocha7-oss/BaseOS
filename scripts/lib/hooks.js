'use strict';

/**
 * Regras puras dos hooks de enforcement do Claude Code (ADR 0006).
 *
 * Os hooks de quarentena e de publicação são trava de segurança e falham
 * FECHADO: evento que não dá para avaliar vira recusa (quarentena) ou pergunta
 * (publicação), nunca liberação. O proteger-apagar (scripts/lib/apagar.js,
 * 7.0.0) falha ABERTO de propósito: travar a limpeza por erro do hook é o mal
 * que ele substitui (o deny de rm -rf). Hook de conveniência nasce fail-open e
 * documenta isso.
 *
 * Contrato conferido em saidas/evidencias/hooks-claude-code-2026-09-19.md: no
 * Windows o file_path chega absoluto e com barra invertida, e o desligamento
 * consciente é "disableAllHooks": true em .claude/settings.local.json.
 */

const fs = require('node:fs');
const path = require('node:path');

const QUARENTENA = '_memoria/pendentes.md';
const FERRAMENTAS_DE_ESCRITA = ['Edit', 'Write', 'MultiEdit'];
const COMO_DESLIGAR =
  'Para desligar os hooks de propósito, grave {"disableAllHooks": true} em ' +
  '.claude/settings.local.json — o npm run seguranca passa a avisar enquanto estiver assim.';

// JSON.parse("null") devolve null sem lançar; número, texto e lista também não
// são evento. Tudo isso cai no mesmo caminho: evento inutilizável.
function lerEvento(texto) {
  try {
    const valor = JSON.parse(String(texto || ''));
    return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : null;
  } catch {
    return null;
  }
}

// Compara como caminho POSIX, sem diferenciar maiúsculas: no Windows o drive e
// as pastas chegam em qualquer caixa, e _memoria/PENDENTES.md é o mesmo arquivo.
function normalizar(p) {
  return path.posix.normalize(String(p).replace(/\\/g, '/')).replace(/\/+$/, '').toLowerCase();
}

function ehAbsoluto(p) {
  return /^([a-z]:)?\//i.test(p);
}

// Caminho real no disco: resolve junção, link simbólico e nome curto 8.3 do
// Windows (C:\DOCUME~1\...), que o texto do caminho esconde. O arquivo ainda
// pode não existir (Write cria), então sobe até o primeiro ancestral existente.
function caminhoReal(p) {
  try {
    return fs.realpathSync.native(p);
  } catch {
    const pai = path.dirname(p);
    return pai === p ? p : path.join(caminhoReal(pai), path.basename(p));
  }
}

function ehQuarentena(filePath, cwd) {
  const alvo = String(filePath).replace(/\\/g, '/');
  const raiz = normalizar(cwd);
  const completo = normalizar(ehAbsoluto(alvo) ? alvo : raiz + '/' + alvo);
  if (completo === raiz + '/' + QUARENTENA) return true;
  // Segunda comparação pelo disco: pega o mesmo arquivo alcançado por outro nome.
  const real = normalizar(caminhoReal(path.resolve(cwd, String(filePath))));
  return real === normalizar(caminhoReal(path.join(cwd, QUARENTENA)));
}

function decisao(permissionDecision, permissionDecisionReason) {
  return { permissionDecision, permissionDecisionReason };
}

function decidirEscritaQuarentena(evento) {
  const filePath = evento?.tool_input?.file_path;
  if (!evento || typeof evento.cwd !== 'string' || !evento.cwd || typeof filePath !== 'string' || !filePath) {
    return decisao('deny',
      'Hook da quarentena de memória não conseguiu ler o evento e recusou por segurança. ' + COMO_DESLIGAR);
  }
  // O matcher do settings.json já filtra, mas a regra não depende dele: leitura é livre.
  if (evento.tool_name && !FERRAMENTAS_DE_ESCRITA.includes(evento.tool_name)) return null;
  if (!ehQuarentena(filePath, evento.cwd)) return null;
  return decisao('deny',
    '_memoria/pendentes.md é a quarentena de memória e só é escrita pelo CLI: ' +
    'npm run memoria -- propor | aprovar <id> | rejeitar <id>. Escrita direta pularia a sanitização e a aprovação humana.');
}

// Qualquer forma de chamar um script de postagem: node com ou sem --env-file,
// caminho com barra normal ou invertida, cd encadeado, entre aspas, ou um
// script npm cujo nome começa com "postar". Sem exigir extensão: o Node resolve
// "node scripts/postar-instagram" sozinho.
// Limite declarado: a regra lê o texto do comando. Script renomeado ou chamado
// por variável não é reconhecido — contra isso vale a regra em prosa.
const SCRIPT_POSTAGEM = /postar-[\w-]+/i;
const NPM_POSTAR = /\bnpm(?:\.cmd)?\s+(?:run|run-script)\s+postar(?:$|[\s:"'-])/i;

function invocaPublicacao(comando) {
  return SCRIPT_POSTAGEM.test(comando) || NPM_POSTAR.test(comando);
}

function decidirComandoPublicacao(evento) {
  const comando = evento?.tool_input?.command;
  if (!evento || typeof comando !== 'string') {
    return decisao('ask',
      'Hook do checkpoint de publicação não conseguiu ler o comando; confirme manualmente. ' + COMO_DESLIGAR);
  }
  if (!invocaPublicacao(comando)) return null;
  return decisao('ask',
    'Este comando publica em nome da marca. Pela regra do CLAUDE.md, publicação exige aprovação explícita ' +
    'do conteúdo e dos canais na mesma conversa — "pode seguir" genérico não conta.');
}

// Escrita na quarentena pelo shell: redirecionamento ou tee apontando para a fila,
// ou comando de escrita/cópia/remoção num comando que cita a fila. Leitura (cat,
// grep, git diff) passa. Ofuscação deliberada (caminho montado em variável) não é
// reconhecida — limite declarado; o hook é trava contra atalho, não contra ataque.
const REDIRECIONA_PARA_FILA = /(?:>>?|\btee\b(?:\s+-a)?)\s*["']?[^\s"'|;&]*pendentes\.md/i;
const ESCREVE_ARQUIVO = /\b(?:Set-Content|Add-Content|Out-File|New-Item|Remove-Item|Copy-Item|Move-Item|cp|mv|copy|move|rm|del|truncate|sed\s+-i|writeFile\w*|appendFile\w*|createWriteStream)\b/i;

function escreveNaQuarentena(comando) {
  if (!/pendentes\.md/i.test(comando)) return false;
  return REDIRECIONA_PARA_FILA.test(comando) || ESCREVE_ARQUIVO.test(comando);
}

// Hook único do Bash: primeiro a quarentena (deny), depois a publicação (ask).
function decidirComandoBash(evento) {
  const comando = evento?.tool_input?.command;
  if (typeof comando === 'string' && escreveNaQuarentena(comando)) {
    return decisao('deny',
      '_memoria/pendentes.md é a quarentena de memória e só é escrita pelo CLI: ' +
      'npm run memoria -- propor | aprovar <id> | rejeitar <id>. Escrever pelo shell pularia a sanitização e a aprovação humana.');
  }
  return decidirComandoPublicacao(evento);
}

// Sem objeção, o hook não escreve nada: stdout vazio e exit 0 deixam o fluxo
// normal de permissões decidir.
function saida(resultado) {
  if (!resultado) return '';
  return JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', ...resultado } });
}

function executar(decidir) {
  let entrada = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', parte => { entrada += parte; });
  process.stdin.on('end', () => { process.stdout.write(saida(decidir(lerEvento(entrada)))); });
}

// Sync: o settings.json do cliente só ganha as entradas do produto (PreToolUse e Stop)
// cujo comando ele ainda não tem. Permissões, outros eventos e hooks próprios
// ficam intocados — o cliente pode ter liberado ou travado coisas de propósito.
// Hook do produto que o cliente removeu volta; quem quer desligar usa
// disableAllHooks no settings.local.json, que o sync nunca toca.
// Identidade de um hook do produto é o script que ele chama, não o texto exato do
// comando: "node scripts/hooks/x.js" e a forma com $CLAUDE_PROJECT_DIR são o mesmo hook.
function scriptDoHook(comando) {
  const match = String(comando || '').replace(/\\/g, '/').match(/scripts\/hooks\/[\w-]+\.js/i);
  return match ? match[0].toLowerCase() : String(comando || '');
}

const EVENTOS_DO_PRODUTO = ['PreToolUse', 'Stop'];

function mesclarHooks(template, cliente) {
  const settings = structuredClone(cliente || {});
  const adicionados = [];
  const ehObjeto = valor => valor && typeof valor === 'object' && !Array.isArray(valor);
  // Estrutura fora do padrão não se reescreve: o sync reporta e deixa para um humano.
  if ((settings.hooks !== undefined && !ehObjeto(settings.hooks))
    || (ehObjeto(settings.hooks) && EVENTOS_DO_PRODUTO.some(evento => settings.hooks[evento] !== undefined && !Array.isArray(settings.hooks[evento])))) {
    return { settings, adicionados, conflito: true };
  }
  const existentes = new Set(
    EVENTOS_DO_PRODUTO.flatMap(evento => settings.hooks?.[evento] || [])
      .flatMap(entrada => (Array.isArray(entrada?.hooks) ? entrada.hooks : []).map(hook => scriptDoHook(hook?.command)))
  );
  for (const evento of EVENTOS_DO_PRODUTO) {
    const doProduto = Array.isArray(template?.hooks?.[evento]) ? template.hooks[evento] : [];
    for (const entrada of doProduto) {
      const faltantes = (entrada.hooks || []).filter(hook => !existentes.has(scriptDoHook(hook.command)));
      if (!faltantes.length) continue;
      settings.hooks = settings.hooks || {};
      settings.hooks[evento] = settings.hooks[evento] || [];
      settings.hooks[evento].push(structuredClone({ ...entrada, hooks: faltantes }));
      faltantes.forEach(hook => { existentes.add(scriptDoHook(hook.command)); adicionados.push(hook.command); });
    }
  }
  return { settings, adicionados };
}

module.exports = {
  QUARENTENA,
  mesclarHooks,
  lerEvento,
  ehQuarentena,
  invocaPublicacao,
  decidirEscritaQuarentena,
  decidirComandoPublicacao,
  decidirComandoBash,
  saida,
  executar,
};
