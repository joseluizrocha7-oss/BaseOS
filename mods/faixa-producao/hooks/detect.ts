// Detecta comando de shell que atinge produção. Só texto: não roda nada.
// A quebra do comando respeita aspas; falso positivo é preferível a perder
// um deploy, mas texto entre aspas (mensagem de commit, echo) não conta.

export type RunResult = { exitCode: number; stdout: string }

export type Io = {
  run: (argv: string[], cwd?: string) => Promise<RunResult>
  exists: (path: string) => Promise<boolean>
  list: (path: string) => Promise<string[]>
  read: (path: string) => Promise<string>
}

// `dir`: pasta onde o comando roda, se um `cd` anterior a mudou (senão, a da sessão).
export type Hit = { text: string; dir: string | undefined }

const AUTO_DEPLOY_FILES = ['vercel.json', 'wrangler.toml', 'wrangler.jsonc', 'wrangler.json']
const PROD_ENV = /^(prod|production)$/i
const MAIN_BRANCH = /^(main|master)$/i
const PAGES_PROD_BRANCH = /^(main|master|production)$/i
const STAGING_CONFIG = /(staging|stage|hlg|homolog|preview)/i
const PROD_SCRIPT = /^(deploy[:_-]prod(uction)?|release)$/i
const ENV_ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/

const VERCEL_VALUE_FLAGS = ['--token', '-t', '--scope', '-S', '--cwd', '--target', '-A', '--local-config', '--global-config', '--team', '-T', '--archive', '-m', '--meta', '-e', '--env', '-b', '--build-env', '--regions', '--name']
const VERCEL_OTHER = new Set(['env', 'ls', 'list', 'logs', 'link', 'pull', 'build', 'dev', 'inspect', 'alias', 'domains', 'login', 'logout', 'whoami', 'project', 'projects', 'rm', 'remove', 'teams', 'secrets', 'certs', 'dns', 'bisect', 'curl', 'help', 'init', 'install', 'integration', 'open', 'switch', 'git', 'telemetry', 'cache', 'blob', 'redeploy', 'httpstat', 'upgrade', 'target', 'webhooks', 'flags', 'activity', 'api', 'mcp', 'guidance', 'microfrontends', 'routes', 'rolling-release', 'deploy-hooks', 'agent', 'login-token'])
const WRANGLER_VALUE_FLAGS = ['--env', '-e', '--config', '-c', '--name', '--branch', '--project-name', '--commit-hash', '--commit-message', '--cwd', '--assets', '--compatibility-date', '--var', '--define', '--tag', '--message', '--minify', '--routes', '--route', '--env-file']
const SUPABASE_VALUE_FLAGS = ['--db-url', '--workdir', '--project-ref', '-p', '--password', '--profile', '--dns-resolver', '--network-id', '--include-roles', '-o', '--output']
const GIT_PUSH_VALUE_FLAGS = ['-o', '--push-option', '--repo', '--receive-pack', '--exec']
const PM_BUILTINS = new Set(['install', 'i', 'add', 'remove', 'rm', 'uninstall', 'update', 'up', 'upgrade', 'test', 't', 'start', 'init', 'publish', 'pack', 'link', 'unlink', 'ci', 'audit', 'outdated', 'list', 'ls', 'why', 'config', 'cache', 'version', 'login', 'logout', 'whoami', 'dedupe', 'prune', 'store', 'import', 'patch', 'rebuild', 'fetch', 'create', 'info', 'view', 'help'])

const DESCASCAR = [
  /^\s*(?:\S*[\\/])?(?:bash|sh|zsh|dash|pwsh|powershell)(?:\.exe)?\s+(?:-\S+\s+)*?-(?:c|lc|ic|command)\s+["']?([\s\S]+)$/i,
  /^\s*(?:\S*[\\/])?cmd(?:\.exe)?\s+\/[ck]\s+["']?([\s\S]+)$/i,
]

// Quebra em trechos nos separadores de shell, fora de aspas.
export function splitSegments(command: string): string[] {
  const out: string[] = []
  let current = ''
  let quote = ''
  for (let i = 0; i < command.length; i += 1) {
    const c = command.charAt(i)
    if (quote !== '') {
      if (c === quote) quote = ''
      current += c
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      current += c
      continue
    }
    const prev = command.charAt(i - 1)
    const next = command.charAt(i + 1)
    const isAmp = c === '&' && prev !== '>' && next !== '>'
    if (c === '\n' || c === '\r' || c === ';' || c === '|' || isAmp) {
      if ((c === '&' || c === '|') && next === c) i += 1
      out.push(current)
      current = ''
      continue
    }
    current += c
  }
  out.push(current)
  return out.map(s => s.trim()).filter(s => s !== '')
}

export function tokenize(segment: string): string[] {
  const parts = segment.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? []
  return parts.map(p => p.replace(/["']/g, ''))
}

const exeName = (token: string | undefined): string =>
  (token ?? '').replace(/\\/g, '/').split('/').pop()!.toLowerCase().replace(/\.(exe|cmd|ps1|bat)$/, '')

// Caminho do shell (Git Bash: /c/x) para o que o git do Windows entende.
export function normPath(p: string): string {
  const unix = p.replace(/\\/g, '/')
  const m = /^\/([a-zA-Z])(\/.*)?$/.exec(unix)
  return m ? `${m[1]!.toUpperCase()}:${m[2] ?? '/'}` : unix
}

const isAbs = (p: string) => /^([A-Za-z]:)?\//.test(p)

export function joinDir(dir: string | undefined, p: string): string {
  const next = normPath(p)
  if (isAbs(next) || dir === undefined) return next
  return `${dir.replace(/\/$/, '')}/${next}`
}

function positionals(args: string[], valueFlags: string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i]!
    if (a.startsWith('-')) {
      if (!a.includes('=') && valueFlags.includes(a)) i += 1
      continue
    }
    out.push(a)
  }
  return out
}

function flagValue(args: string[], names: string[]): string | undefined {
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i]!
    for (const name of names) {
      if (a === name) return args[i + 1] ?? ''
      if (a.startsWith(`${name}=`)) return a.slice(name.length + 1)
    }
  }
  return undefined
}

const hasFlag = (args: string[], ...names: string[]) =>
  args.some(a => names.some(n => a === n || a.startsWith(`${n}=`)))

// Tira o que vem antes do programa de verdade: variável, rtk, npx, pnpm dlx...
function strip(tokens: string[]): string[] {
  const t = [...tokens]
  for (let guard = 0; guard < 8; guard += 1) {
    while (t.length > 0 && ENV_ASSIGN.test(t[0]!)) t.shift()
    const head = exeName(t[0])
    if (['env', 'sudo', 'time', 'command', 'call', 'nohup', '&', 'exec'].includes(head)) {
      t.shift()
      continue
    }
    if (head === 'rtk') {
      t.shift()
      if (['err', 'test', 'proxy', 'run'].includes(t[0] ?? '')) t.shift()
      continue
    }
    if (head === 'npx' || head === 'bunx') {
      t.shift()
      while (t.length > 0 && t[0]!.startsWith('-')) t.shift()
      continue
    }
    if (['pnpm', 'yarn', 'npm', 'bun'].includes(head) && ['dlx', 'exec', 'x'].includes(t[1] ?? '')) {
      t.splice(0, 2)
      continue
    }
    break
  }
  return t
}

type SegmentResult = { hit: boolean } | { cd: string }

async function autoDeploy(io: Io, dir: string | undefined): Promise<boolean> {
  try {
    for (const file of AUTO_DEPLOY_FILES) {
      if (await io.exists(joinDir(dir, file))) return true
    }
    const base = joinDir(dir, '.github/workflows')
    const names = (await io.list(base)).filter(n => /\.ya?ml$/i.test(n)).slice(0, 20)
    for (const name of names) {
      if (/deploy/i.test(name)) return true
      if (/deploy/i.test(await io.read(`${base}/${name}`))) return true
    }
  } catch {
    // Sem como saber: não marca.
  }
  return false
}

async function gitPush(io: Io, args: string[], dir: string | undefined): Promise<boolean> {
  // Opções globais do git antes do subcomando: -C <pasta>, -c k=v.
  let workDir = dir
  let i = 0
  while (i < args.length && args[i]!.startsWith('-')) {
    if (args[i] === '-C') {
      workDir = joinDir(workDir, args[i + 1] ?? '.')
      i += 2
    } else if (args[i] === '-c') {
      i += 2
    } else {
      i += 1
    }
  }
  if (args[i] !== 'push') return false
  const rest = args.slice(i + 1)
  const pos = positionals(rest, GIT_PUSH_VALUE_FLAGS)
  const refspecs = pos.slice(1)
  let branches: string[]
  if (hasFlag(rest, '--all', '--mirror')) {
    branches = ['main']
  } else {
    branches = refspecs.map(r => r.replace(/^\+/, '').split(':').pop()!.replace(/^refs\/heads\//, ''))
    if (branches.length === 0 || branches.includes('HEAD')) {
      const current = await io.run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], workDir)
      const name = current.exitCode === 0 ? current.stdout.trim() : ''
      branches = [...branches.filter(b => b !== 'HEAD'), name]
    }
  }
  if (!branches.some(b => MAIN_BRANCH.test(b))) return false
  return autoDeploy(io, workDir)
}

async function segmentHit(io: Io, tokens: string[], dir: string | undefined, depth: number): Promise<SegmentResult> {
  const t = strip(tokens)
  const exe = exeName(t[0])
  const args = t.slice(1)
  const no = { hit: false }
  const yes = { hit: true }

  if (exe === 'cd' || exe === 'set-location' || exe === 'sl' || exe === 'pushd') {
    const target = args.find(a => !a.startsWith('-') && a.toLowerCase() !== '/d')
    return target === undefined ? no : { cd: target }
  }

  if (exe === 'vercel' || exe === 'vc') {
    const pos = positionals(args, VERCEL_VALUE_FLAGS)
    const sub = pos[0]
    if (sub === 'promote' || sub === 'rollback') return yes
    const target = flagValue(args, ['--target'])
    const isProdFlag = hasFlag(args, '--prod', '--production') || (target !== undefined && PROD_ENV.test(target))
    const isDeploy = sub === undefined || sub === 'deploy' || !VERCEL_OTHER.has(sub)
    return isProdFlag && isDeploy ? yes : no
  }

  if (exe === 'wrangler') {
    const pos = positionals(args, WRANGLER_VALUE_FLAGS)
    const env = flagValue(args, ['--env', '-e'])
    if (pos[0] === 'deploy' || pos[0] === 'publish') {
      if (hasFlag(args, '--dry-run')) return no
      if (env !== undefined) return PROD_ENV.test(env) ? yes : no
      const config = flagValue(args, ['--config', '-c'])
      // Na dúvida, `wrangler deploy` sem --env é produção (é o ambiente de topo).
      return config !== undefined && STAGING_CONFIG.test(config) ? no : yes
    }
    if (pos[0] === 'pages' && pos[1] === 'deploy') {
      const branch = flagValue(args, ['--branch'])
      return branch === undefined || PAGES_PROD_BRANCH.test(branch) ? yes : no
    }
    if (pos[0] === 'secret' && (pos[1] === 'put' || pos[1] === 'bulk')) {
      return env !== undefined && PROD_ENV.test(env) ? yes : no
    }
    return no
  }

  if (exe === 'supabase') {
    const pos = positionals(args, SUPABASE_VALUE_FLAGS)
    if (pos[0] === 'db' && pos[1] === 'push') {
      return hasFlag(args, '--local', '--dry-run') ? no : yes
    }
    if (pos[0] === 'db' && pos[1] === 'reset') return hasFlag(args, '--linked') ? yes : no
    if (pos[0] === 'migration' && pos[1] === 'up') return hasFlag(args, '--linked') ? yes : no
    return no
  }

  if (exe === 'prisma') {
    const pos = positionals(args, [])
    return pos[0] === 'migrate' && pos[1] === 'deploy' ? yes : no
  }

  if (exe === 'git') {
    return (await gitPush(io, args, dir)) ? yes : no
  }

  if (exe === 'npm' || exe === 'pnpm' || exe === 'yarn' || exe === 'bun') {
    const pos = positionals(args, ['--filter', '-F', '--prefix', '-C', '--workspace', '-w', '--cwd'])
    const isRun = pos[0] === 'run' || pos[0] === 'run-script'
    const script = isRun ? pos[1] : exe === 'npm' ? undefined : pos[0]
    if (script !== undefined && PROD_SCRIPT.test(script)) return yes
    // pnpm/yarn/bun também rodam um programa do projeto: `pnpm vercel --prod`.
    if (!isRun && exe !== 'npm' && depth < 3 && pos[0] !== undefined && !PM_BUILTINS.has(pos[0])) {
      const inner = args.slice(args.indexOf(pos[0]))
      return segmentHit(io, inner, dir, depth + 1)
    }
    return no
  }

  return no
}

export async function analyze(io: Io, command: string, depth = 0): Promise<Hit[]> {
  const hits: Hit[] = []
  let dir: string | undefined
  for (const segment of splitSegments(command)) {
    let inner: string | undefined
    for (const re of DESCASCAR) {
      const m = re.exec(segment)
      if (m) inner = m[1]!.replace(/["']\s*$/, '')
    }
    if (inner !== undefined) {
      if (depth < 2) {
        for (const h of await analyze(io, inner, depth + 1)) hits.push({ ...h, dir: h.dir ?? dir })
      }
      continue
    }
    const result = await segmentHit(io, tokenize(segment), dir, 0)
    if ('cd' in result) dir = joinDir(dir, result.cd)
    else if (result.hit) hits.push({ text: segment, dir })
  }
  return hits
}
