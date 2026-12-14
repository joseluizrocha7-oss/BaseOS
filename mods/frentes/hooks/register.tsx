import { atom, read, update } from 'claude-code'
import type { Hook, Register } from 'claude-code'

import {
  ARQUIVOS_ENV,
  AVISO_OUTRA,
  BATIDA_MS,
  CACHE_LISTA_MS,
  ESTADOS_EM_ANDAMENTO,
  LIMITE_FRENTES,
  LOCKFILES,
  PENDENCIA_AGENTES_ILEGIVEL,
  PENDENCIA_INSTALANDO,
  PASTA_FRENTES,
  TEXTO_SEM_PRINCIPAL,
  TEXTO_SEM_REPO,
  TIMEOUT_MERGE_MS,
  USO,
  achaWorktree,
  arquivosEmComum,
  arquivosEmConflito,
  avisoLimite,
  barras,
  branchApagavel,
  caminhoWorktree,
  chaveDoRepo,
  classificarPid,
  comandoCopia,
  comandoPid,
  contextoConflito,
  deveIsolar,
  ehCaminhoWindows,
  escolherPorta,
  estaDentro,
  estaVelha,
  instalador,
  instrucaoPrompt,
  instrucaoWorktree,
  lerArgs,
  lerContagem,
  lerInfoGit,
  lerNomesZ,
  lerOcultos,
  lerStatusZ,
  lerWorktrees,
  gitdirDoGitlink,
  nomeDaFrente,
  nomeParaFechar,
  nomeValido,
  normalizar,
  pendenciaAgentes,
  pendenciaTarefas,
  pidDoLock,
  plural,
  posicao,
  primeiraLinha,
  refQual,
  registroValido,
  relatorio,
  separarEnv,
  sobraSoGitlink,
  textoConflito,
  textoConflitoVivo,
  textoDescartadosPeloEngine,
  textoEmAndamento,
  textoFecharDescartarAmbiguo,
  textoFecharRecusa,
  textoFechou,
  textoGitlinkApagado,
  textoHeadMudou,
  textoJuntarSuja,
  textoJuntou,
  textoListaFrentes,
  textoLockEstranho,
  textoMergeHeadOutro,
  textoNadaAJuntar,
  textoNomeInvalido,
  textoOutraSessaoUsa,
  textoPrincipalSolta,
  textoPrincipalSuja,
  textoSemWorktree,
  textoVivaFechar,
  vivas,
} from './logica'
import type { EntradaStatus, InfoGit, Inspecao, Instalador, ItemWorktree, LinhaFrente, Viva } from './logica'

const CHAVE_LIGADO = 'enabled'
const ID_SECAO = 'frentes:outra-sessao'
const ID_SECAO_WORKTREE = 'frentes:worktree'

type Dolar = Parameters<Hook<'session.start'>>[0]
type Contexto = { root: string; info: InfoGit; pasta: string }

// Estado de uma carga do módulo: nasce de novo a cada carga ou recarga.
type Estado = {
  timer: { cancel: () => void } | null
  ultimo: { pasta: string; id: string } | null
  inicioMem: number | null
  minhaPorta: number | null
  cacheInfo: Map<string, InfoGit | null>
  cacheLista: { pasta: string; em: number; lista: Viva[] } | null
  // Texto das seções do prompt: fixo depois da 1ª injeção, para não refazer o cache.
  travaPasta: string | null
  travaWorktree: string | null
  // Worktrees (caminho normalizado) cujo preparo, com a instalação das dependências, ainda roda.
  instalando: Set<string>
  // Ids de tarefa já baixados: a notificação é desenhada várias vezes e a baixa não se agenda de novo.
  baixados: Set<string>
}

function novoEstado(): Estado {
  return {
    timer: null,
    ultimo: null,
    inicioMem: null,
    minhaPorta: null,
    cacheInfo: new Map(),
    cacheLista: null,
    travaPasta: null,
    travaWorktree: null,
    instalando: new Set(),
    baixados: new Set(),
  }
}

async function ligado($: Dolar): Promise<boolean> {
  return (await $.store.get(CHAVE_LIGADO)) !== false
}

function avisar($: Dolar, texto: string): void {
  try {
    $.ui.toast(texto)
  } catch {
    // toast é só aviso
  }
}

async function pastaPessoal($: Dolar): Promise<string> {
  return barras((await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? '')
}

async function infoDe(S: Estado, $: Dolar, dir: string): Promise<InfoGit | null> {
  if (S.cacheInfo.has(dir)) return S.cacheInfo.get(dir) ?? null
  let info: InfoGit | null = null
  try {
    const r = await $.process.run(['git', 'rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir'], {
      cwd: dir,
      timeoutMs: 3000,
    })
    info = r.exitCode === 0 ? lerInfoGit(r.stdout) : null
  } catch {
    info = null
  }
  S.cacheInfo.set(dir, info)
  return info
}

/** Raiz do projeto, git e pasta de registros. Null fora de git ou sem pasta pessoal. */
async function contexto(S: Estado, $: Dolar): Promise<Contexto | null> {
  const casa = await pastaPessoal($)
  if (casa === '') return null
  const root = await $.session.root()
  const info = await infoDe(S, $, root)
  if (info === null) return null
  return { root, info, pasta: `${casa}/.claude/frentes/${chaveDoRepo(info.commonDir)}` }
}

async function lerVivas(S: Estado, $: Dolar, pasta: string, forcar: boolean): Promise<Viva[]> {
  const agora: number = await $.clock.now()
  if (!forcar && S.cacheLista !== null && S.cacheLista.pasta === pasta && agora - S.cacheLista.em < CACHE_LISTA_MS) return S.cacheLista.lista
  let itens: Array<{ name: string }> = []
  try {
    itens = await $.fs.list(pasta)
  } catch {
    return []
  }
  const todas: Viva[] = []
  for (const it of itens) {
    if (!it.name.endsWith('.json')) continue
    try {
      const r: unknown = JSON.parse(await $.fs.read(`${pasta}/${it.name}`))
      if (!registroValido(r)) continue
      if (estaVelha(r, agora)) {
        await $.fs.remove(`${pasta}/${it.name}`).catch(() => undefined)
        continue
      }
      todas.push({ ...r, id: it.name.slice(0, -5) })
    } catch {
      // arquivo ilegível: ignora
    }
  }
  const lista = vivas(todas, agora)
  S.cacheLista = { pasta, em: agora, lista }
  return lista
}

async function garantirPorta(S: Estado, $: Dolar, pasta: string, id: string): Promise<number> {
  if (S.minhaPorta === null) S.minhaPorta = escolherPorta(await lerVivas(S, $, pasta, true), id)
  return S.minhaPorta
}

async function fixarPorta(S: Estado, $: Dolar): Promise<void> {
  if (S.minhaPorta === null) return
  try {
    await $.env.set('PORT', String(S.minhaPorta))
  } catch {
    // sem PORT no ambiente, a seção do prompt ainda diz a porta
  }
}

/** A sessão saiu do worktree: a porta dele não vale mais. Tira o PORT e esquece a porta, que o registro escolhe de novo. */
async function soltarPorta(S: Estado, $: Dolar): Promise<void> {
  S.minhaPorta = null
  try {
    await $.env.set('PORT', undefined)
  } catch {
    // sem como tirar o PORT: o resto do fechar segue
  }
}

/** Grava o registro desta sessão: arquivo temporário e troca atômica. */
async function batida(S: Estado, $: Dolar): Promise<(Contexto & { id: string }) | null> {
  if (!(await ligado($))) return null
  const c = await contexto(S, $)
  if (c === null) return null
  const id: string = await $.session.id()
  const agora: number = await $.clock.now()
  if (S.inicioMem === null) {
    S.inicioMem = agora
    try {
      if (await $.fs.exists(`${c.pasta}/${id}.json`)) {
        const antigo: unknown = JSON.parse(await $.fs.read(`${c.pasta}/${id}.json`))
        if (registroValido(antigo)) S.inicioMem = antigo.inicio
      }
    } catch {
      // primeiro registro
    }
  }
  const porta = await garantirPorta(S, $, c.pasta, id)
  const reg = { cwd: c.root, inicio: S.inicioMem, vistoEm: agora, worktree: c.info.ehWorktree, porta }
  await $.fs.write(`${c.pasta}/${id}.json.tmp`, JSON.stringify(reg))
  await $.fs.rename(`${c.pasta}/${id}.json.tmp`, `${c.pasta}/${id}.json`)
  S.ultimo = { pasta: c.pasta, id }
  S.cacheLista = null
  return { ...c, id }
}

async function iniciar(S: Estado, $: Dolar): Promise<void> {
  const eu = await batida(S, $)
  if (eu === null) return
  S.timer?.cancel()
  S.timer = $.clock.every(BATIDA_MS, () => {
    void batida(S, $).catch(() => undefined)
  })
  if (eu.info.ehWorktree) await fixarPorta(S, $)
  const lista = await lerVivas(S, $, eu.pasta, true)
  if (deveIsolar(lista, eu.id, eu.info.ehWorktree)) avisar($, AVISO_OUTRA)
  if (lista.length > LIMITE_FRENTES && posicao(lista, eu.id) > LIMITE_FRENTES) avisar($, avisoLimite(lista.length))
}

async function apagarRegistro(S: Estado, $: Dolar, ids: readonly string[]): Promise<void> {
  if (S.ultimo === null) return
  for (const id of new Set(ids)) await $.fs.remove(`${S.ultimo.pasta}/${id}.json`).catch(() => undefined)
}

async function desligar(S: Estado, $: Dolar): Promise<void> {
  S.timer?.cancel()
  S.timer = null
  if (S.ultimo !== null) await apagarRegistro(S, $, [S.ultimo.id])
}

async function prepararWorktree(S: Estado, $: Dolar, de: string, destino: string): Promise<void> {
  const chave = normalizar(destino)
  S.instalando.add(chave)
  try {
    await prepararWorktreeInterno(S, $, de, destino)
  } finally {
    S.instalando.delete(chave)
  }
}

async function prepararWorktreeInterno(S: Estado, $: Dolar, de: string, destino: string): Promise<void> {
  const info = await infoDe(S, $, de)
  if (info === null) return
  const casa = await pastaPessoal($)
  const porta =
    casa === ''
      ? (S.minhaPorta ?? 3000)
      : await garantirPorta(S, $, `${casa}/.claude/frentes/${chaveDoRepo(info.commonDir)}`, await $.session.id())
  await fixarPorta(S, $)

  const dest = barras(destino)
  const windows = ehCaminhoWindows(destino)
  const copiados: string[] = []
  const falhas: string[] = []
  // Copia por processo, sem ler o conteúdo, e só o que o destino ainda não tem.
  if (info.raizPrincipal !== null) {
    for (const nome of ARQUIVOS_ENV) {
      try {
        if (!(await $.fs.exists(`${info.raizPrincipal}/${nome}`))) continue
        if (await $.fs.exists(`${dest}/${nome}`)) continue
        const r = await $.process.run(comandoCopia(`${info.raizPrincipal}/${nome}`, `${dest}/${nome}`, windows), { timeoutMs: 15_000 })
        if (r.exitCode === 0) copiados.push(nome)
        else falhas.push(nome)
      } catch {
        falhas.push(nome)
      }
    }
  }

  let inst: Instalador | null = null
  if (!(await $.fs.exists(`${dest}/node_modules`))) {
    const nomes: string[] = []
    for (const l of LOCKFILES) if (await $.fs.exists(`${dest}/${l}`)) nomes.push(l)
    inst = instalador(nomes, windows)
  }

  let msg = `frentes: worktree pronto. Porta ${porta}.`
  if (copiados.length > 0) msg += ` Copiei: ${copiados.join(', ')}.`
  if (falhas.length > 0) msg += ` Não consegui copiar: ${falhas.join(', ')}.`
  if (inst !== null) msg += ` Instalando dependências com ${inst.gerenciador}.`
  avisar($, msg)
  // A sessão já está no worktree: o registro não espera os 30 s da batida.
  await batida(S, $).catch(() => undefined)
  if (inst === null) return
  try {
    const r = await $.process.run(inst.argv, { cwd: destino, timeoutMs: 600_000 })
    avisar(
      $,
      r.exitCode === 0
        ? `frentes: dependências instaladas (${inst.gerenciador}). Porta ${porta}.`
        : `frentes: a instalação com ${inst.gerenciador} falhou (código ${r.exitCode}).`,
    )
  } catch {
    avisar($, `frentes: a instalação com ${inst.gerenciador} falhou.`)
  }
  await batida(S, $).catch(() => undefined)
}

// ---- v0.2: /frentes juntar e /frentes fechar ----
// Texto de comando sem o prefixo "frentes:": o engine já escreve o nome do plugin.

type Resposta = { text: string; context?: string[] }
type Git = { ok: boolean; code: number; out: string; err: string }
type Base = { root: string; raiz: string; info: InfoGit }

const STATUS = ['status', '--porcelain=v1', '-z', '--untracked-files=all']
// Sem pergunta no terminal: o git falha em vez de esperar resposta que ninguém dá.
const ENV_GIT = { GIT_TERMINAL_PROMPT: '0' }

// Tarefas em segundo plano (Bash e PowerShell) iniciadas em worktree. O engine não lista shells em segundo plano
// e remove a pasta embaixo delas: o mod anota o id e consulta antes de fechar.
const tarefas = atom({ plugin: 'frentes', key: 'tarefas' } as const, [], { shape: 'tarefas-1' })

// A lista guarda as 100 tarefas mais novas; a mais velha cai quando entra a 101ª.
async function anotarTarefa(S: Estado, $: Dolar, id: string, worktree: string): Promise<void> {
  S.baixados.delete(id)
  await update($, tarefas, l => [...l.filter(t => t.id !== id), { id, worktree }].slice(-100))
}

/** Tira a tarefa da lista. Lê antes e só escreve se o id existe; cada id é baixado uma vez. */
async function baixarTarefa(S: Estado, $: Dolar, id: string): Promise<void> {
  const l = await read($, tarefas)
  if (!l.some(t => t.id === id)) return
  if (S.baixados.size > 500) S.baixados.clear()
  S.baixados.add(id)
  await update($, tarefas, atual => atual.filter(t => t.id !== id))
}

async function tarefasDoWorktree($: Dolar, caminho: string): Promise<string[]> {
  const l = await read($, tarefas)
  return l.filter(t => normalizar(t.worktree) === normalizar(caminho)).map(t => t.id)
}

/** Roda o git com argv em lista, timeout e cwd explícito. Nunca lança. */
async function git($: Dolar, cwd: string, args: string[], timeoutMs = 30_000): Promise<Git> {
  try {
    const r = await $.process.run(['git', ...args], { cwd, env: ENV_GIT, timeoutMs })
    return { ok: r.exitCode === 0, code: r.exitCode, out: r.stdout, err: r.stderr }
  } catch (e) {
    return { ok: false, code: -1, out: '', err: e instanceof Error ? e.message : String(e) }
  }
}

const falhaGit = (o: string, g: Git): string => `${o} falhou: ${primeiraLinha(g.err, g.out)}`

async function baseGit(S: Estado, $: Dolar): Promise<Base | Resposta> {
  const root = barras(await $.session.root())
  const info = await infoDe(S, $, root)
  if (info === null) return { text: TEXTO_SEM_REPO }
  if (info.raizPrincipal === null) return { text: TEXTO_SEM_PRINCIPAL }
  return { root, raiz: info.raizPrincipal, info }
}

/** Sessões vivas do repositório, ou null se a pasta de registros não existe (sem pasta pessoal). */
async function vivasDoRepo(S: Estado, $: Dolar): Promise<Viva[] | null> {
  const casa = await pastaPessoal($)
  const root = await $.session.root()
  const info = await infoDe(S, $, root)
  if (casa === '' || info === null) return null
  return lerVivas(S, $, `${casa}/.claude/frentes/${chaveDoRepo(info.commonDir)}`, true)
}

async function listarWorktrees($: Dolar, raiz: string): Promise<ItemWorktree[] | string> {
  const g = await git($, raiz, ['worktree', 'list', '--porcelain'])
  return g.ok ? lerWorktrees(g.out) : falhaGit('git worktree list', g)
}

/** `.env*` não rastreado só é cópia se o hash bate com o da principal. O conteúdo nunca passa pelo mod. */
async function classificarStatus(
  $: Dolar,
  worktree: string,
  raiz: string,
  entradas: readonly EntradaStatus[],
): Promise<{ sujos: string[]; env: string[] }> {
  const { sujos, candidatos } = separarEnv(entradas)
  const env: string[] = []
  for (const nome of candidatos) {
    const a = await git($, worktree, ['hash-object', '--no-filters', '--', nome])
    const b = await git($, raiz, ['hash-object', '--no-filters', '--', nome])
    if (a.ok && b.ok && a.out.trim() !== '' && a.out.trim() === b.out.trim()) env.push(nome)
    else sujos.push(nome)
  }
  return { sujos, env }
}

/** Mudança não salva (sem as cópias de .env), arquivos escondidos do status e commits fora da principal. */
async function inspecionar(
  $: Dolar,
  raiz: string,
  frente: ItemWorktree,
  principal: ItemWorktree,
  nome: string | null,
): Promise<Inspecao | string> {
  const st = await git($, frente.path, STATUS)
  if (!st.ok) return falhaGit('git status', st)
  const { sujos, env } = await classificarStatus($, frente.path, raiz, lerStatusZ(st.out))
  const lf = await git($, frente.path, ['ls-files', '-v', '-z'])
  if (!lf.ok) return falhaGit('git ls-files', lf)
  const ocultos = lerOcultos(lf.out)
  // Commits que estão nas branches worktree-<nome> ou <nome> também são trabalho desta frente.
  const extras: string[] = []
  if (nome !== null) {
    for (const ref of [`refs/heads/worktree-${nome}`, `refs/heads/${nome}`]) {
      if (ref === refQual(frente)) continue
      const e = await git($, raiz, ['show-ref', '--verify', '--quiet', ref])
      if (e.ok) extras.push(ref)
    }
  }
  const argv =
    extras.length === 0
      ? ['rev-list', '--count', `${refQual(principal)}..${refQual(frente)}`, '--']
      : ['rev-list', '--count', refQual(frente), ...extras, `^${refQual(principal)}`, '--']
  const rl = await git($, raiz, argv)
  const n = rl.ok ? lerContagem(rl.out) : null
  if (n === null) return rl.ok ? 'O git devolveu uma contagem de commits ilegível.' : falhaGit('git rev-list', rl)
  return { sujos, env, ocultos, adiante: n }
}

/** Merge, cherry-pick, revert ou rebase em andamento na pasta principal. */
async function emAndamento($: Dolar, info: InfoGit): Promise<string[]> {
  const dir = barras(info.commonDir)
  const achados: string[] = []
  for (const [arquivo, nome] of ESTADOS_EM_ANDAMENTO) {
    try {
      if (await $.fs.exists(`${dir}/${arquivo}`)) achados.push(nome)
    } catch {
      // sem como ler: não conta como andamento
    }
  }
  return achados
}

type Vida = { tipo: 'viva' | 'livre' | 'incerto' } | { tipo: 'lock-estranho'; motivo: string }

/** O pid do lock é um processo do Claude? Pid reaproveitado conta como morto; node ou bun é incerto. */
async function pidDoClaude($: Dolar, pid: number, windows: boolean): Promise<'viva' | 'morta' | 'erro'> {
  try {
    const r = await $.process.run(comandoPid(pid, windows), { timeoutMs: 10_000 })
    if (r.exitCode !== 0 && (windows || r.exitCode > 1)) return 'erro'
    const c = classificarPid(r.stdout, r.exitCode, windows)
    return c === 'claude' ? 'viva' : c === 'incerto' ? 'erro' : 'morta'
  } catch {
    return 'erro'
  }
}

/** Frente com sessão viva: pelo registro do mod (cwd igual ou dentro), ou pelo pid no lock do EnterWorktree. */
async function vidaDaFrente($: Dolar, vivasRepo: readonly Viva[] | null, item: ItemWorktree): Promise<Vida> {
  if (vivasRepo === null) return { tipo: 'incerto' }
  if (vivasRepo.some(v => estaDentro(v.cwd, item.path))) return { tipo: 'viva' }
  if (item.locked === null) return { tipo: 'livre' }
  const pid = pidDoLock(item.locked)
  if (pid === null) return { tipo: 'lock-estranho', motivo: item.locked }
  const p = await pidDoClaude($, pid, ehCaminhoWindows(item.path))
  return { tipo: p === 'viva' ? 'viva' : p === 'morta' ? 'livre' : 'incerto' }
}

async function juntar(S: Estado, $: Dolar, nome: string | null): Promise<Resposta> {
  const b = await baseGit(S, $)
  if ('text' in b) return b
  if (nome === null && !b.info.ehWorktree)
    return { text: 'Esta sessão está na pasta principal. Rode /frentes juntar <nome>, ou rode o comando dentro de um worktree.' }
  if (nome !== null && !nomeValido(nome)) return { text: textoNomeInvalido(nome) }

  const lista = await listarWorktrees($, b.raiz)
  if (typeof lista === 'string') return { text: lista }
  const caminho = nome === null ? b.root : caminhoWorktree(b.raiz, nome)
  const frente = achaWorktree(lista, caminho)
  if (frente === null) return { text: nome === null ? 'Não achei este worktree na lista do git.' : textoSemWorktree(nome) }
  const principal = achaWorktree(lista, b.raiz) ?? lista[0] ?? null
  if (principal === null) return { text: TEXTO_SEM_PRINCIPAL }
  if (frente.branch === null || frente.detached)
    return { text: 'Não juntei. O worktree está com o HEAD solto (sem branch). Crie uma branch e tente de novo.' }
  if (principal.branch === null || principal.detached)
    return { text: 'Não juntei. A pasta principal está com o HEAD solto (sem branch). Abra uma branch lá e tente de novo.' }
  const ramoFrente = frente.branch
  const ramoPrincipal = principal.branch

  const andamento = await emAndamento($, b.info)
  if (andamento.length > 0) return { text: textoEmAndamento(andamento) }

  // O sha da frente vale do começo ao fim: a branch pode andar entre as checagens e o merge.
  const rp = await git($, b.raiz, ['rev-parse', '--verify', `${refQual(frente)}^{commit}`])
  const shaFrente = rp.out.trim()
  if (!rp.ok || shaFrente === '') return { text: falhaGit('git rev-parse', rp) }

  // Mudança não salva no worktree: recusa, sem commit automático. Cópias idênticas de .env não contam.
  const stFrente = await git($, frente.path, STATUS)
  if (!stFrente.ok) return { text: falhaGit('git status no worktree', stFrente) }
  const { sujos, env } = await classificarStatus($, frente.path, b.raiz, lerStatusZ(stFrente.out))
  if (sujos.length > 0) return { text: textoJuntarSuja(sujos, env) }

  // Nada a juntar.
  const rl = await git($, b.raiz, ['rev-list', '--count', `${refQual(principal)}..${shaFrente}`, '--'])
  const n = rl.ok ? lerContagem(rl.out) : null
  if (n === null) return { text: rl.ok ? 'O git devolveu uma contagem de commits ilegível.' : falhaGit('git rev-list', rl) }
  if (n === 0) return { text: textoNadaAJuntar(ramoFrente, ramoPrincipal) }

  // Mudança não salva na principal em arquivo que a frente muda.
  const df = await git($, b.raiz, ['diff', '--name-only', '-z', '--no-renames', `${refQual(principal)}...${shaFrente}`, '--'])
  if (!df.ok) return { text: falhaGit('git diff', df) }
  const stPrincipal = await git($, b.raiz, STATUS)
  if (!stPrincipal.ok) return { text: falhaGit('git status na pasta principal', stPrincipal) }
  const comuns = arquivosEmComum(lerNomesZ(df.out), lerStatusZ(stPrincipal.out).map(x => x.path))
  if (comuns.length > 0) return { text: textoPrincipalSuja(comuns) }

  // Prevê conflito sem tocar na pasta principal.
  const mt = await git($, b.raiz, ['merge-tree', '--write-tree', '--name-only', '-z', refQual(principal), shaFrente])
  if (mt.code === 1) {
    const arquivos = arquivosEmConflito(mt.out)
    if (nome !== null) {
      // Frente de outra aba: o modelo não edita o worktree de uma sessão que está lá.
      const vida = await vidaDaFrente($, await vivasDoRepo(S, $), frente)
      if (vida.tipo === 'viva' || vida.tipo === 'incerto') return { text: textoConflitoVivo(ramoFrente, ramoPrincipal, arquivos) }
    }
    return {
      text: textoConflito(ramoFrente, ramoPrincipal, arquivos),
      context: [contextoConflito(ramoFrente, ramoPrincipal, frente.path, arquivos)],
    }
  }
  if (!mt.ok) return { text: falhaGit('git merge-tree', mt) }

  // A pasta principal ainda está na branch que conferi?
  const head = await git($, b.raiz, ['symbolic-ref', '-q', 'HEAD'])
  if (!head.ok || head.out.trim() !== `refs/heads/${ramoPrincipal}`) return { text: textoHeadMudou(ramoPrincipal) }

  // Junta na pasta principal. Só desfaz (abort) o merge que este comando começou.
  const mg = await git($, b.raiz, ['merge', '--no-edit', '-m', `Merge branch '${ramoFrente}'`, shaFrente], TIMEOUT_MERGE_MS)
  if (!mg.ok) {
    const motivo = primeiraLinha(mg.err, mg.out)
    let comecou = false
    try {
      comecou = await $.fs.exists(`${barras(b.info.commonDir)}/MERGE_HEAD`)
    } catch {
      comecou = false
    }
    if (!comecou) return { text: `O merge não começou e não ficou merge em andamento: ${motivo}` }
    // O MERGE_HEAD é desta junção? Senão o merge em andamento não é meu e não se aborta.
    const mh = await git($, b.raiz, ['rev-parse', '--verify', '-q', 'MERGE_HEAD'])
    if (!mh.ok || mh.out.trim() !== shaFrente) return { text: textoMergeHeadOutro(motivo) }
    const ab = await git($, b.raiz, ['merge', '--abort'])
    if (ab.ok) return { text: `O merge falhou e eu o desfiz: ${motivo}` }
    return {
      text: `O merge falhou (${motivo}) e o abort também (${primeiraLinha(ab.err, ab.out)}). A pasta principal pode estar com merge em andamento: confira com git status.`,
    }
  }

  // Outra sessão viva na pasta principal vê os arquivos mudarem.
  let outras = 0
  try {
    const eu: string = await $.session.id()
    const vivasRepo = (await vivasDoRepo(S, $)) ?? []
    outras = vivasRepo.filter(v => v.id !== eu && normalizar(v.cwd) === normalizar(b.raiz)).length
  } catch {
    // sem a lista, só some o aviso
  }
  const sugestao = nome === null ? '/frentes fechar' : `/frentes fechar ${nomeParaFechar(nome)}`
  return { text: textoJuntou(n, ramoFrente, ramoPrincipal, outras, sugestao) }
}

/**
 * Sai do worktree e o remove pelo engine, que tira o cwd do shell antes de apagar a pasta.
 * O engine conta commits desde a base gravada (CLAUDE_BASE) e recusa sem `discard_changes`.
 * Só se chama depois das checagens do mod (ou com `descartar`), então nada se perde sem aviso.
 */
async function sairDoWorktree($: Dolar): Promise<{ erro: string | null; arquivosDescartados: number }> {
  try {
    const r = await $.tool.call({ tool: 'ExitWorktree', action: 'remove', discard_changes: true })
    if (r.deny !== undefined) return { erro: r.deny, arquivosDescartados: 0 }
    if (r.isError === true) return { erro: r.text ?? 'erro sem texto', arquivosDescartados: 0 }
    const res = r.result as { discardedFiles?: unknown } | undefined
    const n = typeof res?.discardedFiles === 'number' ? res.discardedFiles : 0
    return { erro: null, arquivosDescartados: n }
  } catch (e) {
    return { erro: e instanceof Error ? e.message : String(e), arquivosDescartados: 0 }
  }
}

/**
 * A pasta do worktree removido ficou só com o arquivo `.git` (gitlink). Só apaga se o gitdir que ele cita
 * não existe mais; o arquivo guarda só um caminho. Qualquer dúvida (leitura, formato, gitdir vivo): não apaga.
 */
async function limparGitlinkMorto($: Dolar, pasta: string): Promise<{ tratado: boolean; frases: string[] }> {
  const arquivo = `${barras(pasta)}/.git`
  let gitdir: string | null
  try {
    gitdir = gitdirDoGitlink(await $.fs.read(arquivo))
    if (gitdir === null || (await $.fs.exists(gitdir))) return { tratado: false, frases: [] }
  } catch {
    return { tratado: false, frases: [] }
  }
  try {
    await $.fs.remove(arquivo)
  } catch (e) {
    return { tratado: false, frases: [`Não consegui apagar o arquivo .git que sobrou: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`] }
  }
  let sumiu = false
  try {
    await $.fs.remove(pasta)
    sumiu = true
  } catch {
    sumiu = false
  }
  return { tratado: true, frases: [textoGitlinkApagado(sumiu, pasta)] }
}

/**
 * Depois do ExitWorktree `remove`: confere o que sobrou (registro do worktree, branch, pasta),
 * acerta o que o mod pode acertar e devolve frases só sobre o que conferiu.
 */
async function conferirRemocao(
  $: Dolar,
  raiz: string,
  frente: ItemWorktree,
  nome: string,
  principal: ItemWorktree,
  descartar: boolean,
): Promise<string[]> {
  const frases: string[] = []
  // Pasta apagada e registro velho: o prune tira o que o engine deixou para trás.
  await git($, raiz, ['worktree', 'prune'])
  const lista = await listarWorktrees($, raiz)
  if (typeof lista === 'string') return [`Não consegui conferir o que sobrou: ${lista}`]
  if (achaWorktree(lista, frente.path) !== null) {
    return [`O git ainda lista o worktree em ${frente.path}. Confira com git worktree list.`]
  }
  frases.push('O git não lista mais o worktree.')

  if (frente.branch !== null) {
    const ref = `refs/heads/${frente.branch}`
    const existe = await git($, raiz, ['show-ref', '--verify', '--quiet', ref])
    if (existe.code === 1) {
      frases.push(`A branch "${frente.branch}" não existe mais.`)
    } else if (!existe.ok) {
      frases.push(`Não consegui conferir a branch "${frente.branch}": ${primeiraLinha(existe.err, existe.out)}`)
    } else if (branchApagavel(frente.branch, nome, principal.branch)) {
      const br = await git($, raiz, ['branch', descartar ? '-D' : '-d', '--', frente.branch])
      frases.push(br.ok ? `Apaguei a branch "${frente.branch}".` : `A branch "${frente.branch}" ficou: ${primeiraLinha(br.err, br.out)}`)
    } else {
      frases.push(`Mantive a branch "${frente.branch}": ela não se chama worktree-${nome} nem ${nome}.`)
    }
  }

  let pasta = false
  try {
    pasta = await $.fs.exists(frente.path)
  } catch {
    pasta = false
  }
  if (pasta) {
    let entradas: Array<{ name: string; kind: string }> | null = null
    try {
      entradas = await $.fs.list(frente.path)
    } catch {
      entradas = null
    }
    if (entradas !== null && sobraSoGitlink(entradas)) {
      const g = await limparGitlinkMorto($, frente.path)
      frases.push(...g.frases)
      if (g.tratado) return frases
    }
    const itens = entradas === null ? null : entradas.length
    frases.push(
      itens === 0
        ? `A pasta vazia ${frente.path} sobrou, porque o shell da sessão ainda estava nela. Ela some quando a aba fechar.`
        : `A pasta ${frente.path} ainda existe${itens === null ? '' : ` com ${plural(itens, 'item', 'itens')}`}. Apague-a depois de fechar a aba.`,
    )
  }
  return frases
}

/** Agentes da sessão ainda ativos dentro do worktree; null se a lista não veio. */
async function agentesAtivos($: Dolar, caminho: string): Promise<string[] | null> {
  try {
    const l = await $.agent.list()
    return l
      .filter(a => (a.taskStatus === 'running' || a.taskStatus === 'pending' || a.taskStatus === 'paused') && estaDentro(a.cwd, caminho))
      .map(a => a.id)
  } catch {
    return null
  }
}

/** Destrava, apaga as cópias de .env, remove o worktree por git e apaga a branch só se ela seguir o padrão. */
async function removerFrente(
  $: Dolar,
  raiz: string,
  frente: ItemWorktree,
  nome: string,
  principal: ItemWorktree,
  descartar: boolean,
  insp: Inspecao,
  destravar: boolean,
): Promise<{ erro: string | null; extras: string[] }> {
  if (destravar) await git($, raiz, ['worktree', 'unlock', '--', frente.path]) // "not locked" não importa
  // Sem descartar não há --force: as cópias idênticas de .env saem pelo nome, e o git recusa qualquer outra sobra.
  if (!descartar) {
    for (const arq of insp.env) {
      try {
        await $.fs.remove(`${frente.path}/${arq}`)
      } catch (e) {
        return { erro: `não consegui apagar a cópia ${arq}: ${e instanceof Error ? e.message : String(e)}`, extras: [] }
      }
    }
  }
  const rm = await git($, raiz, ['worktree', 'remove', ...(descartar ? ['--force', '--force'] : []), '--', frente.path])
  if (!rm.ok) return { erro: primeiraLinha(rm.err, rm.out), extras: [] }
  const extras: string[] = []
  if (frente.branch !== null) {
    if (branchApagavel(frente.branch, nome, principal.branch)) {
      const br = await git($, raiz, ['branch', descartar ? '-D' : '-d', '--', frente.branch])
      if (!br.ok) extras.push(`A branch "${frente.branch}" ficou: ${primeiraLinha(br.err, br.out)}`)
    } else {
      extras.push(`Mantive a branch "${frente.branch}": ela não se chama worktree-${nome} nem ${nome}.`)
    }
  }
  return { erro: null, extras }
}

async function fechar(S: Estado, $: Dolar, nome: string | null, descartar: boolean): Promise<Resposta> {
  const b = await baseGit(S, $)
  if ('text' in b) return b
  if (nome !== null && !nomeValido(nome)) return { text: textoNomeInvalido(nome) }

  const lista = await listarWorktrees($, b.raiz)
  if (typeof lista === 'string') return { text: lista }
  const principal = achaWorktree(lista, b.raiz) ?? lista[0] ?? null
  if (principal === null) return { text: TEXTO_SEM_PRINCIPAL }
  const refPrincipal = principal.branch ?? 'HEAD solto'
  // Sem branch na principal não há como saber se um commit já entrou nela.
  const principalSolta = principal.branch === null || principal.detached

  // Sessão dentro de um worktree: fecha o worktree desta sessão.
  if (b.info.ehWorktree) {
    if (nome !== null)
      return { text: 'Esta sessão está num worktree. Rode /frentes fechar sem nome para fechar este, ou rode o comando na pasta principal.' }
    const frente = achaWorktree(lista, b.root)
    if (frente === null) return { text: 'Não achei este worktree na lista do git.' }
    const nomeFrente = nomeDaFrente(b.raiz, frente.path)
    if (nomeFrente === null) return { text: `Este worktree (${frente.path}) não está em ${PASTA_FRENTES}. O /frentes fechar não mexe nele.` }
    if (frente.locked !== null && pidDoLock(frente.locked) === null) return { text: textoLockEstranho(nomeFrente, frente.locked) }
    if (principalSolta && !descartar) return { text: textoPrincipalSolta }

    // Outra sessão viva (id diferente do meu) com cwd neste worktree ficaria sem chão.
    const eu: string = await $.session.id()
    const outras = ((await vivasDoRepo(S, $)) ?? []).filter(v => v.id !== eu && estaDentro(v.cwd, frente.path))
    if (outras.length > 0) return { text: textoOutraSessaoUsa(outras.map(v => v.id)) }

    const insp = await inspecionar($, b.raiz, frente, principal, nomeFrente)
    if (typeof insp === 'string') return { text: insp }
    if (!descartar) {
      const pend: string[] = []
      const ids = await tarefasDoWorktree($, frente.path)
      if (ids.length > 0) pend.push(pendenciaTarefas(ids))
      const agentes = await agentesAtivos($, frente.path)
      if (agentes === null) pend.push(PENDENCIA_AGENTES_ILEGIVEL)
      else if (agentes.length > 0) pend.push(pendenciaAgentes(agentes))
      if (S.instalando.has(normalizar(frente.path))) pend.push(PENDENCIA_INSTALANDO)
      if (insp.sujos.length > 0 || insp.adiante > 0 || insp.ocultos.length > 0 || pend.length > 0)
        return { text: textoFecharRecusa(null, insp, refPrincipal, pend) }
    }

    const saida = await sairDoWorktree($)
    if (saida.erro !== null) return { text: `Não consegui sair do worktree: ${saida.erro}` }
    // Confere se a sessão saiu mesmo: a ferramenta respondeu, mas só a pasta da sessão prova.
    S.cacheInfo.clear()
    const agora = barras(await $.session.root())
    if (estaDentro(agora, frente.path)) return { text: `A ferramenta respondeu, mas a sessão continua dentro do worktree (${agora}). Não mexi mais em nada.` }

    // A sessão voltou para a pasta principal: o estado que dependia do worktree some.
    S.travaWorktree = null
    S.travaPasta = null
    await soltarPorta(S, $)
    const extras: string[] = []
    if (!descartar && saida.arquivosDescartados > 0) extras.push(textoDescartadosPeloEngine(saida.arquivosDescartados))
    try {
      await batida(S, $)
    } catch {
      extras.push('Não consegui atualizar o registro da sessão; ele se corrige na próxima batida.')
    }
    extras.push(...(await conferirRemocao($, b.raiz, frente, nomeFrente, principal, descartar)))
    return { text: textoFechou(null, descartar, insp, refPrincipal, extras) }
  }

  // Pasta principal sem nome: lista as frentes.
  if (nome === null) {
    // `fechar descartar` sem nome, com uma frente chamada "descartar": a palavra é ambígua, então não faz nada.
    if (descartar && achaWorktree(lista, caminhoWorktree(b.raiz, 'descartar')) !== null) return { text: textoFecharDescartarAmbiguo }
    const vivasRepo = await vivasDoRepo(S, $)
    const linhas: LinhaFrente[] = []
    for (const item of lista) {
      const n = nomeDaFrente(b.raiz, item.path)
      if (n === null) continue
      const insp = await inspecionar($, b.raiz, item, principal, n)
      const vida = await vidaDaFrente($, vivasRepo, item)
      linhas.push({
        nome: n,
        branch: item.branch,
        viva: vida.tipo === 'viva',
        sujos: typeof insp === 'string' ? null : insp.sujos.length,
        adiante: typeof insp === 'string' ? null : insp.adiante,
      })
    }
    return { text: textoListaFrentes(linhas) }
  }

  // Pasta principal com nome: remove o worktree por git.
  const frente = achaWorktree(lista, caminhoWorktree(b.raiz, nome))
  if (frente === null) return { text: textoSemWorktree(nome) }
  const vida = await vidaDaFrente($, await vivasDoRepo(S, $), frente)
  if (vida.tipo === 'viva') return { text: textoVivaFechar(nome) }
  if (vida.tipo === 'lock-estranho') return { text: textoLockEstranho(nome, vida.motivo) }
  if (vida.tipo === 'incerto') return { text: `Não consegui conferir se a sessão da frente "${nome}" está viva. Não fechei.` }
  if (principalSolta && !descartar) return { text: textoPrincipalSolta }
  const insp = await inspecionar($, b.raiz, frente, principal, nome)
  if (typeof insp === 'string') return { text: insp }
  if (!descartar && (insp.sujos.length > 0 || insp.adiante > 0 || insp.ocultos.length > 0))
    return { text: textoFecharRecusa(nome, insp, refPrincipal) }

  const r = await removerFrente($, b.raiz, frente, nome, principal, descartar, insp, frente.locked !== null)
  if (r.erro !== null) return { text: `Não consegui remover "${nome}": ${r.erro}` }
  return { text: textoFechou(nome, descartar, insp, refPrincipal, r.extras) }
}

export const register: Register = on => {
  const S = novoEstado()

  on('session.start', async ($, e, next) => {
    const r = await next(e)
    try {
      await $.command.register({
        name: 'frentes',
        description:
          'Lista as frentes vivas deste repositório. on|off liga ou desliga o mod; juntar traz uma frente para a pasta principal; fechar remove um worktree.',
        argumentHint: 'on|off|fechar|juntar',
      })
    } catch {
      // sem o comando, o resto segue
    }
    // Fora do hook: o git e a lista não seguram o 1º prompt.
    $.clock.after(0, () => {
      void iniciar(S, $).catch(() => undefined)
    })
    return r
  }).catch(($, e, next) => next(e))

  on('session.end', async ($, e, next) => {
    try {
      if (e.reason === 'clear' || e.reason === 'resume') {
        // O processo segue com outro id: apaga o arquivo velho e grava o novo fora do limite do hook.
        await apagarRegistro(S, $, [e.sessionId])
        $.clock.after(0, () => {
          void batida(S, $).catch(() => undefined)
        })
      } else {
        S.timer?.cancel()
        S.timer = null
        S.inicioMem = null
        await apagarRegistro(S, $, [e.sessionId, S.ultimo?.id ?? e.sessionId])
      }
    } catch {
      // fim de sessão nunca falha por causa do mod
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    if (!(await ligado($))) return r
    const c = await contexto(S, $)
    if (c === null) return r
    const id: string = await $.session.id()
    if (c.info.ehWorktree) {
      if (S.travaWorktree === null) S.travaWorktree = instrucaoWorktree(await garantirPorta(S, $, c.pasta, id))
      return { sections: [...r.sections, { id: ID_SECAO_WORKTREE, text: S.travaWorktree, scope: 'session' as const }] }
    }
    if (S.travaPasta === null) {
      if (!deveIsolar(await lerVivas(S, $, c.pasta, false), id, false)) return r
      S.travaPasta = instrucaoPrompt(await garantirPorta(S, $, c.pasta, id))
    }
    return { sections: [...r.sections, { id: ID_SECAO, text: S.travaPasta, scope: 'session' as const }] }
  }).catch(($, e, next) => next(e))

  on('vcs.isolate', async ($, e, next) => {
    const r = await next(e)
    if (r.deny !== undefined || r.path === undefined) return r
    if (e.for !== 'session' || barras(r.path) === barras(e.from)) return r
    const path = r.path
    try {
      if (await ligado($)) {
        // O worktree já existe: o preparo corre solto e não segura o EnterWorktree.
        $.clock.after(0, () => {
          void prepararWorktree(S, $, e.from, path).catch(() => undefined)
        })
      }
    } catch {
      // o preparo não começou: o worktree já existe e a sessão segue
    }
    return r
  }).catch(($, e, next) => next(e))

  // Tarefa em segundo plano: Bash e PowerShell devolvem o id; TaskStop a encerra. O resultado passa sempre intacto.
  // Só anota com o mod ligado e na sessão principal (chamada de subagente tem outro cwd). A baixa segue mesmo
  // com o mod desligado: sem ela a lista só cresceria e o fechar recusaria por uma tarefa que já acabou.
  on('tool.call', async ($, e, next) => {
    const r = await next(e)
    try {
      const x = e as unknown as { tool: string; agentId?: string; task_id?: unknown; shell_id?: unknown }
      if (r.deny === undefined && (x.tool === 'Bash' || x.tool === 'PowerShell')) {
        const id = r.isError === true ? undefined : (r.result as { backgroundTaskId?: unknown } | undefined)?.backgroundTaskId
        if (typeof id === 'string' && id !== '' && x.agentId === undefined && (await ligado($))) {
          const root = barras(await $.session.root())
          const info = await infoDe(S, $, root)
          if (info?.ehWorktree === true) await anotarTarefa(S, $, id, root)
        }
      } else if (r.deny === undefined && x.tool === 'TaskStop') {
        // Com erro também: tarefa que o engine não acha já não roda. Só o deny deixa a tarefa na lista.
        const id = typeof x.task_id === 'string' ? x.task_id : typeof x.shell_id === 'string' ? x.shell_id : ''
        if (id !== '') await baixarTarefa(S, $, id)
      }
    } catch {
      // anotar é só proteção: a ferramenta segue
    }
    return r
  }).catch(($, e, next) => next(e))

  // A notificação de fim da tarefa traz o id no campo `task` da linha da mensagem.
  // Quem desenha não escreve no estado: a baixa corre fora do desenho, e o retorno é o do `next(e)`.
  on('ui.render', { component: 'UserMessage', props: { origin: { kind: 'task-notification' } } }, async ($, e, next) => {
    try {
      const t = e.props.task
      if (t !== undefined && typeof t.id === 'string' && t.id !== '' && t.status !== 'running' && t.status !== 'pending' && !S.baixados.has(t.id)) {
        const id = t.id
        $.clock.after(0, () => {
          void baixarTarefa(S, $, id).catch(() => undefined)
        })
      }
    } catch {
      // desenho nunca falha por causa do mod
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  // Plano B para a baixa, quando a linha da mensagem não passa por aqui: a tag <task-id> da notificação.
  on('prompt.submit', async ($, e, next) => {
    const r = await next(e)
    try {
      if (e.origin.kind === 'task-notification') {
        const m = /<task-id>([^<\s]+)<\/task-id>/.exec(e.text)
        const id = m?.[1]
        if (id !== undefined && !S.baixados.has(id)) {
          $.clock.after(0, () => {
            void baixarTarefa(S, $, id).catch(() => undefined)
          })
        }
      }
    } catch {
      // o prompt segue
    }
    return r
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'frentes' }, async ($, e) => {
    const cmd = lerArgs(e.args)
    if (cmd.tipo === 'on' || cmd.tipo === 'off') {
      await $.store.set(CHAVE_LIGADO, cmd.tipo === 'on')
      if (cmd.tipo === 'on') {
        await iniciar(S, $)
        return { text: 'Mod ligado.' }
      }
      await desligar(S, $)
      return { text: 'Mod desligado: não registra a sessão, não avisa e não prepara worktree.' }
    }
    if (cmd.tipo === 'uso') return { text: USO }
    if (cmd.tipo === 'juntar' || cmd.tipo === 'fechar') {
      try {
        return cmd.tipo === 'juntar' ? await juntar(S, $, cmd.nome) : await fechar(S, $, cmd.nome, cmd.descartar)
      } catch (err) {
        const msg = err instanceof Error ? err.message.split('\n')[0] : String(err)
        return { text: `O comando ${cmd.tipo} falhou: ${msg}` }
      }
    }
    const c = await contexto(S, $)
    if (c === null) return { text: TEXTO_SEM_REPO }
    const lista = await lerVivas(S, $, c.pasta, true)
    return { text: relatorio(lista, await $.clock.now(), await $.session.id(), await ligado($)) }
  }).catch(() => ({ text: 'Erro: não consegui executar o comando.' }))
}
