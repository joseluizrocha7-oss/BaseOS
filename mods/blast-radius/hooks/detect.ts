// Detecção de comando destrutivo. Código puro: sem $, sem I/O.
// Falso positivo aceito e documentado: heredoc que só escreve um .sql com
// DROP TABLE (cat <<EOF > x.sql) é tratado como SQL e pergunta.
// `echo "rm -rf"` NÃO é bloqueado: o analisador olha a palavra de comando.

export type FindingKind = 'files' | 'git' | 'info'

export type GitAction = 'reset' | 'clean' | 'restore' | 'checkout'

export type Finding = {
  kind: FindingKind
  /** Motivo curto, usado na mensagem de cancelamento. */
  reason: string
  /** files: alvos como digitados. */
  targets?: string[]
  /** git: qual ação lista arquivos afetados. */
  git?: GitAction
  /** Texto do efeito (git push, SQL, nuvem, disco). */
  detail?: string
  /** Pasta definida por um `cd` anterior no mesmo comando. */
  baseDir?: string
}

const WRAPPERS = new Set([
  'sudo', 'env', 'time', 'nohup', 'command', 'exec', 'nice', 'xargs', 'doas', 'call', 'start',
])
const SHELLS = new Set([
  'bash', 'sh', 'zsh', 'dash', 'cmd', 'powershell', 'pwsh', 'wsl', 'eval', 'ssh',
])
const TEXT_ONLY = new Set([
  'echo', 'printf', 'write-host', 'write-output', 'write-error', 'grep', 'egrep', 'fgrep',
  'rg', 'select-string', 'git', 'gh', 'man', 'less', 'more',
])
const SQL_CLIENTS = new Set([
  'psql', 'mysql', 'mariadb', 'sqlite3', 'sqlcmd', 'sqlplus', 'duckdb', 'invoke-sqlcmd',
])
const RM_GLOB = new Set(['rm', 'remove-item', 'ri', 'del', 'erase'])
const RM_ALL = new Set(['rm', 'remove-item', 'ri', 'del', 'erase', 'rmdir', 'rd'])
const CD = new Set(['cd', 'chdir', 'set-location', 'sl', 'pushd'])

// Apagar arquivo (rm, Remove-Item, del, rmdir...) não pergunta. A pergunta parava
// a sessão sem ninguém no teclado. Dentro de um workspace BaseOS, o hook
// proteger-apagar (scripts/hooks/proteger-apagar.js) NEGA só o que não tem volta:
// raiz do disco, pasta pessoal e as de 1º nível, raiz de repositório e .git.
// ATENÇÃO: fora do BaseOS esse hook não existe, e este mod não segura apagar.
// Para ter a pergunta em todo projeto, mude para true: analyzeFiles e
// describeFiles seguem prontos.
const ASK_FILE_REMOVAL = false

/** Divide em segmentos por ; && || | & e quebra de linha fora de aspas. */
export function splitSegments(cmd: string): string[] {
  const out: string[] = []
  let cur = ''
  let quote: '"' | "'" | null = null
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd.charAt(i)
    if (quote !== null) {
      cur += c
      if (c === quote) quote = null
      else if (c === '\\' && quote === '"' && i + 1 < cmd.length) {
        cur += cmd.charAt(i + 1)
        i++
      }
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      cur += c
      continue
    }
    if (c === ';' || c === '|' || c === '&' || c === '\n' || c === '\r') {
      if ((c === '|' || c === '&') && cmd.charAt(i + 1) === c) i++
      if (cur.trim() !== '') out.push(cur.trim())
      cur = ''
      continue
    }
    cur += c
  }
  if (cur.trim() !== '') out.push(cur.trim())
  return out
}

/** Divide por espaço respeitando aspas; remove as aspas. */
export function tokenize(seg: string): string[] {
  const out: string[] = []
  let cur = ''
  let has = false
  let quote: '"' | "'" | null = null
  for (let i = 0; i < seg.length; i++) {
    const c = seg.charAt(i)
    if (quote !== null) {
      if (c === quote) quote = null
      else if (c === '\\' && quote === '"' && seg.charAt(i + 1) === '"') {
        cur += '"'
        i++
      } else cur += c
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      has = true
      continue
    }
    if (c === ' ' || c === '\t') {
      if (has || cur !== '') out.push(cur)
      cur = ''
      has = false
      continue
    }
    cur += c
    has = true
  }
  if (has || cur !== '') out.push(cur)
  return out
}

function baseName(word: string): string {
  const slash = Math.max(word.lastIndexOf('/'), word.lastIndexOf('\\'))
  return word.slice(slash + 1).toLowerCase().replace(/\.(exe|cmd|bat)$/, '')
}

const PS_NOT_RECURSE = /^-(force|confirm|whatif|verbose|literalpath|path|include|exclude|filter|stream|credential|erroraction|warningaction)$/i
const PS_RECURSE = /^-r(e(c(u(r(s(e)?)?)?)?)?)?$/i

function isRecursiveFlag(tok: string): boolean {
  if (tok === '--recursive') return true
  if (PS_NOT_RECURSE.test(tok)) return false
  if (PS_RECURSE.test(tok)) return true
  return /^-[a-zA-Z]{1,6}$/.test(tok) && /[rR]/.test(tok) && !/^-[A-Z][a-z]{2,}$/.test(tok)
}

function hasGlob(t: string): boolean {
  return t.includes('*') || t.includes('?')
}

/** Alvos de uma remoção: tokens que não são opção. */
function removalTargets(args: string[]): string[] {
  const targets: string[] = []
  let endFlags = false
  for (let i = 0; i < args.length; i++) {
    const a = args[i] ?? ''
    if (!endFlags && a === '--') {
      endFlags = true
      continue
    }
    if (!endFlags && /^-(path|literalpath)$/i.test(a)) {
      const v = args[++i]
      if (v !== undefined) targets.push(...v.split(','))
      continue
    }
    if (!endFlags && /^-(include|exclude|filter|credential|stream|erroraction|warningaction)$/i.test(a)) {
      i++
      continue
    }
    if (!endFlags && a.startsWith('-')) continue
    if (!endFlags && /^\/[a-z?]$/i.test(a)) continue
    if (a !== '') targets.push(...a.split(','))
  }
  return targets.filter(t => t !== '')
}

function short(text: string, n: number): string {
  return text.length > n ? `${text.slice(0, n - 1)}…` : text
}

function analyzeFiles(word: string, args: string[]): Finding | undefined {
  const targets = removalTargets(args)
  const recursive = args.some(isRecursiveFlag)
  const slashS = args.some(a => /^\/s$/i.test(a))
  const glob = targets.some(hasGlob)
  const isRm = word === 'rm'
  const isRd = word === 'rmdir' || word === 'rd'
  let why = ''
  if (isRd) {
    if (slashS || args.some(a => PS_RECURSE.test(a))) why = `${word} recursivo`
  } else if (recursive || (slashS && !isRm)) {
    why = `${word} recursivo`
  } else if (glob && RM_GLOB.has(word)) {
    why = `${word} com curinga`
  }
  if (why === '') return undefined
  return { kind: 'files', reason: why, targets }
}

function analyzeFind(args: string[]): Finding | undefined {
  const del = args.includes('-delete')
  let exec = false
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if ((a === '-exec' || a === '-execdir') && /^(rm|unlink|rmdir)$/.test(baseName(args[i + 1] ?? ''))) exec = true
  }
  if (!del && !exec) return undefined
  const roots: string[] = []
  for (const a of args) {
    if (a.startsWith('-') || a === '(' || a === '!') break
    roots.push(a)
  }
  const where = roots.length > 0 ? roots.join(' ') : '.'
  return {
    kind: 'info',
    reason: del ? 'find -delete' : 'find -exec rm',
    detail: `find percorre ${short(where, 80)} e apaga tudo que casa com o filtro (a lista exata não dá para saber antes de rodar).`,
  }
}

function analyzeGit(rest: string[]): Finding | undefined {
  let i = 0
  while (i < rest.length && (rest[i] ?? '').startsWith('-')) {
    const g = rest[i] ?? ''
    i += ['-C', '-c', '--git-dir', '--work-tree', '--namespace'].includes(g) ? 2 : 1
  }
  const sub = rest[i]
  const args = rest.slice(i + 1)
  const plain = args.filter(a => !a.startsWith('-'))
  switch (sub) {
    case 'reset':
      if (args.includes('--hard')) {
        const ref = plain[0]
        return {
          kind: 'git',
          git: 'reset',
          reason: 'git reset --hard',
          detail: ref ? `Aponta o ramo atual para ${short(ref, 60)} e descarta o que não foi commitado.` : 'Descarta alterações não commitadas.',
        }
      }
      return undefined
    case 'clean': {
      const force = args.some(a => a === '--force' || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(a))
      const dry = args.some(a => a === '--dry-run' || /^-[a-zA-Z]*n[a-zA-Z]*$/.test(a))
      if (force && !dry) {
        const ignored = args.some(a => /^-[a-zA-Z]*[xX][a-zA-Z]*$/.test(a))
        return {
          kind: 'git',
          git: 'clean',
          reason: 'git clean -f',
          detail: ignored ? 'Inclui arquivos ignorados pelo .gitignore (-x).' : undefined,
        }
      }
      return undefined
    }
    case 'checkout':
      return args.includes('.') && !args.includes('-b')
        ? { kind: 'git', git: 'checkout', reason: 'git checkout -- .' }
        : undefined
    case 'restore':
      if (args.includes('.') && (!args.includes('--staged') || args.includes('--worktree'))) {
        return { kind: 'git', git: 'restore', reason: 'git restore .' }
      }
      return undefined
    case 'push': {
      const forced = args.some(a => a.startsWith('--force') || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(a))
      if (!forced) return undefined
      const lease = args.some(a => a.startsWith('--force-with-lease'))
      return {
        kind: 'info',
        reason: lease ? 'git push --force-with-lease' : 'git push --force',
        detail: `Sobrescreve o histórico remoto${plain.length > 0 ? ` (${short(plain.join(' '), 80)})` : ''}.`,
      }
    }
    case 'branch':
      if (args.includes('-D') || (args.includes('--delete') && args.includes('--force'))) {
        return {
          kind: 'info',
          reason: 'git branch -D',
          detail: `Apaga ${plain.length > 1 ? 'os ramos' : 'o ramo'} ${short(plain.join(', '), 80) || '(sem nome)'} mesmo sem merge.`,
        }
      }
      return undefined
    default:
      return undefined
  }
}

function analyzeSql(text: string): Finding[] {
  const found: Finding[] = []
  const drop = /\bdrop\s+(table|database|schema)\b(?:\s+if\s+exists)?\s+([^\s;"'`)]+)/gi
  for (let m = drop.exec(text); m !== null; m = drop.exec(text)) {
    const what = (m[1] ?? '').toUpperCase()
    found.push({
      kind: 'info',
      reason: `DROP ${what}`,
      detail: `Apaga ${what === 'TABLE' ? 'a tabela' : what === 'DATABASE' ? 'o banco' : 'o esquema'} ${short(m[2] ?? '', 60)} e os dados dela.`,
    })
  }
  const trunc = /\btruncate\s+(table\s+)?(?!-)([^\s;"'`)]+)/gi
  for (let m = trunc.exec(text); m !== null; m = trunc.exec(text)) {
    found.push({
      kind: 'info',
      reason: 'TRUNCATE',
      detail: `Esvazia a tabela ${short(m[2] ?? '', 60)} (todas as linhas).`,
    })
  }
  const del = /\bdelete\s+from\s+([^\s;"'`)]+)([^;]*)/gi
  for (let m = del.exec(text); m !== null; m = del.exec(text)) {
    if (!/\bwhere\b/i.test(m[2] ?? '')) {
      found.push({
        kind: 'info',
        reason: 'DELETE sem WHERE',
        detail: `Apaga todas as linhas de ${short(m[1] ?? '', 60)}.`,
      })
    }
  }
  return found
}

function analyzeCloud(word: string, args: string[]): Finding | undefined {
  const seq = [word, ...args].map(a => a.toLowerCase())
  const idx = (w: string): number => seq.indexOf(w)
  const contiguous = (...ws: string[]): boolean => {
    const i = idx(ws[0] ?? '')
    return i >= 0 && ws.every((w, k) => seq[i + k] === w)
  }
  if (contiguous('supabase', 'db', 'reset')) {
    return { kind: 'info', reason: 'supabase db reset', detail: 'Recria o banco do Supabase local do zero e apaga os dados atuais.' }
  }
  if (contiguous('prisma', 'migrate', 'reset')) {
    return { kind: 'info', reason: 'prisma migrate reset', detail: 'Apaga o banco configurado no Prisma, recria e reaplica as migrações.' }
  }
  const w = idx('wrangler')
  if (w >= 0) {
    const svc = seq[w + 1]
    if ((svc === 'd1' || svc === 'r2' || svc === 'kv') && seq.slice(w + 2).includes('delete')) {
      const di = seq.indexOf('delete', w + 2)
      const target = [word, ...args].slice(di + 1).filter(a => !a.startsWith('-')).join(' ')
      return {
        kind: 'info',
        reason: `wrangler ${svc} delete`,
        detail: `Apaga recurso do Cloudflare ${svc.toUpperCase()}: ${short(target, 80)}.`,
      }
    }
  }
  const v = idx('vercel')
  if (v >= 0 && (seq[v + 1] === 'rm' || seq[v + 1] === 'remove')) {
    const target = seq.slice(v + 2).filter(a => !a.startsWith('-')).join(' ')
    return { kind: 'info', reason: 'vercel remove', detail: `Remove na Vercel: ${short(target, 80) || '(sem nome)'}.` }
  }
  return undefined
}

function analyzeDisk(word: string, args: string[]): Finding | undefined {
  if (word === 'format' && args.some(a => /^[a-z]:\\?$/i.test(a))) {
    return { kind: 'info', reason: 'format de disco', detail: `Formata o disco ${args.find(a => /^[a-z]:/i.test(a)) ?? ''} e apaga tudo.` }
  }
  if (word === 'format-volume' || word === 'clear-disk' || word === 'remove-partition') {
    return { kind: 'info', reason: word, detail: 'Apaga volume, partição ou disco inteiro.' }
  }
  if (word.startsWith('mkfs')) {
    return { kind: 'info', reason: 'mkfs', detail: `Cria sistema de arquivos em ${short(args.filter(a => !a.startsWith('-')).join(' '), 60)} e apaga o que havia.` }
  }
  if (word === 'dd' && args.some(a => /^of=\/dev\//.test(a))) {
    return { kind: 'info', reason: 'dd para dispositivo', detail: 'Escreve direto num dispositivo de disco e apaga o conteúdo.' }
  }
  return undefined
}

/** Acha a palavra de comando, pulando VAR=x e wrappers (sudo, env, xargs...). */
function commandStart(tokens: string[]): number {
  let i = 0
  while (i < tokens.length) {
    const t = tokens[i] ?? ''
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(t)) {
      i++
      continue
    }
    if (WRAPPERS.has(baseName(t))) {
      i++
      while (i < tokens.length && (tokens[i] ?? '').startsWith('-')) i++
      // sudo -u user cmd: pula um valor de opção se o próximo não é comando conhecido
      continue
    }
    break
  }
  return i
}

function analyzeSegment(seg: string, depth: number, sqlAnywhere: boolean): Finding[] {
  const tokens = tokenize(seg)
  if (tokens.length === 0) return []
  const out: Finding[] = []
  const start = commandStart(tokens)
  const word = baseName(tokens[start] ?? '')
  const args = tokens.slice(start + 1)

  if (SHELLS.has(word) && depth < 3) {
    const inner = args.filter(a => !/^(-c|-command|\/c|-lc|-ec|-noprofile|-nologo|-noninteractive)$/i.test(a))
    const body = inner.length === 1 ? inner[0] ?? '' : inner.join(' ')
    out.push(...analyzeCommand(body, depth + 1))
    return out
  }
  if (RM_ALL.has(word)) {
    const f = ASK_FILE_REMOVAL ? analyzeFiles(word, args) : undefined
    if (f) out.push(f)
  } else if (word === 'find') {
    const f = analyzeFind(args)
    if (f) out.push(f)
  } else if (word === 'git') {
    const f = analyzeGit(args)
    if (f) out.push(f)
  }
  // analyzeCloud olha a sequência inteira: cobre `npx prisma migrate reset`
  const cloud = TEXT_ONLY.has(word) ? undefined : analyzeCloud(word, args)
  if (cloud) out.push(cloud)
  const disk = analyzeDisk(word, args)
  if (disk) out.push(disk)
  if (sqlAnywhere || !TEXT_ONLY.has(word)) {
    if (!(word === 'truncate' && args.some(a => a.startsWith('-')))) out.push(...analyzeSql(seg))
  }
  return out
}

function analyzeCommand(cmd: string, depth: number): Finding[] {
  const segs = splitSegments(cmd)
  const sqlAnywhere = segs.some(s => SQL_CLIENTS.has(baseName(tokenize(s)[commandStart(tokenize(s))] ?? '')))
  const out: Finding[] = []
  let base: string | undefined
  for (const seg of segs) {
    const tokens = tokenize(seg)
    const w = baseName(tokens[commandStart(tokens)] ?? '')
    if (CD.has(w)) {
      const target = tokens.slice(commandStart(tokens) + 1).find(t => !t.startsWith('-') && !/^\/d$/i.test(t))
      if (target !== undefined) {
        const abs = /^([a-zA-Z]:|[\\/]|~)/.test(target)
        base = abs || base === undefined ? target : `${base}/${target}`
      }
      continue
    }
    for (const f of analyzeSegment(seg, depth, sqlAnywhere)) {
      out.push(base !== undefined ? { ...f, baseDir: base } : f)
    }
  }
  return out
}

const QUICK = /rm|del|rd|ri\b|remove|erase|find|git|drop|truncate|delete|supabase|prisma|wrangler|vercel|format|mkfs|dd\b|clear-disk|partition/i

/** Lista os achados destrutivos do comando; vazio se nenhum. */
export function analyze(command: string): Finding[] {
  if (!QUICK.test(command)) return []
  return analyzeCommand(command, 0)
}
