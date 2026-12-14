// Lógica pura do mod frentes: sem `$`, sem efeito colateral.

export const BATIDA_MS = 30_000
export const VIVA_MS = 90_000
export const CACHE_LISTA_MS = 30_000
export const VELHO_MS = 24 * 60 * 60 * 1000
export const LIMITE_FRENTES = 3
export const PORTA_BASE = 3000
export const ARQUIVOS_ENV = ['.env', '.env.local', '.env.development.local'] as const
export const LOCKFILES = ['pnpm-lock.yaml', 'package-lock.json', 'yarn.lock'] as const

export type Registro = { cwd: string; inicio: number; vistoEm: number; worktree?: boolean; porta?: number }
export type Viva = Registro & { id: string }

export type InfoGit = { gitDir: string; commonDir: string; raizPrincipal: string | null; ehWorktree: boolean }

export const barras = (p: string): string => p.replace(/\\/g, '/')

/** Compara caminhos: barras iguais, sem barra final, sem diferença de maiúscula. */
export function normalizar(p: string): string {
  const b = barras(p).replace(/\/+$/, '')
  return ehCaminhoWindows(p) ? b.toLowerCase() : b
}

function hash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0
  return h.toString(16).padStart(8, '0')
}

/** Nome de pasta estável para a raiz comum do git. */
export function chaveDoRepo(commonDir: string): string {
  const n = normalizar(commonDir)
  const slug = n.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return `${slug.slice(-60)}-${hash(n)}`
}

/** Lê a saída de `git rev-parse --path-format=absolute --git-dir --git-common-dir`. */
export function lerInfoGit(stdout: string): InfoGit | null {
  const linhas = stdout.split(/\r?\n/).map(l => l.trim()).filter(l => l !== '')
  const gitDir = linhas[0]
  const commonDir = linhas[1]
  if (gitDir === undefined || commonDir === undefined) return null
  const comum = barras(commonDir).replace(/\/+$/, '')
  const raiz = /\/\.git$/i.test(comum) ? comum.replace(/\/\.git$/i, '') : null
  return {
    gitDir,
    commonDir,
    raizPrincipal: raiz === '' ? null : raiz,
    ehWorktree: normalizar(gitDir) !== normalizar(commonDir),
  }
}

export function estaViva(r: Registro, agora: number): boolean {
  return agora - r.vistoEm <= VIVA_MS
}

export function estaVelha(r: Registro, agora: number): boolean {
  return agora - r.vistoEm > VELHO_MS
}

/** Sessões vivas, da mais antiga para a mais nova (no empate, pelo id). */
export function vivas(todas: readonly Viva[], agora: number): Viva[] {
  return todas
    .filter(r => estaViva(r, agora))
    .sort((a, b) => a.inicio - b.inicio || a.id.localeCompare(b.id))
}

/** Posição da sessão entre as vivas, a partir de 1; as vivas devem incluir a própria. */
export function posicao(lista: readonly Viva[], id: string): number {
  const i = lista.findIndex(r => r.id === id)
  return i < 0 ? lista.length + 1 : i + 1
}

/**
 * Esta sessão deve ir para um worktree? Só se está na pasta principal e não é a
 * mais antiga entre as sessões vivas da pasta principal. Worktree não conta.
 */
export function deveIsolar(lista: readonly Viva[], id: string, ehWorktree: boolean): boolean {
  if (ehWorktree) return false
  const principais = lista.filter(v => v.worktree !== true)
  if (!principais.some(v => v.id === id)) return principais.length >= 1
  return principais.length >= 2 && principais[0]?.id !== id
}

/** Menor porta livre a partir de 3000, entre as portas das outras sessões vivas. */
export function escolherPorta(lista: readonly Viva[], id: string): number {
  const usadas = new Set(lista.filter(v => v.id !== id && typeof v.porta === 'number').map(v => v.porta))
  let p = PORTA_BASE
  while (usadas.has(p)) p++
  return p
}

export function registroValido(x: unknown): x is Registro {
  if (typeof x !== 'object' || x === null) return false
  const r = x as Record<string, unknown>
  return (
    typeof r.cwd === 'string' &&
    typeof r.inicio === 'number' &&
    typeof r.vistoEm === 'number' &&
    (r.worktree === undefined || typeof r.worktree === 'boolean') &&
    (r.porta === undefined || typeof r.porta === 'number')
  )
}

export const AVISO_OUTRA = 'frentes: outra sessão trabalha nesta pasta. Antes de editar, eu entro num worktree.'

export function avisoLimite(n: number): string {
  return `frentes: ${n} ${n === 1 ? 'frente aberta' : 'frentes abertas'} neste projeto. A regra é no máximo ${LIMITE_FRENTES}.`
}

export function instrucaoPrompt(porta: number): string {
  return [
    'Outra sessão do Claude trabalha nesta mesma pasta.',
    'Antes da 1ª edição de arquivo, entre num worktree com a ferramenta EnterWorktree.',
    'Se a tarefa só lê, fique na pasta.',
    `Use a porta ${porta} no servidor de desenvolvimento desta frente.`,
  ].join(' ')
}

export function instrucaoWorktree(porta: number): string {
  return `Frente em worktree. Porta do servidor de desenvolvimento: ${porta}. A instalação das dependências roda em segundo plano: espere o aviso antes de rodar install ou dev.`
}

export type Instalador = { gerenciador: 'pnpm' | 'npm' | 'yarn'; argv: string[] }

/** Escolhe o instalador pelo lockfile: pnpm, depois npm, depois yarn. */
export function instalador(arquivos: readonly string[], windows: boolean): Instalador | null {
  const tem = (n: string) => arquivos.includes(n)
  let g: Instalador['gerenciador'] | null = null
  let args: string[] = []
  if (tem('pnpm-lock.yaml')) {
    g = 'pnpm'
    args = ['install', '--frozen-lockfile']
  } else if (tem('package-lock.json')) {
    g = 'npm'
    args = ['ci']
  } else if (tem('yarn.lock')) {
    g = 'yarn'
    args = ['install', '--frozen-lockfile']
  }
  if (g === null) return null
  return { gerenciador: g, argv: windows ? ['cmd', '/c', g, ...args] : [g, ...args] }
}

export const ehCaminhoWindows = (p: string): boolean => /^[A-Za-z]:/.test(p) || p.includes('\\')

/** Copia por processo: o conteúdo do arquivo nunca passa pelo módulo. */
export function comandoCopia(de: string, para: string, windows: boolean): string[] {
  if (windows) return ['cmd', '/c', 'copy', '/Y', de.replace(/\//g, '\\'), para.replace(/\//g, '\\')]
  return ['cp', de, para]
}

export function duracao(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  return `${h} h ${m % 60} min`
}

// ---- v0.2: juntar e fechar ----
// Os textos de comando não levam o prefixo "frentes:": o engine já escreve o nome do plugin.

export const PASTA_FRENTES = '.claude/worktrees'
export const MAX_ARQUIVOS = 10
export const TIMEOUT_MERGE_MS = 120_000
export const ESTADOS_EM_ANDAMENTO = [
  ['MERGE_HEAD', 'merge'],
  ['CHERRY_PICK_HEAD', 'cherry-pick'],
  ['REVERT_HEAD', 'revert'],
  ['rebase-merge', 'rebase'],
  ['rebase-apply', 'rebase'],
] as const

export type Comando =
  | { tipo: 'lista' }
  | { tipo: 'on' }
  | { tipo: 'off' }
  | { tipo: 'juntar'; nome: string | null }
  | { tipo: 'fechar'; nome: string | null; descartar: boolean }
  | { tipo: 'uso' }

export const USO =
  'Uso: /frentes, /frentes on|off, /frentes juntar [nome] ou /frentes fechar [nome] [descartar]. Frente chamada "descartar": /frentes fechar -- descartar. O "--" faz a palavra seguinte valer como nome: /frentes juntar -- <nome> e /frentes fechar -- <nome> [descartar].'

/** Argumento de nome nas sugestões de `fechar`: o nome "descartar" precisa do `--`, senão vira opção. */
export const nomeParaFechar = (nome: string): string => (nome.toLowerCase() === 'descartar' ? `-- ${nome}` : nome)

/**
 * Lê os argumentos do comando. `on` e `off` não aceitam sobra; `fechar` aceita `descartar` em qualquer posição.
 * `--` logo depois do comando: a palavra seguinte é o nome, mesmo que seja `descartar`.
 */
export function lerArgs(args: string): Comando {
  const t = args.split(/\s+/).filter(x => x !== '')
  const cab = t[0]?.toLowerCase()
  if (cab === undefined) return { tipo: 'lista' }
  const resto = t.slice(1)
  if (cab === 'on' || cab === 'off') return resto.length === 0 ? { tipo: cab } : { tipo: 'uso' }
  if ((cab === 'juntar' || cab === 'fechar') && resto[0] === '--') {
    const nome = resto[1]
    const sobra = resto.slice(2)
    if (nome === undefined) return { tipo: 'uso' }
    if (cab === 'juntar') return sobra.length === 0 ? { tipo: 'juntar', nome } : { tipo: 'uso' }
    if (sobra.length === 0) return { tipo: 'fechar', nome, descartar: false }
    return sobra.length === 1 && sobra[0]?.toLowerCase() === 'descartar' ? { tipo: 'fechar', nome, descartar: true } : { tipo: 'uso' }
  }
  if (cab === 'juntar') return resto.length <= 1 ? { tipo: 'juntar', nome: resto[0] ?? null } : { tipo: 'uso' }
  if (cab === 'fechar') {
    const nomes = resto.filter(x => x.toLowerCase() !== 'descartar')
    if (nomes.length > 1) return { tipo: 'uso' }
    return { tipo: 'fechar', nome: nomes[0] ?? null, descartar: nomes.length !== resto.length }
  }
  return { tipo: 'uso' }
}

/** Nome de frente aceito: sem barra, sem `..`, sem começar com `-`. */
export function nomeValido(n: string): boolean {
  return n !== '' && n !== '.' && !/[\\/:]/.test(n) && !n.includes('..') && !n.startsWith('-')
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`
}

export type ItemWorktree = {
  path: string
  head: string
  branch: string | null
  detached: boolean
  bare: boolean
  /** Motivo do lock ('' se travado sem motivo); null se não está travado. */
  locked: string | null
}

/** Lê a saída de `git worktree list --porcelain`. */
export function lerWorktrees(stdout: string): ItemWorktree[] {
  const itens: ItemWorktree[] = []
  let atual: ItemWorktree | null = null
  for (const bruta of stdout.split('\n')) {
    const l = bruta.replace(/\r$/, '')
    if (l === '') {
      atual = null
      continue
    }
    if (l.startsWith('worktree ')) {
      atual = { path: barras(l.slice(9)), head: '', branch: null, detached: false, bare: false, locked: null }
      itens.push(atual)
      continue
    }
    if (atual === null) continue
    if (l.startsWith('HEAD ')) atual.head = l.slice(5)
    else if (l.startsWith('branch ')) atual.branch = l.slice(7).replace(/^refs\/heads\//, '')
    else if (l === 'detached') atual.detached = true
    else if (l === 'bare') atual.bare = true
    else if (l === 'locked') atual.locked = ''
    else if (l.startsWith('locked ')) atual.locked = l.slice(7)
  }
  return itens
}

export function achaWorktree(lista: readonly ItemWorktree[], caminho: string): ItemWorktree | null {
  const n = normalizar(caminho)
  return lista.find(i => normalizar(i.path) === n) ?? null
}

export function caminhoWorktree(raiz: string, nome: string): string {
  return `${barras(raiz).replace(/\/+$/, '')}/${PASTA_FRENTES}/${nome}`
}

/** O caminho está dentro de `<raiz>/.claude/worktrees/`? */
export function dentroDeFrentes(raiz: string, caminho: string): boolean {
  const base = normalizar(`${barras(raiz).replace(/\/+$/, '')}/${PASTA_FRENTES}`)
  const n = normalizar(caminho)
  return n.startsWith(`${base}/`) && n.length > base.length + 1
}

export function nomeDaFrente(raiz: string, caminho: string): string | null {
  if (!dentroDeFrentes(raiz, caminho)) return null
  const partes = barras(caminho).replace(/\/+$/, '').split('/')
  return partes[partes.length - 1] ?? null
}

/** Ref para comparar commits: a branch qualificada, ou o hash quando o HEAD está solto. */
export function refQual(i: ItemWorktree): string {
  return i.branch !== null ? `refs/heads/${i.branch}` : i.head
}

/** Só estas branches caem junto com o worktree: `worktree-<nome>` (do EnterWorktree) ou `<nome>`. Nunca a da principal. */
export function branchApagavel(branch: string | null, nome: string, branchPrincipal: string | null): boolean {
  if (branch === null || branch === branchPrincipal) return false
  return branch === `worktree-${nome}` || branch === nome
}

/** Linhas não vazias, sem espaço nas pontas. */
export function lerLinhas(stdout: string): string[] {
  return stdout.split('\n').map(l => l.replace(/\r$/, '').trim()).filter(l => l !== '')
}

export type EntradaStatus = { xy: string; path: string }

/** `git status --porcelain=v1 -z`: `XY caminho\0`; renomeação e cópia trazem o nome velho na entrada seguinte. */
export function lerStatusZ(stdout: string): EntradaStatus[] {
  const t = stdout.split('\0')
  const r: EntradaStatus[] = []
  for (let i = 0; i < t.length; i++) {
    const e = t[i] ?? ''
    if (e.length < 4) continue
    const xy = e.slice(0, 2)
    r.push({ xy, path: e.slice(3) })
    if (/[RC]/.test(xy)) {
      const velho = t[i + 1]
      if (velho !== undefined && velho !== '') r.push({ xy, path: velho })
      i++
    }
  }
  return r
}

/** Nomes separados por NUL (`diff --name-only -z`). */
export function lerNomesZ(stdout: string): string[] {
  return stdout.split('\0').filter(x => x !== '')
}

/** Separa a sujeira real dos candidatos a cópia (`.env*` não rastreado); o hash contra a principal confirma a cópia. */
export function separarEnv(entradas: readonly EntradaStatus[]): { sujos: string[]; candidatos: string[] } {
  const sujos: string[] = []
  const candidatos: string[] = []
  for (const e of entradas) {
    if (e.xy === '??' && (ARQUIVOS_ENV as readonly string[]).includes(e.path)) candidatos.push(e.path)
    else sujos.push(e.path)
  }
  return { sujos: [...new Set(sujos)], candidatos }
}

/** Arquivos mudados pela frente que a pasta principal também tem sujos (pasta inteira não rastreada conta). */
export function arquivosEmComum(mudancas: readonly string[], status: readonly string[]): string[] {
  const achados = mudancas.filter(m => status.some(s => s === m || (s.endsWith('/') && m.startsWith(s))))
  return [...new Set(achados)]
}

/** `git rev-list --count`: número inteiro ou null. */
export function lerContagem(stdout: string): number | null {
  const t = stdout.trim()
  return /^\d+$/.test(t) ? Number(t) : null
}

/** Saída de `git merge-tree --write-tree --name-only -z`: a árvore, depois os arquivos em conflito, até a entrada vazia. */
export function arquivosEmConflito(stdout: string): string[] {
  const t = stdout.split('\0')
  const nomes: string[] = []
  for (const x of t.slice(1)) {
    if (x === '') break
    nomes.push(x)
  }
  return nomes
}

export function listaArquivos(arquivos: readonly string[], max = MAX_ARQUIVOS): string {
  const linhas = arquivos.slice(0, max).map(a => `- ${a}`)
  if (arquivos.length > max) linhas.push(`... e mais ${plural(arquivos.length - max, 'arquivo', 'arquivos')}`)
  return linhas.join('\n')
}

export function primeiraLinha(...textos: string[]): string {
  for (const t of textos) {
    const l = lerLinhas(t)[0]
    if (l !== undefined) return l
  }
  return 'sem mensagem do git'
}

// ---- lock do worktree e processo do Claude ----

/** Pid no motivo do lock do EnterWorktree: "claude session <nome> (pid N)". */
export function pidDoLock(motivo: string): number | null {
  if (!/^claude session\b/i.test(motivo.trim())) return null
  const m = /\(pid (\d+)\)/.exec(motivo)
  return m?.[1] !== undefined ? Number(m[1]) : null
}

export function comandoPid(pid: number, windows: boolean): string[] {
  return windows ? ['tasklist', '/FI', `PID eq ${pid}`, '/NH', '/FO', 'CSV'] : ['ps', '-p', String(pid), '-o', 'comm=']
}

export type ClassePid = 'claude' | 'incerto' | 'outro'

/**
 * Que processo é esse pid? `claude`: imagem com "claude". `incerto`: node ou bun, que podem rodar o Claude.
 * `outro`: não existe ou é outro programa (pid reaproveitado conta como morto).
 */
export function classificarPid(stdout: string, exitCode: number, windows: boolean): ClassePid {
  let imagem: string | null = null
  if (windows) {
    for (const l of lerLinhas(stdout)) {
      const m = /^"([^"]*)"/.exec(l)
      if (m?.[1] !== undefined) {
        imagem = m[1]
        break
      }
    }
  } else if (exitCode === 0) {
    imagem = lerLinhas(stdout)[0] ?? null
  }
  if (imagem === null) return 'outro'
  if (/claude/i.test(imagem)) return 'claude'
  if (/^(node|bun)(\.exe)?$/i.test(imagem.trim())) return 'incerto'
  return 'outro'
}

/** O cwd é o próprio caminho ou está dentro dele (prefixo com barra)? */
export function estaDentro(cwd: string, base: string): boolean {
  const c = normalizar(cwd)
  const n = normalizar(base)
  return c === n || c.startsWith(`${n}/`)
}

/** `git ls-files -v -z`: arquivos assume-unchanged (letra minúscula) ou skip-worktree (S): o status não os mostra. */
export function lerOcultos(stdout: string): string[] {
  const achados: string[] = []
  for (const e of stdout.split('\0')) {
    if (e.length < 3) continue
    if (/[a-zS]/.test(e.charAt(0))) achados.push(e.slice(2))
  }
  return achados
}

// ---- textos de comando ----

export const TEXTO_SEM_REPO = 'Esta pasta não é um repositório git.'
export const TEXTO_SEM_PRINCIPAL = 'Não achei a pasta principal deste repositório.'

export const textoNomeInvalido = (n: string): string =>
  `Nome inválido "${n}". Use só o nome da pasta em ${PASTA_FRENTES}, sem barra, sem ".." e sem "-" no início.`

export const textoSemWorktree = (nome: string): string => `Não achei o worktree "${nome}" em ${PASTA_FRENTES}.`

export const textoEmAndamento = (estados: readonly string[]): string =>
  `Não juntei. A pasta principal tem ${[...new Set(estados)].join(' e ')} em andamento. Termine ou aborte isso e rode /frentes juntar de novo.`

export const textoHeadMudou = (principal: string): string =>
  `Não juntei. A pasta principal não está mais na branch "${principal}". Volte para ela e rode /frentes juntar de novo.`

function avisoEnv(env: readonly string[]): string {
  return env.length === 0 ? '' : `\nOs arquivos ${env.join(', ')} não rastreados não entram no commit: deixe-os de fora.`
}

export const textoJuntarSuja = (arquivos: readonly string[], env: readonly string[] = []): string =>
  `Não juntei. O worktree tem mudança não salva em ${plural(arquivos.length, 'arquivo', 'arquivos')}:\n${listaArquivos(arquivos)}${avisoEnv(env)}\nFaça o commit e rode /frentes juntar de novo.`

export const textoPrincipalSuja = (arquivos: readonly string[]): string =>
  `Não juntei. A pasta principal tem mudança não salva em ${plural(arquivos.length, 'arquivo que a frente também muda', 'arquivos que a frente também muda')}:\n${listaArquivos(arquivos)}\nSalve ou guarde essas mudanças na pasta principal e rode /frentes juntar de novo.`

export const textoNadaAJuntar = (frente: string, principal: string): string =>
  `Nada a juntar. "${frente}" não tem commit fora de "${principal}".`

function cabecaConflito(frente: string, principal: string, arquivos: readonly string[]): string {
  const lista = arquivos.length > 0 ? `\n${listaArquivos(arquivos)}` : ''
  const quais = arquivos.length > 0 ? `${plural(arquivos.length, 'arquivo em conflito', 'arquivos em conflito')}:` : 'conflito (o git não disse quais arquivos):'
  return `Não juntei. Juntar "${frente}" em "${principal}" dá ${quais}${lista}\nNão mexi na pasta principal.`
}

export const textoConflito = (frente: string, principal: string, arquivos: readonly string[]): string =>
  `${cabecaConflito(frente, principal, arquivos)} Peço ao modelo que resolva o conflito dentro do worktree.`

export const textoConflitoVivo = (frente: string, principal: string, arquivos: readonly string[]): string =>
  `${cabecaConflito(frente, principal, arquivos)}\nA frente tem uma sessão viva e eu não mexo no worktree de outra sessão. Rode /frentes juntar na aba dela.`

export function contextoConflito(frente: string, principal: string, worktree: string, arquivos: readonly string[]): string {
  const quais = arquivos.length > 0 ? ` Arquivos em conflito: ${arquivos.join(', ')}.` : ''
  return [
    `O comando /frentes juntar previu conflito ao juntar a branch "${frente}" na branch "${principal}".${quais}`,
    'Não mexa na pasta principal.',
    `Dentro do worktree ${worktree}, rode git merge ${principal}, resolva os conflitos e mostre a resolução ao usuário.`,
    'Depois faça o commit e rode /frentes juntar de novo.',
  ].join(' ')
}

export function textoJuntou(n: number, frente: string, principal: string, outras: number, sugestaoFechar: string): string {
  let t = `Juntei ${plural(n, 'commit', 'commits')} de "${frente}" em "${principal}".`
  if (outras > 0)
    t += `\nAtenção: ${outras === 1 ? '1 outra sessão viva trabalha' : `${outras} outras sessões vivas trabalham`} na pasta principal, e os arquivos ${outras === 1 ? 'dela' : 'delas'} mudaram.`
  return `${t}\nPara remover o worktree, rode ${sugestaoFechar}.`
}

export type Inspecao = { sujos: readonly string[]; env: readonly string[]; ocultos: readonly string[]; adiante: number }

/** O que se perde ao fechar sem juntar. */
export function textoPerda(i: Inspecao, principal: string): string[] {
  const partes: string[] = []
  if (i.sujos.length > 0) partes.push(`mudança não salva em ${plural(i.sujos.length, 'arquivo', 'arquivos')}`)
  if (i.adiante > 0) partes.push(`${plural(i.adiante, 'commit', 'commits')} fora de "${principal}"`)
  return partes
}

export function textoFecharRecusa(nome: string | null, i: Inspecao, principal: string, pendencias: readonly string[] = []): string {
  const alvo = nome === null ? '' : `${nomeParaFechar(nome)} `
  const linhas = [`Não fechei${nome === null ? '' : ` "${nome}"`}. Ainda há trabalho nesta frente:`]
  if (i.sujos.length > 0) linhas.push(`Mudança não salva em ${plural(i.sujos.length, 'arquivo', 'arquivos')}:`, listaArquivos(i.sujos))
  if (i.adiante > 0) linhas.push(`${plural(i.adiante, 'commit', 'commits')} ${i.adiante === 1 ? 'ainda não está' : 'ainda não estão'} em "${principal}".`)
  if (i.ocultos.length > 0)
    linhas.push(
      `${plural(i.ocultos.length, 'arquivo escondido do status', 'arquivos escondidos do status')} (assume-unchanged ou skip-worktree), que podem ter mudança:`,
      listaArquivos(i.ocultos),
    )
  linhas.push(...pendencias)
  if (i.env.length > 0) linhas.push(`Os arquivos ${i.env.join(', ')} são cópia da principal e não entram no commit.`)
  linhas.push(`Use /frentes juntar${nome === null ? '' : ` ${nome}`} ou /frentes fechar ${alvo}descartar.`)
  return linhas.join('\n')
}

export const pendenciaTarefas = (ids: readonly string[]): string =>
  `${plural(ids.length, 'tarefa em segundo plano roda', 'tarefas em segundo plano rodam')} neste worktree (${ids.join(', ')}). Pare com TaskStop ou use descartar. Se já terminou, descartar não perde nada.`

export const pendenciaAgentes = (ids: readonly string[]): string =>
  `${plural(ids.length, 'agente ainda roda', 'agentes ainda rodam')} neste worktree (${ids.join(', ')}). Espere o fim ou use descartar.`

export const PENDENCIA_AGENTES_ILEGIVEL = 'Não consegui listar os agentes da sessão, então não sei se algum roda neste worktree.'
export const PENDENCIA_INSTALANDO = 'A instalação das dependências deste worktree ainda roda. Espere o aviso de fim ou use descartar.'

export const textoOutraSessaoUsa = (ids: readonly string[]): string =>
  `Não fechei. ${plural(ids.length, 'outra sessão viva usa', 'outras sessões vivas usam')} este worktree (${ids.join(', ')}). Feche por lá.`

export const textoPrincipalSolta =
  'Não fechei. A pasta principal está com o HEAD solto, então não dá para saber se há commit fora dela. Abra uma branch lá ou use descartar.'

export const textoMergeHeadOutro = (motivo: string): string =>
  `O merge falhou (${motivo}) e há um MERGE_HEAD que não é desta junção, então não rodei o abort. Confira com git status.`

export const textoDescartadosPeloEngine = (arquivos: number): string =>
  `Atenção: o engine contou ${plural(arquivos, 'arquivo descartado', 'arquivos descartados')} que as minhas checagens não viram. Confira.`

export function textoFechou(nome: string | null, descartou: boolean, i: Inspecao, principal: string, extras: readonly string[] = []): string {
  const quem = nome === null ? 'o worktree desta sessão' : `"${nome}"`
  let t = `Fechei ${quem}.`
  if (descartou) {
    const perda = textoPerda(i, principal)
    t += perda.length > 0 ? ` Descartei ${perda.join(' e ')}.` : ' Não havia nada a perder.'
  }
  if (!descartou && i.env.length > 0) t += ` Removi também ${i.env.join(', ')}: cópia da principal, não rastreada.`
  return [t, ...extras].join(' ')
}

export const textoFecharDescartarAmbiguo =
  'Não fechei nada. Existe uma frente chamada "descartar", e "descartar" também é a opção do comando. Para fechar essa frente, rode /frentes fechar -- descartar.'

/** A pasta tem exatamente 1 item, um ARQUIVO chamado `.git` (gitlink)? */
export function sobraSoGitlink(itens: ReadonlyArray<{ name: string; kind: string }>): boolean {
  return itens.length === 1 && itens[0]?.name === '.git' && itens[0].kind === 'file'
}

/** Caminho do `gitdir:` de um gitlink de worktree (`<...>/.git/worktrees/<nome>`); null se o texto é outra coisa. */
export function gitdirDoGitlink(conteudo: string): string | null {
  const linhas = lerLinhas(conteudo)
  const m = linhas.length === 1 ? /^gitdir:\s*(.+)$/.exec(linhas[0] ?? '') : null
  const caminho = m?.[1] === undefined ? '' : barras(m[1].trim()).replace(/\/+$/, '')
  return /\/\.git\/worktrees\/[^/]+$/.test(caminho) ? caminho : null
}

export const textoGitlinkApagado = (pastaSumiu: boolean, pasta: string): string =>
  pastaSumiu
    ? 'Apaguei o arquivo .git que sobrou e a pasta vazia.'
    : `Apaguei o arquivo .git que sobrou. A pasta vazia ${pasta} fica, porque o shell da sessão ainda está nela. Ela some quando a aba fechar.`

export const textoVivaFechar = (nome: string): string =>
  `Não fechei "${nome}". A sessão daquela aba ainda está viva; feche por lá.`

export const textoLockEstranho = (nome: string, motivo: string): string =>
  `Não fechei "${nome}". O worktree está travado por outro motivo: ${motivo === '' ? '(sem motivo)' : motivo}. Destrave com git worktree unlock se for seguro.`

export type LinhaFrente = { nome: string; branch: string | null; viva: boolean; sujos: number | null; adiante: number | null }

export function linhaFrente(l: LinhaFrente): string {
  const base = `- ${l.nome} · ${l.branch ?? 'HEAD solto'} · ${l.viva ? 'viva' : 'parada'}`
  if (l.sujos === null || l.adiante === null) return `${base} · estado desconhecido`
  const sujo = l.sujos === 0 ? 'limpa' : `suja (${plural(l.sujos, 'arquivo', 'arquivos')})`
  const adiante = l.adiante === 0 ? 'sem commit à frente' : `${plural(l.adiante, 'commit', 'commits')} à frente`
  return `${base} · ${sujo} · ${adiante}`
}

export function textoListaFrentes(linhas: readonly LinhaFrente[]): string {
  const uso = 'Use /frentes fechar <nome> [descartar] ou /frentes juntar <nome>.'
  if (linhas.length === 0) return `Nenhum worktree em ${PASTA_FRENTES}.\n${uso}`
  return `${plural(linhas.length, 'worktree', 'worktrees')} em ${PASTA_FRENTES}:\n${linhas.map(linhaFrente).join('\n')}\n${uso}`
}

export function relatorio(lista: readonly Viva[], agora: number, meuId: string, ligado: boolean): string {
  const topo = `O mod está ${ligado ? 'ligado' : 'desligado'}. Use /frentes on|off.`
  if (lista.length === 0) return `${topo}\nNenhuma frente viva neste repositório.`
  const linhas = lista.map(
    (r, i) =>
      `${i + 1}. ${r.cwd} · ${r.worktree === true ? 'worktree' : 'pasta principal'}${typeof r.porta === 'number' ? ` · porta ${r.porta}` : ''} · viva há ${duracao(agora - r.inicio)}${r.id === meuId ? ' · esta sessão' : ''}`,
  )
  return `${topo}\n${lista.length} de ${LIMITE_FRENTES} frentes:\n${linhas.join('\n')}`
}
