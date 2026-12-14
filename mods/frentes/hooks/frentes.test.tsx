import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import {
  AVISO_OUTRA,
  USO,
  arquivosEmComum,
  arquivosEmConflito,
  avisoLimite,
  branchApagavel,
  chaveDoRepo,
  classificarPid,
  comandoPid,
  dentroDeFrentes,
  deveIsolar,
  escolherPorta,
  estaDentro,
  gitdirDoGitlink,
  instalador,
  lerArgs,
  lerNomesZ,
  lerOcultos,
  lerStatusZ,
  lerWorktrees,
  nomeParaFechar,
  nomeValido,
  normalizar,
  pidDoLock,
  plural,
  posicao,
  separarEnv,
  sobraSoGitlink,
  vivas,
} from './logica'

// Tudo inventado: pastas, ids e arquivos de mentira.

// O engine pode entregar o caminho com barra invertida; a letra do disco fica.
const norm = (p: string) => p.replace(/\\/g, '/')

const RAIZ = 'C:/repo/proj'
const COMUM = `${RAIZ}/.git`
const GIT_PRINCIPAL = `${COMUM}\n${COMUM}\n`
const GIT_WORKTREE = `${COMUM}/worktrees/b\n${COMUM}\n`
const WT = 'C:/repo/wt/b'
const PASTA_REGISTROS = `C:/Users/teste/.claude/frentes/${chaveDoRepo(COMUM)}`
const AGORA = 1_000_000

type Opcoes = {
  eu?: string
  instalacao?: number
  rootFalha?: boolean
  escritaFalha?: boolean
  semCasa?: boolean
  copiaFalha?: string[]
  root?: string
  ferramentaNega?: string
  // A ferramenta responde, mas a sessão continua no worktree.
  ferramentaFica?: boolean
  // Roda quando o ExitWorktree remove: simula o que o engine deixa para trás.
  aoSair?: () => void
  // O ExitWorktree diz que descartou N arquivos.
  descartadosPeloEngine?: number
  isolatePath?: string
  // A instalação de dependências fica pendurada até o teste liberar (w.liberarInstalacao).
  instalacaoTrava?: boolean
  // Processos que existem: pid -> nome da imagem.
  pids?: Record<number, string>
  // Caminhos que o fs.remove recusa (como a pasta que o shell ainda segura no Windows).
  removeFalha?: string[]
}

type Mundo = {
  id: string
  arquivos: Map<string, string>
  toasts: string[]
  leituras: string[]
  escritas: string[]
  copias: string[][]
  instalacoes: string[][]
  git: Map<string, string>
  root: string
  // Respostas dos comandos git da v0.2, pela chave `cwd|argumentos`.
  gitResp: Map<string, { code?: number; out?: string; err?: string; efeito?: () => void }>
  // env e timeout de cada comando git, pela mesma chave.
  gitInit: Map<string, { env?: Record<string, string>; timeoutMs?: number }>
  pids: Map<number, string>
  pidChamadas: string[][]
  agentes: any[]
  liberarInstalacao: (() => void) | null
  // Todo comando git que não é rev-parse, na ordem, como `cwd|argumentos`.
  gitChamadas: string[]
  // Cada `$.env.set` da sessão, na ordem; valor ausente = variável retirada.
  envSets: Array<{ name: string; value?: string }>
  ferramentas: Array<{ tool: string; action?: string; discard_changes?: boolean; campos: string[]; gitAntes: number }>
}

function mundo(on: On, opts: Opcoes = {}) {
  const w: Mundo = {
    id: opts.eu ?? 'eu',
    arquivos: new Map(),
    toasts: [],
    leituras: [],
    escritas: [],
    copias: [],
    instalacoes: [],
    git: new Map(),
    root: opts.root ?? RAIZ,
    gitResp: new Map(),
    gitInit: new Map(),
    pids: new Map(Object.entries(opts.pids ?? {}).map(([k, v]) => [Number(k), v])),
    pidChamadas: [],
    agentes: [],
    liberarInstalacao: null,
    gitChamadas: [],
    envSets: [],
    ferramentas: [],
  }
  const relogio = mock.clock(on, { now: AGORA })
  mock.store(on, {})
  mock.env(on, opts.semCasa ? {} : { USERPROFILE: 'C:\\Users\\teste' })
  on('env.set', (_, e) => {
    w.envSets.push({ name: e.name, value: e.value })
    return { value: {} }
  })
  on('command.register', () => ({ value: { command: 'frentes' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.end', (_, e) => ({ sessionId: e.sessionId }))
  on('session.id', () => ({ value: w.id }))
  on('session.root', () => {
    if (opts.rootFalha) throw new Error('root sumiu')
    return { value: w.root }
  })
  // Ferramentas de mentira: ExitWorktree registra a chamada e devolve a sessão para a pasta principal;
  // Bash devolve o id da tarefa em segundo plano; TaskStop só responde.
  on('tool.call', (_, e) => {
    const x = e as any
    if (x.tool === 'Bash' || x.tool === 'PowerShell') {
      const id = x.run_in_background ? `bg-${x.command}` : undefined
      return { result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: id } } as any
    }
    if (x.tool === 'TaskStop') {
      const id = String(x.task_id ?? x.shell_id)
      if (id.includes('nega')) return { deny: 'negado' }
      if (id.includes('erro')) return { isError: true, result: 'não existe', text: 'No task found' } as any
      return { result: { message: 'parada' } } as any
    }
    w.ferramentas.push({ tool: x.tool, action: x.action, discard_changes: x.discard_changes, campos: Object.keys(x).filter(k => k === 'action' || k === 'discard_changes'), gitAntes: w.gitChamadas.length })
    if (opts.ferramentaNega !== undefined) return { deny: opts.ferramentaNega }
    if (!opts.ferramentaFica) {
      // O engine tira a sessão do worktree e o remove: o git deixa de listá-lo.
      w.root = RAIZ
      w.gitResp.set(`${RAIZ}|worktree list --porcelain`, { out: `worktree ${RAIZ}\nHEAD aaa111\nbranch refs/heads/main\n\n` })
      opts.aoSair?.()
    }
    return { result: { discardedFiles: opts.descartadosPeloEngine ?? 0 } } as any
  })
  on('agent.list', () => ({ value: w.agentes }) as any)
  on('prompt.compose', () => ({ sections: [] }))
  on('vcs.isolate', () => ({ path: opts.isolatePath ?? 'C:\\repo\\wt\\b', vcs: 'git' }))
  on('ui.toast', (_, e) => {
    w.toasts.push(e.text)
    return { value: undefined }
  })
  on('process.run', (_, e) => {
    const ok = (exitCode: number) => ({ value: { exitCode, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })
    if (e.argv[0] === 'git') {
      if (!e.argv.includes('--path-format=absolute')) {
        const chave = `${norm(e.init?.cwd ?? '')}|${e.argv.slice(1).join(' ')}`
        w.gitChamadas.push(chave)
        w.gitInit.set(chave, { env: e.init?.env, timeoutMs: e.init?.timeoutMs })
        const r = w.gitResp.get(chave) ?? (e.argv[1] === 'show-ref' ? { code: 1 } : undefined)
        r?.efeito?.()
        return { value: { exitCode: r?.code ?? 0, stdout: r?.out ?? '', stderr: r?.err ?? '', isStdoutTruncated: false, isStderrTruncated: false } }
      }
      const saida = w.git.get(norm(e.init?.cwd ?? ''))
      if (saida === undefined) return ok(128)
      return { value: { exitCode: 0, stdout: saida, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
    }
    if (e.argv[0] === 'tasklist' || e.argv[0] === 'ps') {
      w.pidChamadas.push([...e.argv])
      const pid = Number(e.argv[0] === 'tasklist' ? String(e.argv[2]).replace('PID eq ', '') : e.argv[2])
      const imagem = w.pids.get(pid)
      const saida = imagem === undefined ? 'INFO: No tasks are running which match the specified criteria.\r\n' : `"${imagem}","${pid}","Console","1","50,000 K"\r\n`
      return { value: { exitCode: 0, stdout: saida, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
    }
    if (e.argv[2] === 'copy' || e.argv[0] === 'cp') {
      w.copias.push([...e.argv])
      const destino = norm(String(e.argv[e.argv.length - 1]))
      if ((opts.copiaFalha ?? []).some(n => destino.endsWith(`/${n}`))) return ok(1)
      w.arquivos.set(destino, '')
      return ok(0)
    }
    w.instalacoes.push([...e.argv])
    if (opts.instalacaoTrava) return new Promise(res => (w.liberarInstalacao = () => res(ok(0)))) as any
    if ((opts.instalacao ?? 0) === 0) w.arquivos.set(`${WT}/node_modules/.marca`, '')
    return ok(opts.instalacao ?? 0)
  })
  on('fs.write', (_, e) => {
    if (opts.escritaFalha) throw new Error('disco cheio')
    w.escritas.push(norm(e.path))
    w.arquivos.set(norm(e.path), e.text)
    return { value: undefined }
  })
  on('fs.rename', (_, e) => {
    const t = w.arquivos.get(norm(e.from))
    if (t === undefined) throw new Error('ENOENT')
    w.arquivos.delete(norm(e.from))
    w.arquivos.set(norm(e.to), t)
    return { value: undefined }
  })
  on('fs.remove', (_, e) => {
    if ((opts.removeFalha ?? []).includes(norm(e.path))) throw new Error('EBUSY: resource busy')
    w.arquivos.delete(norm(e.path))
    return { value: undefined }
  })
  on('fs.exists', (_, e) => {
    const p = norm(e.path)
    return { value: w.arquivos.has(p) || [...w.arquivos.keys()].some(k => k.startsWith(`${p}/`)) }
  })
  on('fs.list', (_, e) => {
    const pasta = norm(e.path)
    return {
      value: [...w.arquivos.keys()]
        .filter(p => p.startsWith(`${pasta}/`))
        .map(p => ({ name: p.slice(pasta.length + 1), kind: 'file', size: 1, mtimeMs: 0, isLink: false })),
    }
  })
  on('fs.read', (_, e) => {
    w.leituras.push(norm(e.path))
    const t = w.arquivos.get(norm(e.path))
    if (t === undefined) throw new Error('ENOENT')
    return { value: t }
  })
  w.git.set(RAIZ, GIT_PRINCIPAL)
  if (w.root !== RAIZ) w.git.set(w.root, GIT_WORKTREE)
  return { w, relogio }
}

type Semente = { inicio: number; vistoEm?: number; worktree?: boolean; porta?: number; cwd?: string }
function outra(w: Mundo, id: string, s: Semente) {
  w.arquivos.set(
    `${PASTA_REGISTROS}/${id}.json`,
    JSON.stringify({ cwd: s.cwd ?? RAIZ, inicio: s.inicio, vistoEm: s.vistoEm ?? AGORA - 5_000, worktree: s.worktree ?? false, porta: s.porta }),
  )
}

function meuRegistro(w: Mundo, id = w.id): any {
  const t = w.arquivos.get(`${PASTA_REGISTROS}/${id}.json`)
  return t === undefined ? undefined : JSON.parse(t)
}

async function iniciar($: any, relogio: { settle: () => Promise<void> }) {
  await $.session.start({ cwd: RAIZ, surface: 'terminal', isInteractive: true })
  await relogio.settle()
}

const ENTRADA = { model: 'm', promptModel: 'm', surfaces: ['terminal'], tools: [], outputStyle: null, traits: [] } as any

function cmd($: any, args = ''): Promise<any> {
  return $.command.run({ command: 'frentes', args, origin: { kind: 'composer' }, presentation: {} })
}

async function secoes($: any, id = 'frentes:outra-sessao'): Promise<Array<{ id: string; text: string; scope: string }>> {
  const r = await $.prompt.compose(ENTRADA)
  return r.sections.filter((s: { id: string }) => s.id === id)
}

test('1 sessão sozinha: grava o registro com a porta 3000 e nada mais acontece', async ($, on) => {
  const { w, relogio } = mundo(on)
  await iniciar($, relogio)
  expect(w.toasts.length).toBe(0)
  expect((await secoes($)).length).toBe(0)
  const reg = meuRegistro(w)
  expect(reg.cwd).toBe(RAIZ)
  expect(reg.inicio).toBe(AGORA)
  expect(reg.porta).toBe(3000)
  expect(reg.worktree).toBe(false)
  // A troca atômica não deixa o temporário para trás.
  expect([...w.arquivos.keys()].some(k => k.endsWith('.tmp'))).toBe(false)
})

test('sessão mais nova na pasta principal: toast e seção no prompt, com a porta 3001', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  await iniciar($, relogio)
  expect(w.toasts).toEqual([AVISO_OUTRA])
  const s = await secoes($)
  expect(s.length).toBe(1)
  expect(s[0]?.scope).toBe('session')
  expect(s[0]?.text).toContain('EnterWorktree')
  expect(s[0]?.text).toContain('Use a porta 3001 no servidor de desenvolvimento desta frente.')
})

test('a mais antiga da pasta principal não recebe a ordem (2 sessões abertas juntas)', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'nova', { inicio: 2_000_000, porta: 3000 })
  await iniciar($, relogio)
  expect(w.toasts.length).toBe(0)
  expect((await secoes($)).length).toBe(0)
})

test('A abre, B abre no worktree: A não recebe instrução e B não conta como frente da pasta', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'b', { inicio: 1_500_000, worktree: true, porta: 3001 })
  await iniciar($, relogio)
  expect(w.toasts.length).toBe(0)
  expect((await secoes($)).length).toBe(0)
  expect(deveIsolar(vivas([{ id: 'a', cwd: '/x', inicio: 1, vistoEm: AGORA, worktree: false }, { id: 'b', cwd: '/x', inicio: 2, vistoEm: AGORA, worktree: true }], AGORA), 'a', false)).toBe(false)
})

test('sessão no worktree: sem toast, sem instrução da pasta, com a seção estável do worktree', async ($, on) => {
  const { w, relogio } = mundo(on)
  w.git.set(RAIZ, GIT_WORKTREE)
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  await iniciar($, relogio)
  expect(w.toasts.length).toBe(0)
  expect((await secoes($)).length).toBe(0)
  const s = await secoes($, 'frentes:worktree')
  expect(s.length).toBe(1)
  expect(s[0]?.text).toContain('Porta do servidor de desenvolvimento: 3001.')
  expect(s[0]?.text).toContain('roda em segundo plano')
  expect(meuRegistro(w).worktree).toBe(true)
})

test('o texto da seção fica travado depois da 1ª injeção', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  await iniciar($, relogio)
  const antes = (await secoes($))[0]?.text
  expect(antes).toBeDefined()
  w.arquivos.delete(`${PASTA_REGISTROS}/primeira.json`)
  await relogio.advance(60_000)
  const depois = (await secoes($))[0]?.text
  expect(depois).toBe(antes)
})

test('o limite diz o número real de frentes', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'a', { inicio: 100_000, porta: 3000 })
  outra(w, 'b', { inicio: 200_000, porta: 3001 })
  outra(w, 'c', { inicio: 300_000, porta: 3002 })
  await iniciar($, relogio)
  expect(w.toasts).toContain(avisoLimite(4))
  expect(w.toasts).toContain('frentes: 4 frentes abertas neste projeto. A regra é no máximo 3.')
})

test('5 frentes: o aviso diz 5', async ($, on) => {
  const { w, relogio } = mundo(on)
  for (const [i, id] of ['a', 'b', 'c', 'd'].entries()) outra(w, id, { inicio: 100_000 * (i + 1), porta: 3000 + i })
  await iniciar($, relogio)
  expect(w.toasts).toContain('frentes: 5 frentes abertas neste projeto. A regra é no máximo 3.')
  expect(avisoLimite(1)).toContain('1 frente aberta')
})

test('3ª sessão não dispara o aviso de limite', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'a', { inicio: 100_000, porta: 3000 })
  outra(w, 'b', { inicio: 200_000, porta: 3001 })
  await iniciar($, relogio)
  expect(w.toasts).toEqual([AVISO_OUTRA])
})

test('sessão morta há mais de 90 s não conta', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'morta', { inicio: 100_000, vistoEm: AGORA - 91_000, porta: 3000 })
  await iniciar($, relogio)
  expect(w.toasts.length).toBe(0)
  expect((await secoes($)).length).toBe(0)
})

test('registro com mais de 1 dia é apagado', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'fossil', { inicio: 1, vistoEm: AGORA - 2 * 24 * 3600 * 1000 })
  await iniciar($, relogio)
  expect(w.arquivos.has(`${PASTA_REGISTROS}/fossil.json`)).toBe(false)
})

test('porta livre: com B em 3001, a nova sessão fica com 3000', async ($, on) => {
  const { w, relogio } = mundo(on, { eu: 'c' })
  outra(w, 'b', { inicio: 200_000, porta: 3001 })
  await iniciar($, relogio)
  expect(meuRegistro(w).porta).toBe(3000)
  expect(escolherPorta([{ id: 'a', cwd: '/', inicio: 1, vistoEm: 1, porta: 3000 }, { id: 'b', cwd: '/', inicio: 2, vistoEm: 1, porta: 3001 }], 'z')).toBe(3002)
})

test('a batida de 30 s mantém o registro vivo e preserva o início', async ($, on) => {
  const { w, relogio } = mundo(on)
  await iniciar($, relogio)
  await relogio.advance(30_000)
  await relogio.advance(30_000)
  const reg = meuRegistro(w)
  expect(reg.inicio).toBe(AGORA)
  expect(reg.vistoEm).toBe(AGORA + 60_000)
})

test('o fim da sessão apaga o registro e para a batida', async ($, on) => {
  const { w, relogio } = mundo(on)
  await iniciar($, relogio)
  await $.session.end({ reason: 'other', sessionId: 'eu', resume: {} } as any)
  expect(w.arquivos.has(`${PASTA_REGISTROS}/eu.json`)).toBe(false)
  await relogio.advance(60_000)
  expect(w.arquivos.has(`${PASTA_REGISTROS}/eu.json`)).toBe(false)
})

test('/clear: apaga o arquivo velho, grava com o id novo e o timer segue', async ($, on) => {
  const { w, relogio } = mundo(on)
  await iniciar($, relogio)
  await $.session.end({ reason: 'clear', sessionId: 'eu', resume: {} } as any)
  w.id = 'novo'
  await relogio.settle()
  expect(w.arquivos.has(`${PASTA_REGISTROS}/eu.json`)).toBe(false)
  expect(meuRegistro(w, 'novo')).toBeDefined()
  expect(meuRegistro(w, 'novo').inicio).toBe(AGORA)
  await relogio.advance(30_000)
  await relogio.advance(30_000)
  expect(meuRegistro(w, 'novo').vistoEm).toBe(AGORA + 60_000)
})

test('/frentes off para de gravar; on volta', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  await iniciar($, relogio)
  const lista = await cmd($)
  expect(lista.text).toContain('2 de 3 frentes')
  expect(lista.text).toContain('esta sessão')
  expect(lista.text).toContain('pasta principal')

  const off = await cmd($, 'off')
  expect(off.text).toContain('desligado')
  expect(w.arquivos.has(`${PASTA_REGISTROS}/eu.json`)).toBe(false)
  await relogio.advance(90_000)
  expect(w.arquivos.has(`${PASTA_REGISTROS}/eu.json`)).toBe(false)
  expect((await secoes($)).length).toBe(0)

  const lig = await cmd($, 'on')
  expect(lig.text).toContain('ligado')
  expect(meuRegistro(w)).toBeDefined()
  await relogio.advance(30_000)
  expect(meuRegistro(w).vistoEm).toBe(AGORA + 90_000 + 30_000)
})

test('vcs.isolate: copia os .env por processo, sem ler nem gravar pelo módulo, e instala', async ($, on) => {
  const { w, relogio } = mundo(on)
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  w.arquivos.set(`${RAIZ}/.env`, 'SEGREDO=nao-deve-ser-lido')
  w.arquivos.set(`${RAIZ}/.env.local`, 'SEGREDO=nao-deve-ser-lido')
  w.arquivos.set(`${WT}/pnpm-lock.yaml`, 'lock')
  await iniciar($, relogio)
  w.toasts.length = 0
  w.leituras.length = 0
  w.escritas.length = 0

  const r: any = await $.vcs.isolate({ name: 'b', from: RAIZ, for: 'session', base: 'head' })
  await relogio.settle()

  expect(r.path).toBe('C:\\repo\\wt\\b')
  expect(w.copias).toEqual([
    ['cmd', '/c', 'copy', '/Y', 'C:\\repo\\proj\\.env', 'C:\\repo\\wt\\b\\.env'],
    ['cmd', '/c', 'copy', '/Y', 'C:\\repo\\proj\\.env.local', 'C:\\repo\\wt\\b\\.env.local'],
  ])
  expect(w.leituras.some(p => p.includes('.env'))).toBe(false)
  expect(w.escritas.some(p => p.includes('.env'))).toBe(false)
  expect(w.toasts.join(' ')).not.toContain('SEGREDO')
  expect(w.toasts[0]).toContain('Porta 3001')
  expect(w.toasts[0]).toContain('Copiei: .env, .env.local.')
  expect(w.instalacoes).toEqual([['cmd', '/c', 'pnpm', 'install', '--frozen-lockfile']])
  expect(w.toasts[w.toasts.length - 1]).toContain('dependências instaladas')

  // Repetição para o mesmo nome: não recopia e não reinstala.
  await $.vcs.isolate({ name: 'b', from: RAIZ, for: 'session', base: 'head' })
  await relogio.settle()
  expect(w.copias.length).toBe(2)
  expect(w.instalacoes.length).toBe(1)
})

test('vcs.isolate: instalação que falha e cópia que falha viram toast, sem derrubar nada', async ($, on) => {
  const { w, relogio } = mundo(on, { instalacao: 1, copiaFalha: ['.env.local'] })
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  w.arquivos.set(`${RAIZ}/.env`, 'x')
  w.arquivos.set(`${RAIZ}/.env.local`, 'x')
  w.arquivos.set(`${WT}/package-lock.json`, 'lock')
  await iniciar($, relogio)
  w.toasts.length = 0
  const r: any = await $.vcs.isolate({ name: 'b', from: RAIZ, for: 'session', base: 'head' })
  await relogio.settle()
  expect(r.path).toBe('C:\\repo\\wt\\b')
  expect(w.toasts[0]).toContain('Copiei: .env.')
  expect(w.toasts[0]).toContain('Não consegui copiar: .env.local.')
  expect(w.instalacoes[0]).toEqual(['cmd', '/c', 'npm', 'ci'])
  expect(w.toasts[w.toasts.length - 1]).toContain('falhou (código 1)')
})

test('pasta sem git: nada acontece', async ($, on) => {
  const { w, relogio } = mundo(on)
  w.git.clear()
  await iniciar($, relogio)
  expect(w.arquivos.size).toBe(0)
  expect(w.toasts.length).toBe(0)
  expect((await secoes($)).length).toBe(0)
})

test('sem USERPROFILE e sem HOME: não grava nada', async ($, on) => {
  const { w, relogio } = mundo(on, { semCasa: true })
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  const antes = w.arquivos.size
  await iniciar($, relogio)
  expect(w.arquivos.size).toBe(antes)
  expect(w.escritas.length).toBe(0)
  expect(w.toasts.length).toBe(0)
})

test('erro interno passa pelo .catch do hook: o prompt e o comando seguem', async ($, on) => {
  const { w, relogio } = mundo(on, { rootFalha: true })
  const c = await $.prompt.compose(ENTRADA)
  expect(Array.isArray(c.sections)).toBe(true)
  expect(c.sections.length).toBe(0)
  const t = await cmd($)
  expect(t.text).toContain('não consegui')
  await iniciar($, relogio)
  expect(w.toasts.length).toBe(0)
})

test('erro ao gravar o registro: a sessão segue', async ($, on) => {
  const { w, relogio } = mundo(on, { escritaFalha: true })
  const r: any = await $.session.start({ cwd: RAIZ, surface: 'terminal', isInteractive: true })
  await relogio.settle()
  expect(r.cwd).toBe(RAIZ)
  expect(w.toasts.length).toBe(0)
})

test('lógica pura: chave, vivas, posição, instalador', () => {
  expect(chaveDoRepo('C:\\Repo\\Proj\\.git')).toBe(chaveDoRepo('c:/repo/proj/.git/'))
  expect(chaveDoRepo('C:/repo/a/.git')).not.toBe(chaveDoRepo('C:/repo/b/.git'))
  const lista = vivas(
    [
      { id: 'z', cwd: '/x', inicio: 2, vistoEm: 100_000 },
      { id: 'a', cwd: '/x', inicio: 1, vistoEm: 100_000 },
      { id: 'velha', cwd: '/x', inicio: 0, vistoEm: 1 },
    ],
    100_000 + 90_000,
  )
  expect(lista.map(v => v.id)).toEqual(['a', 'z'])
  expect(posicao(lista, 'z')).toBe(2)
  expect(deveIsolar(lista, 'a', false)).toBe(false)
  expect(deveIsolar(lista, 'z', false)).toBe(true)
  expect(deveIsolar(lista, 'z', true)).toBe(false)
  expect(instalador(['yarn.lock'], false)?.argv).toEqual(['yarn', 'install', '--frozen-lockfile'])
  expect(instalador(['pnpm-lock.yaml', 'package-lock.json'], true)?.gerenciador).toBe('pnpm')
  expect(instalador(['package.json'], true)).toBe(null)
})

// ---- v0.2: /frentes juntar e /frentes fechar ----

const WTB = `${RAIZ}/.claude/worktrees/b`
const ST = 'status --porcelain=v1 -z --untracked-files=all'
const REF_P = 'refs/heads/main'
const REF_F = 'refs/heads/worktree-b'
const SHA_F = 'abc123def4567890abc123def4567890abc12345'

const z = (...entradas: string[]) => `${entradas.join('\0')}\0`

type Resp = { code?: number; out?: string; err?: string; efeito?: () => void }

function lista(extra: { lockB?: string; branchB?: string; wtB?: string } = {}) {
  const branchB = extra.branchB ?? 'worktree-b'
  const lock = extra.lockB === undefined ? '' : extra.lockB === '' ? 'locked\n' : `locked ${extra.lockB}\n`
  return `worktree ${RAIZ}\nHEAD aaa111\nbranch refs/heads/main\n\nworktree ${extra.wtB ?? WTB}\nHEAD bbb222\nbranch refs/heads/${branchB}\n${lock}\n`
}

type Cenario = {
  lista?: string
  statusWt?: string
  contagem?: string
  diff?: string
  statusPrincipal?: string
  mergeTree?: Resp
  head?: string
  merge?: Resp
  abort?: Resp
  wt?: string
}

const K = {
  lista: `${RAIZ}|worktree list --porcelain`,
  stWt: `${WTB}|${ST}`,
  rp: `${RAIZ}|rev-parse --verify ${REF_F}^{commit}`,
  rl: `${RAIZ}|rev-list --count ${REF_P}..${SHA_F} --`,
  // Contagem das checagens de fechar: pela branch, não pelo sha.
  rlF: `${RAIZ}|rev-list --count ${REF_P}..${REF_F} --`,
  lsFiles: `${WTB}|ls-files -v -z`,
  showRefB: `${RAIZ}|show-ref --verify --quiet refs/heads/b`,
  prune: `${RAIZ}|worktree prune`,
  mergeHead: `${RAIZ}|rev-parse --verify -q MERGE_HEAD`,
  diff: `${RAIZ}|diff --name-only -z --no-renames ${REF_P}...${SHA_F} --`,
  stPr: `${RAIZ}|${ST}`,
  mt: `${RAIZ}|merge-tree --write-tree --name-only -z ${REF_P} ${SHA_F}`,
  head: `${RAIZ}|symbolic-ref -q HEAD`,
  merge: `${RAIZ}|merge --no-edit -m Merge branch 'worktree-b' ${SHA_F}`,
  abort: `${RAIZ}|merge --abort`,
  unlock: `${RAIZ}|worktree unlock -- ${WTB}`,
  remove: `${RAIZ}|worktree remove -- ${WTB}`,
  force: `${RAIZ}|worktree remove --force -- ${WTB}`,
  force2: `${RAIZ}|worktree remove --force --force -- ${WTB}`,
  branchD: `${RAIZ}|branch -d -- worktree-b`,
  branchDD: `${RAIZ}|branch -D -- worktree-b`,
  showRef: `${RAIZ}|show-ref --verify --quiet ${REF_F}`,
}

function cenario(w: Mundo, c: Cenario = {}) {
  const set = (chave: string, r: Resp) => w.gitResp.set(chave, r)
  set(K.lista, { out: c.lista ?? lista() })
  set(c.wt === undefined ? K.stWt : `${c.wt}|${ST}`, { out: c.statusWt ?? '' })
  set(K.rp, { out: `${SHA_F}\n` })
  set(K.rl, { out: c.contagem ?? '2\n' })
  set(K.rlF, { out: c.contagem ?? '2\n' })
  set(K.lsFiles, { out: '' })
  set(K.diff, { out: c.diff ?? z('a.txt', 'b.txt') })
  set(K.stPr, { out: c.statusPrincipal ?? '' })
  set(K.mt, c.mergeTree ?? { out: 'treeoid\0' })
  set(K.head, { out: c.head ?? 'refs/heads/main\n' })
  set(K.merge, c.merge ?? { out: 'Merge made by the ort strategy.\n' })
  set(K.abort, c.abort ?? {})
  set(K.showRef, { code: 1 })
}

const SEQ_ATE_MERGE_TREE = [K.lista, K.rp, K.stWt, K.rl, K.diff, K.stPr, K.mt]
// Inspeção de uma frente chamada b na branch worktree-b: status, ls-files, show-ref da branch b, contagem.
const INSP = [K.stWt, K.lsFiles, K.showRefB, K.rlF]
const SEQ_JUNTAR = [...SEQ_ATE_MERGE_TREE, K.head, K.merge]

// Comandos que mudam algo no repositório (merge, remove, branch, commit...), fora a previsão do merge-tree.
const mudou = (w: Mundo) =>
  w.gitChamadas.filter(c => /\|(merge --|merge [^-]|worktree remove|worktree unlock|branch -|commit|add|reset|checkout|stash)/.test(c))

test('juntar: mudança não salva no worktree recusa, lista até 10 arquivos e não faz commit nem merge', async ($, on) => {
  const { w } = mundo(on)
  const muitos = Array.from({ length: 12 }, (_, i) => ` M src/arq${i + 1}.ts`)
  cenario(w, { statusWt: z(...muitos) })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('mudança não salva em 12 arquivos')
  expect(r.text).toContain('- src/arq10.ts')
  expect(r.text).not.toContain('src/arq11.ts')
  expect(r.text).toContain('... e mais 2 arquivos')
  expect(r.text).toContain('Faça o commit e rode /frentes juntar de novo.')
  expect(r.text.startsWith('frentes:')).toBe(false)
  expect(r.context).toBeUndefined()
  expect(w.gitChamadas).toEqual([K.lista, K.rp, K.stWt])
  expect(mudou(w)).toEqual([])
})

test('juntar: nome com acento vem inteiro pela saída -z, e 1 arquivo usa o singular', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z('?? ação.txt') })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('mudança não salva em 1 arquivo:')
  expect(r.text).toContain('- ação.txt')
  expect(r.text).not.toContain('\\')
})

test('juntar: renomeação em -z traz os dois nomes, inclusive nome com " -> "', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z('R  novo -> x.ts', 'velho.ts') })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('mudança não salva em 2 arquivos')
  expect(r.text).toContain('- novo -> x.ts')
  expect(r.text).toContain('- velho.ts')
})

test('juntar: conflito previsto não toca na pasta principal e devolve o recado ao modelo', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { mergeTree: { code: 1, out: 'treeoid\0ação.txt\0src/y.ts\0\0CONFLICT (content): Merge conflict in ação.txt\n\0' } })
  const r = await cmd($, 'juntar')
  expect(r.text).toContain('2 arquivos em conflito')
  expect(r.text).toContain('- ação.txt')
  expect(r.text).toContain('- src/y.ts')
  expect(r.text).not.toContain('CONFLICT (content)')
  expect(r.text).toContain('Não mexi na pasta principal.')
  expect(r.context?.length).toBe(1)
  expect(r.context?.[0]).toContain('git merge main')
  expect(r.context?.[0]).toContain(WTB)
  expect(r.context?.[0]).toContain('ação.txt, src/y.ts')
  expect(r.context?.[0]).toContain('/frentes juntar de novo')
  expect(w.gitChamadas).toEqual(SEQ_ATE_MERGE_TREE)
  expect(mudou(w)).toEqual([])
})

test('juntar: merge-tree com código 2 ou mais é erro do git, não conflito', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { mergeTree: { code: 2, err: 'fatal: coisa estranha\n' } })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('git merge-tree falhou: fatal: coisa estranha')
  expect(r.context).toBeUndefined()
  expect(w.gitChamadas).toEqual(SEQ_ATE_MERGE_TREE)
})

test('juntar: merge limpo roda na pasta principal, sem prompt, com timeout de 120 s, e sugere fechar', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  const r = await cmd($, 'juntar b')
  expect(w.gitChamadas).toEqual(SEQ_JUNTAR)
  expect(w.gitInit.get(K.merge)).toEqual({ env: { GIT_TERMINAL_PROMPT: '0' }, timeoutMs: 120_000 })
  expect(w.gitInit.get(K.mt)?.env).toEqual({ GIT_TERMINAL_PROMPT: '0' })
  expect(r.text).toContain('Juntei 2 commits de "worktree-b" em "main".')
  expect(r.text).toContain('rode /frentes fechar b.')
  expect(r.text).not.toContain('outra sessão')
  expect(r.context).toBeUndefined()
})

test('juntar: a pasta principal que saiu da branch conferida não recebe o merge', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { head: 'refs/heads/outra\n' })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('não está mais na branch "main"')
  expect(w.gitChamadas).toEqual([...SEQ_ATE_MERGE_TREE, K.head])
})

test('juntar: com outra sessão viva na pasta principal, avisa que os arquivos dela mudaram', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { contagem: '1\n' })
  outra(w, 'viva', { inicio: 100_000, porta: 3000 })
  outra(w, 'morta', { inicio: 100_000, vistoEm: AGORA - 200_000, porta: 3001 })
  outra(w, 'noutro', { inicio: 100_000, cwd: WTB, worktree: true, porta: 3002 })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('Juntei 1 commit de')
  expect(r.text).toContain('1 outra sessão viva trabalha na pasta principal, e os arquivos dela mudaram.')
})

test('juntar: merge que falha e deixou MERGE_HEAD é desfeito (abort), e o texto diz o estado real', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, {
    merge: { code: 1, err: 'error: algo deu errado\nsegunda linha\n', efeito: () => w.arquivos.set(`${COMUM}/MERGE_HEAD`, 'x') },
  })
  w.gitResp.set(K.mergeHead, { out: `${SHA_F}\n` })
  const r = await cmd($, 'juntar b')
  expect(w.gitChamadas).toEqual([...SEQ_JUNTAR, K.mergeHead, K.abort])
  expect(r.text).toContain('O merge falhou e eu o desfiz: error: algo deu errado')
  expect(r.text).not.toContain('segunda linha')
})

test('juntar: merge que falha sem criar MERGE_HEAD não roda abort', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { merge: { code: 1, err: 'error: seus arquivos locais seriam sobrescritos\n' } })
  const r = await cmd($, 'juntar b')
  expect(w.gitChamadas).toEqual(SEQ_JUNTAR)
  expect(r.text).toContain('O merge não começou e não ficou merge em andamento: error: seus arquivos locais')
})

test('juntar: se o abort também falha, o texto diz que a principal pode estar em merge', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, {
    merge: { code: 1, err: 'error: x\n', efeito: () => w.arquivos.set(`${COMUM}/MERGE_HEAD`, 'x') },
    abort: { code: 128, err: 'fatal: abort quebrou\n' },
  })
  w.gitResp.set(K.mergeHead, { out: `${SHA_F}\n` })
  const r = await cmd($, 'juntar b')
  expect(w.gitChamadas).toEqual([...SEQ_JUNTAR, K.mergeHead, K.abort])
  expect(r.text).toContain('O merge falhou (error: x) e o abort também (fatal: abort quebrou)')
  expect(r.text).toContain('confira com git status')
})

test('juntar: 0 commits fora da principal vira "nada a juntar", sem merge', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('Nada a juntar')
  expect(w.gitChamadas).toEqual([K.lista, K.rp, K.stWt, K.rl])
})

test('juntar: arquivo com acento no diff -z bate com o status -z da principal', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { diff: z('ação.txt'), statusPrincipal: z(' M ação.txt') })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('- ação.txt')
  expect(w.gitChamadas).toEqual([K.lista, K.rp, K.stWt, K.rl, K.diff, K.stPr])
})

test('juntar: HEAD solto no worktree recusa', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: `worktree ${RAIZ}\nHEAD aaa\nbranch refs/heads/main\n\nworktree ${WTB}\nHEAD bbb\ndetached\n\n` })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('HEAD solto')
  expect(w.gitChamadas).toEqual([K.lista])
})

test('juntar: erro do git vira texto claro, sem exceção', async ($, on) => {
  const { w } = mundo(on)
  w.gitResp.set(K.lista, { code: 128, err: 'fatal: não deu\n' })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('git worktree list falhou: fatal: não deu')
})

// ---- fechar na sessão em worktree ----

const SEQ_A = [K.lista, ...INSP]
const CONFERE = [K.prune, K.lista, K.showRef]

test('fechar limpo no worktree: ExitWorktree remove com discard_changes só depois das checagens, e confere o que sobrou', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await iniciar($, relogio)
  expect(meuRegistro(w).worktree).toBe(true)
  const r = await cmd($, 'fechar')
  // As 5 chamadas do git (lista, status, ls-files, show-ref, rev-list) vêm antes da chamada da ferramenta.
  expect(w.ferramentas).toEqual([{ tool: 'ExitWorktree', action: 'remove', discard_changes: true, campos: ['action', 'discard_changes'], gitAntes: 5 }])
  expect(w.gitChamadas).toEqual([...SEQ_A, ...CONFERE])
  expect(mudou(w)).toEqual([])
  expect(r.text).toContain('Fechei o worktree desta sessão.')
  expect(r.text).toContain('O git não lista mais o worktree.')
  expect(r.text).toContain('A branch "worktree-b" não existe mais.')
  expect(r.text).not.toContain('Descartei')
  expect(r.text).not.toContain('pasta')
  expect(meuRegistro(w).worktree).toBe(false)
  expect(meuRegistro(w).cwd).toBe(RAIZ)
})

test('fechar sujo no worktree: recusa, lista e sugere juntar ou descartar, sem chamar a ferramenta', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { statusWt: z(' M a.txt'), contagem: '1\n' })
  const r = await cmd($, 'fechar')
  expect(w.ferramentas).toEqual([])
  expect(r.text).toContain('Mudança não salva em 1 arquivo:')
  expect(r.text).toContain('- a.txt')
  expect(r.text).toContain('1 commit ainda não está em "main".')
  expect(r.text).toContain('/frentes juntar')
  expect(r.text).toContain('/frentes fechar descartar')
  expect(w.gitChamadas).toEqual(SEQ_A)
})

test('fechar com commits fora da principal recusa mesmo com o worktree limpo, sem discard_changes', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '3\n' })
  const r = await cmd($, 'fechar')
  expect(w.ferramentas).toEqual([])
  expect(r.text).toContain('3 commits ainda não estão em "main".')
})

test('fechar descartar no worktree: lista o que se perde e chama com discard_changes: true', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { statusWt: z(' M a.txt', '?? b.txt'), contagem: '1\n' })
  const r = await cmd($, 'fechar descartar')
  expect(w.ferramentas).toEqual([{ tool: 'ExitWorktree', action: 'remove', discard_changes: true, campos: ['action', 'discard_changes'], gitAntes: 5 }])
  expect(r.text).toContain('Descartei mudança não salva em 2 arquivos e 1 commit fora de "main".')
})

test('fechar no worktree com só .env copiado: não conta como sujeira e o texto diz que o .env foi junto', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { statusWt: z('?? .env'), contagem: '0\n' })
  hashIguais(w, '.env')
  const r = await cmd($, 'fechar')
  expect(w.ferramentas.length).toBe(1)
  expect(r.text).toContain('Removi também .env: cópia da principal, não rastreada.')
})

test('fechar: branch worktree-<nome> que sobrou depois do engine cai com -d', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.gitResp.set(K.showRef, { code: 0 }) })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(w.gitChamadas).toEqual([...SEQ_A, ...CONFERE, K.branchD])
  expect(r.text).toContain('Apaguei a branch "worktree-b".')
})

test('fechar descartar: branch que sobrou cai com -D', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.gitResp.set(K.showRef, { code: 0 }) })
  const { w } = m
  cenario(w, { statusWt: z(' M a.txt'), contagem: '1\n' })
  await cmd($, 'fechar descartar')
  expect(w.gitChamadas).toEqual([...SEQ_A, ...CONFERE, K.branchDD])
})

test('fechar: branch que sobrou e não segue o padrão fica, e o texto diz isso', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.gitResp.set(`${RAIZ}|show-ref --verify --quiet refs/heads/feature/x`, { code: 0 }) })
  const { w } = m
  cenario(w, { lista: lista({ branchB: 'feature/x' }) })
  w.gitResp.set(`${RAIZ}|rev-list --count ${REF_P}..refs/heads/feature/x --`, { out: '0\n' })
  w.gitResp.set(`${RAIZ}|show-ref --verify --quiet refs/heads/feature/x`, { code: 1 })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Mantive a branch "feature/x": ela não se chama worktree-b nem b.')
  expect(w.gitChamadas.some(c => c.includes('|branch '))).toBe(false)
})

test('fechar: branch -d que falha diz que a branch ficou', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.gitResp.set(K.showRef, { code: 0 }) })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  w.gitResp.set(K.branchD, { code: 1, err: 'error: the branch is not fully merged\n' })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('A branch "worktree-b" ficou: error: the branch is not fully merged')
})

test('fechar: pasta vazia que sobra roda prune e diz que some quando a aba fechar', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.arquivos.set(WTB, '') })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(w.gitChamadas).toEqual([...SEQ_A, ...CONFERE])
  expect(r.text).toContain(`A pasta vazia ${WTB} sobrou`)
  expect(r.text).toContain('Ela some quando a aba fechar.')
})

test('fechar: se o git ainda lista o worktree, o texto não afirma que ele sumiu e nada mais roda', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.gitResp.set(K.lista, { out: lista() }) })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain(`O git ainda lista o worktree em ${WTB}.`)
  expect(r.text).not.toContain('não lista mais')
  expect(w.gitChamadas).toEqual([...SEQ_A, K.prune, K.lista])
})

test('fechar: ferramenta que nega vira texto, sem tocar no git nem no registro', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB, ferramentaNega: 'sem permissão' })
  cenario(w, { contagem: '0\n' })
  await iniciar($, relogio)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Não consegui sair do worktree: sem permissão')
  expect(w.gitChamadas).toEqual(SEQ_A)
  expect(meuRegistro(w).worktree).toBe(true)
})

test('fechar: ferramenta que responde mas deixa a sessão no worktree: para e não afirma nada', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB, ferramentaFica: true })
  cenario(w, { contagem: '0\n' })
  await iniciar($, relogio)
  const r = await cmd($, 'fechar')
  expect(w.ferramentas.length).toBe(1)
  expect(r.text).toContain('a sessão continua dentro do worktree')
  expect(w.gitChamadas).toEqual(SEQ_A)
  expect(meuRegistro(w).worktree).toBe(true)
})

test('fechar: worktree da sessão fora de .claude/worktrees não é tocado', async ($, on) => {
  const fora = 'C:/repo/wt/b'
  const { w } = mundo(on, { root: fora })
  cenario(w, { lista: `worktree ${RAIZ}\nHEAD aaa\nbranch refs/heads/main\n\nworktree ${fora}\nHEAD bbb\nbranch refs/heads/worktree-b\n\n` })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('não está em .claude/worktrees')
  expect(w.ferramentas).toEqual([])
  expect(w.gitChamadas).toEqual([K.lista])
})

test('fechar no worktree: lock de outro motivo recusa e mostra o motivo', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { lista: lista({ lockB: 'manutenção do admin' }) })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('travado por outro motivo: manutenção do admin')
  expect(w.ferramentas).toEqual([])
})

test('fechar no worktree: o lock do próprio claude (com pid) não impede', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { lista: lista({ lockB: 'claude session b (pid 4242)' }), contagem: '0\n' })
  await cmd($, 'fechar')
  expect(w.ferramentas.length).toBe(1)
})

// ---- fechar <nome> na pasta principal ----

test('fechar <nome>: sessão viva pelo registro recusa, mesmo com barra invertida e maiúsculas no cwd', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  outra(w, 'aba-b', { inicio: 100_000, cwd: 'C:\\Repo\\proj\\.claude\\worktrees\\B', worktree: true, porta: 3001 })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('A sessão daquela aba ainda está viva; feche por lá.')
  expect(w.gitChamadas).toEqual([K.lista])
  expect(w.ferramentas).toEqual([])
})

test('fechar <nome>: lock com pid de um claude vivo recusa como sessão viva, mesmo sem registro', async ($, on) => {
  const { w } = mundo(on, { pids: { 4242: 'claude.exe' } })
  cenario(w, { lista: lista({ lockB: 'claude session b (pid 4242)' }) })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('A sessão daquela aba ainda está viva; feche por lá.')
  expect(w.pidChamadas).toEqual([['tasklist', '/FI', 'PID eq 4242', '/NH', '/FO', 'CSV']])
  expect(w.gitChamadas).toEqual([K.lista])
})

test('fechar <nome>: lock de outro motivo recusa e mostra o motivo, sem unlock', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: lista({ lockB: 'manutenção do admin' }) })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('O worktree está travado por outro motivo: manutenção do admin.')
  expect(w.gitChamadas).toEqual([K.lista])
  expect(w.pidChamadas).toEqual([])
})

test('fechar <nome>: registro parado há mais de 90 s e sem lock não segura o fechamento', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { contagem: '0\n' })
  outra(w, 'aba-b', { inicio: 100_000, vistoEm: AGORA - 91_000, cwd: WTB, worktree: true, porta: 3001 })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('Fechei "b".')
  expect(w.gitChamadas).toEqual([K.lista, ...INSP, K.remove, K.branchD])
  expect(w.ferramentas).toEqual([])
})

test('fechar <nome> descartar: --force --force e -D, e mostra a perda', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z(' M a.txt'), contagem: '2\n' })
  const r = await cmd($, 'fechar descartar b')
  expect(w.gitChamadas.slice(-2)).toEqual([K.force2, K.branchDD])
  expect(r.text).toContain('Descartei mudança não salva em 1 arquivo e 2 commits fora de "main".')
})

test('fechar <nome> com trabalho pendente sem descartar: recusa e não remove nada', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z(' M a.txt'), contagem: '2\n' })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('Não fechei "b"')
  expect(r.text).toContain('/frentes juntar b')
  expect(r.text).toContain('/frentes fechar b descartar')
  expect(mudou(w)).toEqual([])
})

test('fechar <nome>: worktree fora de .claude/worktrees não existe para o comando', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: `${lista({ wtB: 'C:/outro/lugar/b' })}` })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('Não achei o worktree "b" em .claude/worktrees.')
  expect(w.gitChamadas).toEqual([K.lista])
  const r2 = await cmd($, 'fechar ../../outro/lugar/b')
  expect(r2.text).toContain('Nome inválido')
})

test('fechar sem nome na pasta principal: lista as frentes com estado, estado desconhecido e o uso', async ($, on) => {
  const { w } = mundo(on)
  const C = `${RAIZ}/.claude/worktrees/c`
  const D = `${RAIZ}/.claude/worktrees/d`
  cenario(w, {
    lista:
      lista() +
      `worktree ${C}\nHEAD ddd\nbranch refs/heads/worktree-c\n\nworktree ${D}\nHEAD eee\nbranch refs/heads/worktree-d\nlocked claude session d (pid 77)\n\n`,
    statusWt: z(' M a.txt'),
    contagem: '2\n',
  })
  w.gitResp.set(`${C}|${ST}`, { out: '' })
  w.gitResp.set(`${RAIZ}|rev-list --count ${REF_P}..refs/heads/worktree-c --`, { out: '1\n' })
  w.gitResp.set(`${D}|${ST}`, { code: 128, err: 'fatal: x\n' })
  w.pids.set(77, 'claude.exe')
  outra(w, 'aba-c', { inicio: 100_000, cwd: C, worktree: true, porta: 3001 })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('3 worktrees em .claude/worktrees:')
  expect(r.text).toContain('- b · worktree-b · parada · suja (1 arquivo) · 2 commits à frente')
  expect(r.text).toContain('- c · worktree-c · viva · limpa · 1 commit à frente')
  expect(r.text).toContain('- d · worktree-d · viva · estado desconhecido')
  expect(r.text).toContain('/frentes fechar <nome> [descartar]')
  expect(mudou(w)).toEqual([])
})

test('nome inválido: juntar e fechar recusam sem rodar git', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  for (const nome of ['a/b', 'a\\b', '..', '../x', 'x..y', '-rf', 'C:x']) {
    for (const sub of ['juntar', 'fechar']) {
      const r = await cmd($, `${sub} ${nome}`)
      expect(r.text).toContain('Nome inválido')
    }
  }
  expect(w.gitChamadas).toEqual([])
  expect(w.ferramentas).toEqual([])
})

test('uso: argumento desconhecido ou sobrando mostra o uso e não muda nada', async ($, on) => {
  const { w } = mundo(on)
  for (const a of ['xpto', 'on agora', 'juntar a b', 'fechar a b']) {
    const r = await cmd($, a)
    expect(r.text).toContain('Uso: /frentes')
    expect(r.text).toContain('juntar')
    expect(r.text).toContain('fechar')
  }
  expect(w.gitChamadas).toEqual([])
})

test('vcs.isolate: grava a batida logo depois do preparo, sem esperar os 30 s', async ($, on) => {
  const { w, relogio } = mundo(on)
  await iniciar($, relogio)
  expect(meuRegistro(w).worktree).toBe(false)
  // A sessão já está no worktree quando o preparo termina.
  w.root = WT
  w.git.set(WT, GIT_WORKTREE)
  await $.vcs.isolate({ name: 'b', from: RAIZ, for: 'session', base: 'head' })
  await relogio.settle()
  expect(meuRegistro(w).worktree).toBe(true)
  expect(meuRegistro(w).cwd).toBe(WT)
})

test('lógica pura da v0.2: argumentos, nome, worktrees com lock, status -z, conflito -z, pid', () => {
  expect(lerArgs('')).toEqual({ tipo: 'lista' })
  expect(lerArgs(' ON ')).toEqual({ tipo: 'on' })
  expect(lerArgs('juntar')).toEqual({ tipo: 'juntar', nome: null })
  expect(lerArgs('juntar b')).toEqual({ tipo: 'juntar', nome: 'b' })
  expect(lerArgs('fechar descartar b')).toEqual({ tipo: 'fechar', nome: 'b', descartar: true })
  expect(lerArgs('fechar b')).toEqual({ tipo: 'fechar', nome: 'b', descartar: false })
  expect(lerArgs('fechar')).toEqual({ tipo: 'fechar', nome: null, descartar: false })
  expect(nomeValido('minha-frente')).toBe(true)
  expect(nomeValido('a/b')).toBe(false)
  expect(nomeValido('-x')).toBe(false)
  expect(plural(1, 'arquivo', 'arquivos')).toBe('1 arquivo')
  expect(plural(2, 'arquivo', 'arquivos')).toBe('2 arquivos')

  const itens = lerWorktrees(
    `worktree C:\\repo\\a\nHEAD 1\nbranch refs/heads/main\n\nworktree C:/repo/a/.claude/worktrees/x\nHEAD 2\ndetached\nlocked claude session x (pid 9)\n\nworktree C:/repo/bare\nbare\nlocked\n`,
  )
  expect(itens.map(i => [i.path, i.branch, i.detached, i.bare, i.locked])).toEqual([
    ['C:/repo/a', 'main', false, false, null],
    ['C:/repo/a/.claude/worktrees/x', null, true, false, 'claude session x (pid 9)'],
    ['C:/repo/bare', null, false, true, ''],
  ])
  expect(dentroDeFrentes('C:/repo/a', 'c:\\Repo\\A\\.claude\\worktrees\\x')).toBe(true)
  expect(dentroDeFrentes('C:/repo/a', 'C:/repo/a')).toBe(false)
  expect(dentroDeFrentes('C:/repo/a', 'C:/repo/a/.claude/worktrees')).toBe(false)
  expect(dentroDeFrentes('C:/repo/a', 'C:/repo/a/.claude/worktreesx/y')).toBe(false)

  expect(lerStatusZ(z(' M a.txt', '?? ação b.txt', 'R  novo -> x.ts', 'velho.ts', 'C  copia', 'orig', 'A  z')).map(e => [e.xy, e.path])).toEqual([
    [' M', 'a.txt'],
    ['??', 'ação b.txt'],
    ['R ', 'novo -> x.ts'],
    ['R ', 'velho.ts'],
    ['C ', 'copia'],
    ['C ', 'orig'],
    ['A ', 'z'],
  ])
  expect(lerNomesZ(z('a', 'ação.txt'))).toEqual(['a', 'ação.txt'])
  expect(separarEnv(lerStatusZ(z('?? .env', ' M .env', '?? .env.local', '?? sub/.env', '?? x')))).toEqual({
    sujos: ['.env', 'sub/.env', 'x'],
    candidatos: ['.env', '.env.local'],
  })
  expect(arquivosEmComum(['a/x.ts', 'b.ts', 'a/x.ts'], ['a/', 'c.ts'])).toEqual(['a/x.ts'])
  expect(arquivosEmComum(['b.ts'], ['c.ts'])).toEqual([])
  expect(arquivosEmConflito('oid\0ação.txt\0y.ts\0\0CONFLICT (content): x\n\0')).toEqual(['ação.txt', 'y.ts'])
  expect(arquivosEmConflito('oid\0')).toEqual([])

  expect(pidDoLock('claude session frente-a (pid 4242)')).toBe(4242)
  expect(pidDoLock('manutenção (pid 4242)')).toBe(null)
  expect(pidDoLock('claude session sem pid')).toBe(null)
  expect(comandoPid(7, true)).toEqual(['tasklist', '/FI', 'PID eq 7', '/NH', '/FO', 'CSV'])
  expect(comandoPid(7, false)).toEqual(['ps', '-p', '7', '-o', 'comm='])
  expect(classificarPid('"claude.exe","7","Console","1","1 K"\r\n', 0, true)).toBe('claude')
  expect(classificarPid('"node.exe","7","Console","1","1 K"\r\n', 0, true)).toBe('incerto')
  expect(classificarPid('"bun.exe","7","Console","1","1 K"\r\n', 0, true)).toBe('incerto')
  expect(classificarPid('"notepad.exe","7","Console","1","1 K"\r\n', 0, true)).toBe('outro')
  expect(classificarPid('INFO: No tasks are running which match the specified criteria.\r\n', 0, true)).toBe('outro')
  expect(classificarPid('claude\n', 0, false)).toBe('claude')
  expect(classificarPid('node\n', 0, false)).toBe('incerto')
  expect(classificarPid('', 1, false)).toBe('outro')
  expect(classificarPid('bash\n', 0, false)).toBe('outro')

  expect(estaDentro('C:\\Repo\\a\\.claude\\worktrees\\x\\src', 'C:/repo/a/.claude/worktrees/x')).toBe(true)
  expect(estaDentro('C:/repo/a/.claude/worktrees/x', 'C:/repo/a/.claude/worktrees/x')).toBe(true)
  expect(estaDentro('C:/repo/a/.claude/worktrees/xy', 'C:/repo/a/.claude/worktrees/x')).toBe(false)
  expect(lerOcultos(z('H a.txt', 'h escondido.txt', 'S pulado.txt', 'M b.txt', 's outro'))).toEqual(['escondido.txt', 'pulado.txt', 'outro'])

  expect(branchApagavel('worktree-b', 'b', 'main')).toBe(true)
  expect(branchApagavel('b', 'b', 'main')).toBe(true)
  expect(branchApagavel('feature/x', 'b', 'main')).toBe(false)
  expect(branchApagavel('main', 'main', 'main')).toBe(false)
  expect(branchApagavel(null, 'b', 'main')).toBe(false)

  // Minúsculas só em caminho do Windows.
  expect(normalizar('C:\\Repo\\A\\')).toBe('c:/repo/a')
  expect(normalizar('/home/Ana/Proj')).toBe('/home/Ana/Proj')
  expect(normalizar('/home/Ana/Proj')).not.toBe(normalizar('/home/ana/proj'))
})

// ---- cenários que antes dividiam um teste: um mundo por teste ----

test('juntar <nome> com frente de sessão viva pelo registro: conflito não manda o modelo editar o worktree dela', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { mergeTree: { code: 1, out: 'treeoid\0x.ts\0\0msg\0' } })
  outra(w, 'aba-b', { inicio: 100_000, cwd: WTB, worktree: true, porta: 3001 })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('1 arquivo em conflito')
  expect(r.text).toContain('Rode /frentes juntar na aba dela.')
  expect(r.context).toBeUndefined()
  expect(mudou(w)).toEqual([])
})

test('juntar <nome> com frente de sessão viva só pelo lock com pid: o mesmo', async ($, on) => {
  const { w } = mundo(on, { pids: { 4242: 'claude.exe' } })
  cenario(w, { lista: lista({ lockB: 'claude session b (pid 4242)' }), mergeTree: { code: 1, out: 'treeoid\0x.ts\0\0msg\0' } })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('Rode /frentes juntar na aba dela.')
  expect(r.context).toBeUndefined()
})

test('juntar <nome> com frente sem sessão viva: o recado ao modelo segue', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { mergeTree: { code: 1, out: 'treeoid\0x.ts\0\0msg\0' } })
  const r = await cmd($, 'juntar b')
  expect(r.context?.length).toBe(1)
  expect(r.text).not.toContain('na aba dela')
})

for (const [arquivo, nome] of [
  ['MERGE_HEAD', 'merge'],
  ['CHERRY_PICK_HEAD', 'cherry-pick'],
  ['REVERT_HEAD', 'revert'],
  ['rebase-merge/head-name', 'rebase'],
  ['rebase-apply/applying', 'rebase'],
] as const) {
  test(`juntar: ${arquivo} na principal recusa (${nome} em andamento) antes de qualquer status`, async ($, on) => {
    const { w } = mundo(on)
    cenario(w)
    w.arquivos.set(`${COMUM}/${arquivo}`, 'x')
    const r = await cmd($, 'juntar b')
    expect(r.text).toContain(`A pasta principal tem ${nome} em andamento`)
    expect(w.gitChamadas).toEqual([K.lista])
  })
}

test('juntar: mudança não salva na principal em arquivo que a frente muda recusa', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusPrincipal: z(' M a.txt', '?? lixo/x.txt') })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('1 arquivo que a frente também muda')
  expect(r.text).toContain('- a.txt')
  expect(w.gitChamadas).toEqual([K.lista, K.rp, K.stWt, K.rl, K.diff, K.stPr])
})

test('juntar: mudança não salva em outro arquivo da principal segue para o merge', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusPrincipal: z(' M outro.txt') })
  const r = await cmd($, 'juntar b')
  expect(w.gitChamadas[w.gitChamadas.length - 1]).toBe(K.merge)
  expect(r.text).toContain('Juntei 2 commits')
})

test('juntar sem nome na pasta principal pede o nome e não roda git', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  const r = await cmd($, 'juntar')
  expect(r.text).toContain('/frentes juntar <nome>')
  expect(w.gitChamadas).toEqual([])
})

test('juntar sem nome no worktree junta a frente da sessão', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w)
  const r = await cmd($, 'juntar')
  expect(w.gitChamadas).toEqual(SEQ_JUNTAR)
  expect(r.text).toContain('rode /frentes fechar.')
})

test('fechar <nome>: lock com pid morto destrava e segue', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: lista({ lockB: 'claude session b (pid 4242)' }), contagem: '0\n' })
  const r = await cmd($, 'fechar b')
  expect(w.gitChamadas).toEqual([K.lista, ...INSP, K.unlock, K.remove, K.branchD])
  expect(r.text).toContain('Fechei "b".')
})

test('fechar <nome>: pid reaproveitado por outro programa conta como morto', async ($, on) => {
  const { w } = mundo(on, { pids: { 4242: 'notepad.exe' } })
  cenario(w, { lista: lista({ lockB: 'claude session b (pid 4242)' }), contagem: '0\n' })
  const r = await cmd($, 'fechar b')
  expect(w.gitChamadas).toEqual([K.lista, ...INSP, K.unlock, K.remove, K.branchD])
  expect(r.text).toContain('Fechei "b".')
})

test('fechar <nome>: branch fora do padrão fica', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: lista({ branchB: 'feature/x' }) })
  w.gitResp.set(`${RAIZ}|rev-list --count ${REF_P}..refs/heads/feature/x --`, { out: '0\n' })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('Fechei "b".')
  expect(r.text).toContain('Mantive a branch "feature/x": ela não se chama worktree-b nem b.')
  expect(w.gitChamadas).toContain(K.remove)
  expect(w.gitChamadas.some(c => c.includes('|branch '))).toBe(false)
})

test('fechar <nome>: branch com o nome da frente cai com -d', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: lista({ branchB: 'b' }) })
  w.gitResp.set(`${RAIZ}|rev-list --count ${REF_P}..refs/heads/b --`, { out: '0\n' })
  await cmd($, 'fechar b')
  expect(w.gitChamadas[w.gitChamadas.length - 1]).toBe(`${RAIZ}|branch -d -- b`)
})

test('fechar <nome>: a branch da pasta principal nunca cai', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: lista({ branchB: 'main' }) })
  w.gitResp.set(`${RAIZ}|rev-list --count ${REF_P}..${REF_P} --`, { out: '0\n' })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('Mantive a branch "main"')
  expect(w.gitChamadas.some(x => x.includes('|branch '))).toBe(false)
})

test('textos de comando não levam o prefixo "frentes:" (o engine já o escreve)', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  for (const a of ['', 'on', 'off', 'xpto', 'juntar', 'fechar', 'fechar zz']) {
    const r = await cmd($, a)
    expect(r.text.startsWith('frentes:')).toBe(false)
  }
})

test('fora de um repositório git o texto é direto, sem prefixo', async ($, on) => {
  const { w } = mundo(on)
  w.git.clear()
  const r = await cmd($, 'juntar b')
  expect(r.text).toBe('Esta pasta não é um repositório git.')
})

// ---- 2ª revisão: tarefas em segundo plano, agentes, instalação, hash do env, sha, ocultos ----

const HASH = (arq: string, wt = WTB) => [`${wt}|hash-object --no-filters -- ${arq}`, `${RAIZ}|hash-object --no-filters -- ${arq}`]
function hashIguais(w: Mundo, ...arqs: string[]) {
  for (const a of arqs) for (const k of HASH(a)) w.gitResp.set(k, { out: 'h1\n' })
}

test('juntar: .env idêntico ao da principal é cópia e não suja; o hash dos 2 lados foi conferido', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z('?? .env', '?? .env.local') })
  hashIguais(w, '.env', '.env.local')
  const r = await cmd($, 'juntar b')
  expect(w.gitChamadas).toEqual([K.lista, K.rp, K.stWt, ...HASH('.env'), ...HASH('.env.local'), K.rl, K.diff, K.stPr, K.mt, K.head, K.merge])
  expect(r.text).toContain('Juntei 2 commits')
})

test('juntar: .env com hash diferente do da principal é sujeira', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z('?? .env') })
  w.gitResp.set(HASH('.env')[0] ?? '', { out: 'h1\n' })
  w.gitResp.set(HASH('.env')[1] ?? '', { out: 'h2\n' })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('mudança não salva em 1 arquivo:')
  expect(r.text).toContain('- .env')
  expect(w.gitChamadas).toEqual([K.lista, K.rp, K.stWt, ...HASH('.env')])
})

test('juntar: .env que a principal não tem é sujeira (hash falha)', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z('?? .env') })
  w.gitResp.set(HASH('.env')[0] ?? '', { out: 'h1\n' })
  w.gitResp.set(HASH('.env')[1] ?? '', { code: 128, err: 'fatal: não existe\n' })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('- .env')
})

test('juntar: sujeira real recusa e avisa da cópia do .env à parte', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z(' M a.txt', '?? .env') })
  hashIguais(w, '.env')
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('mudança não salva em 1 arquivo:')
  expect(r.text).toContain('- a.txt')
  expect(r.text).not.toContain('- .env')
  expect(r.text).toContain('Os arquivos .env não rastreados não entram no commit')
  expect(w.gitChamadas).toEqual([K.lista, K.rp, K.stWt, ...HASH('.env')])
})

test('juntar: o sha da frente é resolvido 1 vez e vai no rev-list, no diff, no merge-tree e no merge', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  await cmd($, 'juntar b')
  expect(w.gitChamadas.filter(c => c.includes('rev-parse --verify refs/heads/worktree-b')).length).toBe(1)
  for (const k of [K.rl, K.diff, K.mt, K.merge]) {
    expect(k).toContain(SHA_F)
    expect(w.gitChamadas).toContain(k)
  }
  expect(w.gitChamadas.some(c => c.includes('merge --no-edit') && c.includes('refs/heads/worktree-b'))).toBe(false)
})

test('juntar: MERGE_HEAD que não é o sha desta junção não é abortado', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { merge: { code: 1, err: 'error: x\n', efeito: () => w.arquivos.set(`${COMUM}/MERGE_HEAD`, 'x') } })
  w.gitResp.set(K.mergeHead, { out: '0000deadbeef\n' })
  const r = await cmd($, 'juntar b')
  expect(r.text).toContain('há um MERGE_HEAD que não é desta junção, então não rodei o abort')
  expect(w.gitChamadas).toEqual([...SEQ_JUNTAR, K.mergeHead])
})

// ---- fechar: tarefa em segundo plano ----

const BG = 'bg-sleep 200'

test('fechar: tarefa em segundo plano iniciada no worktree recusa, lista o id e não chama a ferramenta', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  const ran = await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  // O resultado passa intacto pelo hook do mod.
  expect((ran as any).result.backgroundTaskId).toBe(BG)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('1 tarefa em segundo plano roda neste worktree (bg-sleep 200).')
  expect(r.text).toContain('TaskStop')
  expect(r.text).toContain('/frentes fechar descartar')
  expect(w.ferramentas).toEqual([])
})

test('fechar: PowerShell em segundo plano também conta', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'PowerShell', command: 'Start-Sleep 200', run_in_background: true } as any)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('bg-Start-Sleep 200')
  expect(w.ferramentas).toEqual([])
})

test('fechar: TaskStop com o id tira a tarefa da lista e o fechar passa', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await $.tool.call({ tool: 'TaskStop', task_id: BG } as any)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
  expect(w.ferramentas.length).toBe(1)
})

test('fechar: TaskStop com shell_id (campo antigo) também tira a tarefa', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await $.tool.call({ tool: 'TaskStop', shell_id: BG } as any)
  await cmd($, 'fechar')
  expect(w.ferramentas.length).toBe(1)
})

test('fechar: a notificação de fim da tarefa (campo task da linha da mensagem) tira a tarefa', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await $.ui.render({
    surface: 'terminal',
    component: 'UserMessage',
    requestId: 'm1',
    props: { text: 'fim', origin: { kind: 'task-notification' }, isExpanded: true, task: { id: BG, status: 'completed' } },
  } as any)
  await relogio.settle()
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
  expect(w.ferramentas.length).toBe(1)
})

test('fechar: notificação com status ainda running não tira a tarefa', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await $.ui.render({
    surface: 'terminal',
    component: 'UserMessage',
    requestId: 'm1',
    props: { text: 'andando', origin: { kind: 'task-notification' }, isExpanded: true, task: { id: BG, status: 'running' } },
  } as any)
  await relogio.settle()
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('tarefa em segundo plano')
  expect(w.ferramentas).toEqual([])
})

test('fechar: tarefa iniciada na pasta principal não conta para o worktree', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  // A sessão entra no worktree depois.
  w.root = WTB
  w.git.set(WTB, GIT_WORKTREE)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
})

test('fechar descartar: tarefa em segundo plano não segura; a ferramenta é chamada', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await cmd($, 'fechar descartar')
  expect(w.ferramentas.length).toBe(1)
})

test('Bash comum (sem id de tarefa) não anota nada e o resultado passa intacto', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  const ran = await $.tool.call({ tool: 'Bash', command: 'ls' } as any)
  expect((ran as any).result.backgroundTaskId).toBeUndefined()
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
})

// ---- fechar: agentes, instalação, outra sessão ----

const agente = (id: string, taskStatus: string, cwd: string) => ({ id, description: 'x', type: 'general-purpose', status: 'running', kind: 'local_agent', taskStatus, label: 'x', startTime: 1, cwd, tokenCount: 0 })

test('fechar: agente rodando no worktree recusa; concluído ou em outra pasta não', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  w.agentes = [agente('ag1', 'running', WTB), agente('ag2', 'paused', `${WTB}/src`), agente('ag3', 'completed', WTB), agente('ag4', 'running', 'C:/outra')]
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('2 agentes ainda rodam neste worktree (ag1, ag2).')
  expect(w.ferramentas).toEqual([])
  w.agentes = [agente('ag3', 'completed', WTB), agente('ag4', 'running', 'C:/outra'), agente('ag5', 'killed', WTB)]
  const r2 = await cmd($, 'fechar')
  expect(r2.text).toContain('Fechei o worktree desta sessão.')
})

test('fechar descartar: agente rodando não segura', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  w.agentes = [agente('ag1', 'running', WTB)]
  await cmd($, 'fechar descartar')
  expect(w.ferramentas.length).toBe(1)
})

test('fechar: instalação de dependências do mod ainda rodando neste worktree recusa, e libera depois do fim', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB, isolatePath: 'C:\\repo\\proj\\.claude\\worktrees\\b', instalacaoTrava: true })
  cenario(w, { contagem: '0\n' })
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  w.arquivos.set(`${WTB}/pnpm-lock.yaml`, 'lock')
  await $.vcs.isolate({ name: 'b', from: RAIZ, for: 'session', base: 'head' })
  await relogio.advance(1)
  expect(w.instalacoes.length).toBe(1)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('A instalação das dependências deste worktree ainda roda.')
  expect(w.ferramentas).toEqual([])
  w.liberarInstalacao?.()
  await relogio.settle()
  const r2 = await cmd($, 'fechar')
  expect(r2.text).toContain('Fechei o worktree desta sessão.')
})

test('fechar no worktree: outra sessão viva com cwd dentro do worktree recusa; a própria e a morta não contam', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await iniciar($, relogio)
  outra(w, 'morta', { inicio: 100_000, vistoEm: AGORA - 200_000, cwd: WTB, worktree: true, porta: 3002 })
  outra(w, 'viva-dentro', { inicio: 100_000, cwd: `${WTB}/src`, worktree: true, porta: 3001 })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('1 outra sessão viva usa este worktree (viva-dentro).')
  expect(r.text).not.toContain('morta')
  expect(w.ferramentas).toEqual([])
})

// ---- fechar: commits em branches irmãs, HEAD solto, ocultos, engine ----

test('fechar: commits de refs/heads/<nome> contam junto, numa contagem só (união)', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  w.gitResp.set(K.showRefB, { code: 0 })
  w.gitResp.set(`${RAIZ}|rev-list --count ${REF_F} refs/heads/b ^${REF_P} --`, { out: '2\n' })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('2 commits ainda não estão em "main".')
  expect(w.ferramentas).toEqual([])
  expect(w.gitChamadas).toEqual([K.lista, K.stWt, K.lsFiles, K.showRefB, `${RAIZ}|rev-list --count ${REF_F} refs/heads/b ^${REF_P} --`])
})

test('fechar: sem descartar, HEAD solto na principal recusa; com descartar segue', async ($, on) => {
  const a = mundo(on, { root: WTB })
  cenario(a.w, { lista: `worktree ${RAIZ}\nHEAD aaa\ndetached\n\nworktree ${WTB}\nHEAD bbb\nbranch refs/heads/worktree-b\n\n`, contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('A pasta principal está com o HEAD solto')
  expect(a.w.ferramentas).toEqual([])
  expect(a.w.gitChamadas).toEqual([K.lista])
})

test('fechar <nome>: sem descartar, HEAD solto na principal recusa', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: `worktree ${RAIZ}\nHEAD aaa\ndetached\n\nworktree ${WTB}\nHEAD bbb\nbranch refs/heads/worktree-b\n\n` })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('A pasta principal está com o HEAD solto')
  expect(mudou(w)).toEqual([])
})

test('fechar descartar: HEAD solto na principal não impede', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { lista: `worktree ${RAIZ}\nHEAD aaa\ndetached\n\nworktree ${WTB}\nHEAD bbb\nbranch refs/heads/worktree-b\n\n`, contagem: '0\n' })
  w.gitResp.set(`${RAIZ}|rev-list --count aaa..${REF_F} --`, { out: '0\n' })
  await cmd($, 'fechar descartar')
  expect(w.ferramentas.length).toBe(1)
})

test('fechar: arquivo assume-unchanged ou skip-worktree recusa e é listado; descartar passa', async ($, on) => {
  const a = mundo(on, { root: WTB })
  cenario(a.w, { contagem: '0\n' })
  a.w.gitResp.set(K.lsFiles, { out: z('H normal.txt', 'h escondido.txt', 'S pulado.txt') })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('2 arquivos escondidos do status')
  expect(r.text).toContain('- escondido.txt')
  expect(r.text).toContain('- pulado.txt')
  expect(r.text).not.toContain('normal.txt')
  expect(a.w.ferramentas).toEqual([])
})

test('fechar <nome>: arquivo escondido do status recusa', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { contagem: '0\n' })
  w.gitResp.set(K.lsFiles, { out: z('h escondido.txt') })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('- escondido.txt')
  expect(mudou(w)).toEqual([])
})

test('fechar descartar: arquivo escondido não impede', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  w.gitResp.set(K.lsFiles, { out: z('h escondido.txt') })
  await cmd($, 'fechar descartar')
  expect(w.ferramentas.length).toBe(1)
})

test('fechar: se o engine conta arquivos descartados sem descartar, o texto avisa em vez de só "Fechei"', async ($, on) => {
  const { w } = mundo(on, { root: WTB, descartadosPeloEngine: 2 })
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('o engine contou 2 arquivos descartados que as minhas checagens não viram')
  expect(w.ferramentas.length).toBe(1)
})

test('fechar descartar: arquivos descartados pelo engine não geram o aviso extra', async ($, on) => {
  const { w } = mundo(on, { root: WTB, descartadosPeloEngine: 2 })
  cenario(w, { statusWt: z(' M a.txt'), contagem: '0\n' })
  const r = await cmd($, 'fechar descartar')
  expect(r.text).not.toContain('o engine contou')
})

// ---- fechar <nome>: cópia de .env, pid node ----

test('fechar <nome> sem descartar: apaga a cópia idêntica de .env pelo nome e remove sem --force', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z('?? .env'), contagem: '0\n' })
  hashIguais(w, '.env')
  w.arquivos.set(`${WTB}/.env`, 'conteudo-de-mentira')
  const r = await cmd($, 'fechar b')
  expect(w.gitChamadas).toEqual([K.lista, K.stWt, ...HASH('.env'), K.lsFiles, K.showRefB, K.rlF, K.remove, K.branchD])
  expect(w.arquivos.has(`${WTB}/.env`)).toBe(false)
  expect(r.text).toContain('Removi também .env: cópia da principal, não rastreada.')
})

test('fechar <nome>: .env com hash diferente é sujeira e recusa', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { statusWt: z('?? .env'), contagem: '0\n' })
  w.gitResp.set(HASH('.env')[0] ?? '', { out: 'h1\n' })
  w.gitResp.set(HASH('.env')[1] ?? '', { out: 'h2\n' })
  w.arquivos.set(`${WTB}/.env`, 'conteudo-de-mentira')
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('- .env')
  expect(w.arquivos.has(`${WTB}/.env`)).toBe(true)
  expect(mudou(w)).toEqual([])
})

test('fechar <nome>: lock com pid de node ou bun é incerto e recusa', async ($, on) => {
  const { w } = mundo(on, { pids: { 4242: 'node.exe' } })
  cenario(w, { lista: lista({ lockB: 'claude session b (pid 4242)' }) })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('Não consegui conferir se a sessão da frente "b" está viva.')
  expect(w.gitChamadas).toEqual([K.lista])
})

test('fechar <nome>: sessão viva com cwd dentro do worktree (subpasta) recusa', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  outra(w, 'aba-b', { inicio: 100_000, cwd: `${WTB}/src/deep`, worktree: true, porta: 3001 })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('A sessão daquela aba ainda está viva; feche por lá.')
  expect(w.gitChamadas).toEqual([K.lista])
})

test('fechar <nome>: commits em refs/heads/<nome> contam e recusam', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { contagem: '0\n' })
  w.gitResp.set(K.showRefB, { code: 0 })
  w.gitResp.set(`${RAIZ}|rev-list --count ${REF_F} refs/heads/b ^${REF_P} --`, { out: '1\n' })
  const r = await cmd($, 'fechar b')
  expect(r.text).toContain('1 commit ainda não está em "main".')
  expect(mudou(w)).toEqual([])
})

// ---- 3ª revisão: baixa com erro, subagente, mod desligado, notificação repetida ----

test('fechar: TaskStop com erro "não existe" baixa a tarefa (o engine não a acha, ela já não roda)', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep erro', run_in_background: true } as any)
  const ran: any = await $.tool.call({ tool: 'TaskStop', task_id: 'bg-sleep erro' } as any)
  expect(ran.isError).toBe(true)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
})

test('fechar: TaskStop negado não baixa a tarefa', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep nega', run_in_background: true } as any)
  await $.tool.call({ tool: 'TaskStop', task_id: 'bg-sleep nega' } as any)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('bg-sleep nega')
  expect(w.ferramentas).toEqual([])
})

test('Bash em segundo plano de subagente (agentId) não é anotado', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true, agentId: 'ag9' } as any)
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
})

test('com o mod desligado não anota tarefa nova', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await cmd($, 'off')
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await cmd($, 'on')
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
})

test('com o mod desligado a baixa segue: o TaskStop ainda tira a tarefa anotada antes', async ($, on) => {
  const { w } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await cmd($, 'off')
  await $.tool.call({ tool: 'TaskStop', task_id: BG } as any)
  await cmd($, 'on')
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
  expect(w.ferramentas.length).toBe(1)
})

test('notificação desenhada 2 vezes, ou de id que não está na lista, não quebra e a baixa vale uma vez', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  const msg = (id: string) => ({
    surface: 'terminal',
    component: 'UserMessage',
    requestId: 'm1',
    props: { text: 'fim', origin: { kind: 'task-notification' }, isExpanded: true, task: { id, status: 'completed' } },
  })
  await $.ui.render(msg('outra-tarefa') as any)
  await $.ui.render(msg(BG) as any)
  await $.ui.render(msg(BG) as any)
  await relogio.settle()
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
  expect(w.ferramentas.length).toBe(1)
})

test('mensagem comum (origem composer) com campo task não baixa nada: o matcher só ouve task-notification', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 200', run_in_background: true } as any)
  await $.ui.render({
    surface: 'terminal',
    component: 'UserMessage',
    requestId: 'm2',
    props: { text: 'oi', origin: { kind: 'composer' }, isExpanded: true, task: { id: BG, status: 'completed' } },
  } as any)
  await relogio.settle()
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('tarefa em segundo plano')
  expect(w.ferramentas).toEqual([])
})

// ---- v0.2.1 ----

const WTD = `${RAIZ}/.claude/worktrees/descartar`
const GITDIR_B = `${COMUM}/worktrees/b`
const GITLINK_B = `gitdir: ${GITDIR_B}\n`

// Valor do PORT depois do último `$.env.set`; undefined se foi retirado ou nunca definido.
const portaEnv = (w: Mundo): string | undefined => w.envSets.filter(x => x.name === 'PORT').at(-1)?.value

test('0.2.1 PORT: depois do fechar na própria frente, o PORT some e o registro da pasta principal bate com o prompt', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB })
  cenario(w, { contagem: '0\n' })
  outra(w, 'primeira', { inicio: 900_000, porta: 3000 })
  await iniciar($, relogio)
  expect(portaEnv(w)).toBe('3001')
  const r = await cmd($, 'fechar')
  expect(r.text).toContain('Fechei o worktree desta sessão.')
  expect(portaEnv(w)).toBeUndefined()
  expect(w.envSets.filter(x => x.name === 'PORT').length).toBe(2)
  const reg = meuRegistro(w)
  expect(reg.worktree).toBe(false)
  const s = await secoes($)
  expect(s.length).toBe(1)
  expect(s[0]?.text).toContain(`Use a porta ${reg.porta} no servidor de desenvolvimento desta frente.`)
  expect((await secoes($, 'frentes:worktree')).length).toBe(0)
})

test('0.2.1 PORT: fechar recusado ou que falha não mexe no PORT', async ($, on) => {
  const { w, relogio } = mundo(on, { root: WTB, ferramentaNega: 'sem permissão' })
  cenario(w, { contagem: '0\n' })
  await iniciar($, relogio)
  expect(portaEnv(w)).toBe('3000')
  await cmd($, 'fechar')
  expect(portaEnv(w)).toBe('3000')
  expect(w.envSets.filter(x => x.name === 'PORT').length).toBe(1)
})

test('0.2.1 args: -- lê a palavra seguinte como nome, mesmo "descartar"', () => {
  expect(lerArgs('fechar -- descartar')).toEqual({ tipo: 'fechar', nome: 'descartar', descartar: false })
  expect(lerArgs('fechar -- descartar descartar')).toEqual({ tipo: 'fechar', nome: 'descartar', descartar: true })
  expect(lerArgs('fechar -- b descartar')).toEqual({ tipo: 'fechar', nome: 'b', descartar: true })
  expect(lerArgs('fechar -- b')).toEqual({ tipo: 'fechar', nome: 'b', descartar: false })
  expect(lerArgs('juntar -- descartar')).toEqual({ tipo: 'juntar', nome: 'descartar' })
  expect(lerArgs('fechar --')).toEqual({ tipo: 'uso' })
  expect(lerArgs('juntar --')).toEqual({ tipo: 'uso' })
  expect(lerArgs('fechar -- b c')).toEqual({ tipo: 'uso' })
  expect(lerArgs('juntar -- b c')).toEqual({ tipo: 'uso' })
  // Sem o --, "descartar" continua sendo a opção.
  expect(lerArgs('fechar descartar')).toEqual({ tipo: 'fechar', nome: null, descartar: true })
})

test('0.2.1 fechar -- descartar: a frente chamada "descartar" fecha pelo nome', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: lista({ wtB: WTD, branchB: 'descartar', lockB: 'manutenção do admin' }) })
  const r = await cmd($, 'fechar -- descartar')
  expect(r.text).toContain('Não fechei "descartar". O worktree está travado por outro motivo: manutenção do admin.')
})

test('0.2.1 juntar -- descartar: lê descartar como nome', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  const r = await cmd($, 'juntar -- descartar')
  expect(r.text).toContain('Não achei o worktree "descartar"')
})

test('0.2.1 fechar descartar sem nome na pasta principal, com frente "descartar": não faz nada e ensina o --', async ($, on) => {
  const { w } = mundo(on)
  cenario(w, { lista: lista({ wtB: WTD, branchB: 'descartar' }) })
  const r = await cmd($, 'fechar descartar')
  expect(r.text).toContain('/frentes fechar -- descartar')
  expect(w.gitChamadas).toEqual([K.lista])
  expect(mudou(w)).toEqual([])
  expect(w.ferramentas).toEqual([])
})

test('0.2.1 fechar descartar sem nome na pasta principal, sem frente "descartar": lista as frentes como antes', async ($, on) => {
  const { w } = mundo(on)
  cenario(w)
  const r = await cmd($, 'fechar descartar')
  expect(r.text).not.toContain('fechar -- descartar')
  expect(r.text).toContain('worktree em .claude/worktrees')
})

test('0.2.1 texto de uso explica o --', () => {
  expect(lerArgs('on x')).toEqual({ tipo: 'uso' })
  expect(USO).toContain('/frentes fechar -- <nome> [descartar]')
  expect(USO).toContain('/frentes juntar -- <nome>')
})

test('0.2.1 sugestão de fechar com o nome "descartar" leva o --', () => {
  expect(nomeParaFechar('descartar')).toBe('-- descartar')
  expect(nomeParaFechar('b')).toBe('b')
})

test('0.2.1 gitlink: só o .git morto (gitdir sumiu) é apagado, junto com a pasta vazia', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.arquivos.set(`${WTB}/.git`, GITLINK_B) })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(w.arquivos.has(`${WTB}/.git`)).toBe(false)
  expect(w.arquivos.has(WTB)).toBe(false)
  expect(r.text).toContain('Apaguei o arquivo .git que sobrou e a pasta vazia.')
  expect(r.text).not.toContain('ainda existe')
})

test('0.2.1 gitlink morto, mas a pasta não sai (Windows, cwd do shell): diz que some quando a aba fechar', async ($, on) => {
  const m = mundo(on, { root: WTB, removeFalha: [WTB], aoSair: () => m.w.arquivos.set(`${WTB}/.git`, GITLINK_B) })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(w.arquivos.has(`${WTB}/.git`)).toBe(false)
  expect(r.text).toContain('Apaguei o arquivo .git que sobrou.')
  expect(r.text).toContain('Ela some quando a aba fechar.')
})

test('0.2.1 gitlink com gitdir vivo: não apaga nada', async ($, on) => {
  const m = mundo(on, {
    root: WTB,
    aoSair: () => {
      m.w.arquivos.set(`${WTB}/.git`, GITLINK_B)
      m.w.arquivos.set(`${GITDIR_B}/HEAD`, 'ref: refs/heads/x')
    },
  })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(w.arquivos.has(`${WTB}/.git`)).toBe(true)
  expect(r.text).toContain('ainda existe com 1 item')
})

test('0.2.1 gitlink + outro arquivo: não apaga nada', async ($, on) => {
  const m = mundo(on, {
    root: WTB,
    aoSair: () => {
      m.w.arquivos.set(`${WTB}/.git`, GITLINK_B)
      m.w.arquivos.set(`${WTB}/notas.txt`, 'x')
    },
  })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  const r = await cmd($, 'fechar')
  expect(w.arquivos.has(`${WTB}/.git`)).toBe(true)
  expect(w.arquivos.has(`${WTB}/notas.txt`)).toBe(true)
  expect(r.text).toContain('ainda existe com 2 itens')
})

test('0.2.1 gitlink com conteúdo que não é gitdir de worktree: não apaga', async ($, on) => {
  const m = mundo(on, { root: WTB, aoSair: () => m.w.arquivos.set(`${WTB}/.git`, 'gitdir: C:/qualquer/coisa') })
  const { w } = m
  cenario(w, { contagem: '0\n' })
  await cmd($, 'fechar')
  expect(w.arquivos.has(`${WTB}/.git`)).toBe(true)
})

test('0.2.1 lógica pura do gitlink', () => {
  expect(sobraSoGitlink([{ name: '.git', kind: 'file' }])).toBe(true)
  expect(sobraSoGitlink([{ name: '.git', kind: 'dir' }])).toBe(false)
  expect(sobraSoGitlink([{ name: '.git', kind: 'file' }, { name: 'a', kind: 'file' }])).toBe(false)
  expect(sobraSoGitlink([])).toBe(false)
  expect(gitdirDoGitlink('gitdir: C:/r/p/.git/worktrees/b\r\n')).toBe('C:/r/p/.git/worktrees/b')
  expect(gitdirDoGitlink('gitdir: C:\\r\\p\\.git\\worktrees\\b')).toBe('C:/r/p/.git/worktrees/b')
  expect(gitdirDoGitlink('gitdir: C:/r/p/.git')).toBe(null)
  expect(gitdirDoGitlink('outra coisa')).toBe(null)
  expect(gitdirDoGitlink('')).toBe(null)
})
