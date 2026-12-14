import type { FsEntry, FsStat, ProcessRunResult } from 'claude-code'

import type { Finding } from './detect'

const MAX_LISTED = 15
const MAX_ENTRIES = 5000
const MAX_MS = 2000

/** O que o hook empresta ao módulo: `$` não pode sair do hook, só fechamentos. */
export type Io = {
  now: () => Promise<number>
  list: (path: string) => Promise<FsEntry[]>
  stat: (path: string) => Promise<FsStat>
  run: (argv: readonly string[]) => Promise<ProcessRunResult>
}

type Ctx = {
  io: Io
  deadline: number
  scanned: number
  files: number
  listed: string[]
  overflow: boolean
}

function normalize(p: string): string {
  // Git Bash: /c/Users/x vira C:/Users/x
  const m = /^\/([a-zA-Z])(\/.*)?$/.exec(p)
  return m ? `${(m[1] ?? '').toUpperCase()}:${m[2] ?? '/'}` : p
}

function join(base: string | undefined, target: string): string {
  const t = normalize(target)
  if (base === undefined || /^([a-zA-Z]:|[\\/])/.test(t)) return t
  return `${normalize(base).replace(/[\\/]+$/, '')}/${t}`
}

function globToRegExp(glob: string): RegExp {
  const body = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')
  return new RegExp(`^${body}$`, 'i')
}

async function over(ctx: Ctx): Promise<boolean> {
  if (ctx.overflow) return true
  if (ctx.scanned > MAX_ENTRIES || (await ctx.io.now()) > ctx.deadline) ctx.overflow = true
  return ctx.overflow
}

async function walk(ctx: Ctx, root: string): Promise<void> {
  const stack = [root]
  while (stack.length > 0) {
    if (await over(ctx)) return
    const dir = stack.pop() ?? ''
    const entries = await ctx.io.list(dir)
    for (const en of entries) {
      ctx.scanned++
      const path = `${dir.replace(/[\\/]+$/, '')}/${en.name}`
      if (en.kind === 'dir') {
        stack.push(path)
        continue
      }
      ctx.files++
      if (ctx.listed.length < MAX_LISTED) ctx.listed.push(path)
    }
  }
}

async function addPath(ctx: Ctx, path: string): Promise<void> {
  const st = await ctx.io.stat(path)
  ctx.scanned++
  if (st.kind === 'dir') await walk(ctx, path)
  else {
    ctx.files++
    if (ctx.listed.length < MAX_LISTED) ctx.listed.push(path)
  }
}

async function describeFiles(ctx: Ctx, f: Finding): Promise<string> {
  const notes: string[] = []
  const names: string[] = []
  for (const raw of f.targets ?? []) {
    names.push(raw)
    if (/^~|\$|%/.test(raw)) {
      notes.push(`não foi possível resolver ${raw} (variável ou ~)`)
      continue
    }
    const p = join(f.baseDir, raw)
    try {
      if (p.includes('*') || p.includes('?')) {
        const cut = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\'))
        const dir = cut < 0 ? '.' : p.slice(0, cut + 1)
        const pattern = p.slice(cut + 1)
        if (/[*?]/.test(dir)) {
          notes.push(`curinga em pasta, não listado: ${raw}`)
          continue
        }
        const re = globToRegExp(pattern)
        const entries = await ctx.io.list(dir)
        let hits = 0
        for (const en of entries) {
          if (!re.test(en.name)) continue
          hits++
          await addPath(ctx, `${dir}${en.name}`)
          if (await over(ctx)) break
        }
        if (hits === 0) notes.push(`nada casa com ${raw}`)
      } else {
        await addPath(ctx, p)
      }
    } catch {
      notes.push(`não existe ou não dá para ler: ${raw}`)
    }
    if (ctx.overflow) break
  }
  const lines: string[] = []
  const total = ctx.overflow ? 'mais de 5000 itens' : `${ctx.files} ${ctx.files === 1 ? 'arquivo' : 'arquivos'}`
  lines.push(`Alvo: ${names.join(', ') || '(vazio)'}, ${total}.`)
  for (const n of notes) lines.push(`Aviso: ${n}.`)
  if (ctx.listed.length > 0) {
    lines.push(ctx.files > ctx.listed.length || ctx.overflow ? `Primeiros ${ctx.listed.length}:` : 'Arquivos:')
    for (const p of ctx.listed) lines.push(` - ${p}`)
  }
  return lines.join('\n')
}

async function describeGit(ctx: Ctx, f: Finding): Promise<string> {
  const argv = f.baseDir !== undefined ? ['git', '-C', f.baseDir, 'status', '--porcelain'] : ['git', 'status', '--porcelain']
  const out: string[] = []
  if (f.detail) out.push(f.detail)
  try {
    const r = await ctx.io.run(argv)
    if (r.exitCode !== 0) {
      out.push('Não deu para listar os arquivos (git status falhou).')
      return out.join('\n')
    }
    const rows = r.stdout.split('\n').filter(l => l.trim() !== '')
    const untracked = rows.filter(l => l.startsWith('??'))
    const tracked = rows.filter(l => !l.startsWith('??') && !l.startsWith('!!'))
    const hit = f.git === 'clean' ? untracked : tracked
    if (hit.length === 0) {
      out.push(f.git === 'clean' ? 'Nenhum arquivo não rastreado.' : 'Nenhuma alteração pendente a perder.')
    } else {
      const label = f.git === 'clean' ? 'não rastreados que serão apagados' : 'modificados que serão descartados'
      out.push(`${hit.length} ${hit.length === 1 ? 'arquivo' : 'arquivos'} ${label}:`)
      for (const l of hit.slice(0, MAX_LISTED)) out.push(` - ${l.slice(3).trim()}`)
      if (hit.length > MAX_LISTED) out.push(` … e mais ${hit.length - MAX_LISTED}`)
    }
  } catch {
    out.push('Não deu para listar os arquivos (sem acesso ao git).')
  }
  return out.join('\n')
}

/** Texto dos alvos de um achado, em pt-BR. Nunca lança. */
export async function describe(io: Io, f: Finding): Promise<string> {
  try {
    if (f.kind === 'files') {
      const ctx: Ctx = { io, deadline: (await io.now()) + MAX_MS, scanned: 0, files: 0, listed: [], overflow: false }
      return await describeFiles(ctx, f)
    }
    if (f.kind === 'git') {
      const ctx: Ctx = { io, deadline: 0, scanned: 0, files: 0, listed: [], overflow: false }
      return await describeGit(ctx, f)
    }
    return f.detail ?? 'Efeito não detalhado.'
  } catch {
    return f.detail ?? 'Não deu para listar os alvos.'
  }
}
