import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 8, 15, 0, 0)
const HEAD = '7e5d1c2a4567897e5d1c21234567897e5d1c2123'

type Proof = { commit: string; pasta: string; nota: string; data: string }
type Opts = {
  dirty?: boolean
  proofs?: Proof[]
  workflows?: string[]
  files?: string[]
  isRepo?: boolean
  brokenProcess?: boolean
  brokenStore?: boolean
  result?: 'ok' | 'error' | 'deny'
}
type World = { toasts: string[]; statuses: (string | undefined)[]; ran: string[]; argvs: string[][] }

const proof = (commit: string, ageDays: number, nota = 'fluxo de pedido conferido no 9851'): Proof => ({
  commit,
  pasta: 'C:/projeto',
  nota,
  data: new Date(NOW - ageDays * DAY).toISOString(),
})

// Tudo abaixo do mod é o motor: cada hook aqui responde no lugar dele.
function world(on: On, opts: Opts = {}): World {
  const w: World = { toasts: [], statuses: [], ran: [], argvs: [] }
  mock.clock(on, { now: NOW })
  if (opts.brokenStore) {
    on('store.get', () => {
      throw new Error('store quebrado')
    })
  } else {
    mock.store(on)
  }
  on('command.register', () => ({ value: { command: 'faixa-producao' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('ui.toast', (_, e) => {
    w.toasts.push(e.text ?? '')

    return { value: undefined }
  })
  on('ui.status', (_, e) => {
    w.statuses.push(e.text)

    return { value: undefined }
  })
  on('fs.stat', (_, e) => {
    if (!(opts.files ?? []).some(f => e.path.endsWith(f))) throw new Error('ENOENT')

    return { value: { kind: 'file', size: 1, mtimeMs: 0, isLink: false } }
  })
  on('fs.list', () => ({
    value: (opts.workflows ?? []).map(name => ({ name, kind: 'file', size: 1, mtimeMs: 0, isLink: false })),
  }))
  on('fs.read', () => ({ value: 'jobs:\n  site:\n    steps:\n      - run: deploy\n' }))
  on('process.run', (_, e) => {
    w.argvs.push([...e.argv])
    if (opts.brokenProcess) throw new Error('sem processo')
    const ok = (stdout: string) => ({
      value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
    })
    const [cmd, ...args] = e.argv

    if (cmd === 'git' && args[0] === 'rev-parse' && args[1] === '--abbrev-ref') return ok('main\n')
    if (cmd === 'git' && args[0] === 'rev-parse') {
      return opts.isRepo === false
        ? { value: { exitCode: 128, stdout: '', stderr: 'fatal', isStdoutTruncated: false, isStderrTruncated: false } }
        : ok(`${HEAD}\n`)
    }
    if (cmd === 'git' && args[0] === 'status') return ok(opts.dirty ? ' M src/app.ts\n' : '')
    if (cmd === 'node') return ok(JSON.stringify(opts.proofs ?? []))

    return ok('')
  })
  on('tool.call', { tool: ['Bash', 'PowerShell'] }, (_, e) => {
    w.ran.push(e.command)
    if (opts.result === 'deny') return { deny: 'negado pelo motor' }
    if (opts.result === 'error') return { result: { stdout: '', stderr: 'falhou', interrupted: false }, isError: true }

    return { result: { stdout: '', stderr: '', interrupted: false } }
  })

  return w
}

const TURN = { answer: 'pronto', durationMs: 10, isAborted: false, turnId: 't1', reason: 'answer' } as const

async function start($: Engine) {
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
}

async function bannerText($: Engine, surface: 'terminal' | 'desktop' | 'vscode' | 'mobile' = 'terminal') {
  const ui = await $.ui.mount({
    plugin: 'faixa-producao',
    surface,
    component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 5, bodyColumns: 80, scroll: { offset: 0, bodyRows: 5 }, view: {} },
  })
  const row = await ui.find({ type: 'Text', text: /PRODUÇÃO/ })
  const text = row?.text
  await ui.unmount()

  return text
}

const call = ($: Engine, command: string, tool: 'Bash' | 'PowerShell' = 'Bash') => $.tool.call({ tool, command })

test('vercel --prod mostra a faixa vermelha em todas as superfícies, com o comando e o status', async ($, on) => {
  const w = world(on, { proofs: [proof(HEAD, 1)] })
  await start($)
  const r = await call($, 'vercel --prod')

  expect(r.deny).toBeUndefined()
  expect(w.ran).toEqual(['vercel --prod'])
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const text = await bannerText($, surface)
    expect(text).toContain('🔴 PRODUÇÃO: vercel --prod')
    expect(text).toContain('homologação: ✅ validada em')
  }
  expect(w.statuses.at(-1)).toContain('🔴 PRODUÇÃO: vercel --prod')
})

test('vercel sem --prod (preview) não mostra faixa nem lembrete', async ($, on) => {
  const w = world(on)
  await start($)
  await call($, 'vercel')
  await call($, 'vercel deploy')
  await call($, 'vercel env ls --prod')

  expect(await bannerText($)).toBeUndefined()
  expect(w.toasts).toEqual([])
  expect(w.statuses).toEqual([])
  expect(w.ran).toHaveLength(3)
})

test('wrangler deploy --env production mostra a faixa; --env staging não', async ($, on) => {
  world(on)
  await start($)
  await call($, 'wrangler deploy --env staging')
  expect(await bannerText($)).toBeUndefined()

  await call($, 'npx wrangler deploy --env production')
  expect(await bannerText($)).toContain('wrangler deploy --env production')
})

test('wrangler deploy sem --env conta como produção; dry-run e pages com outra branch não', async ($, on) => {
  world(on)
  await start($)
  await call($, 'wrangler deploy --dry-run')
  await call($, 'wrangler pages deploy dist --branch hlg')
  expect(await bannerText($)).toBeUndefined()

  await call($, 'wrangler deploy')
  expect(await bannerText($)).toContain('wrangler deploy')
})

test('outros comandos de produção da lista', async ($, on) => {
  world(on)
  await start($)
  const prod = [
    'vercel deploy --prod',
    'vercel promote https://x.vercel.app',
    'vercel rollback',
    'wrangler pages deploy dist --branch main',
    'wrangler pages deploy dist',
    'wrangler secret put API --env prod',
    'supabase db push',
    'supabase db reset --linked',
    'supabase migration up --linked',
    'npx prisma migrate deploy',
    'pnpm run deploy:prod',
    'npm run release',
    'cd app && pnpm deploy-prod',
  ]
  const safe = [
    'supabase db push --dry-run',
    'supabase db reset',
    'supabase migration up',
    'prisma migrate dev',
    'wrangler secret put API --env staging',
    'pnpm run build',
    'git commit -m "fix; vercel --prod depois"',
    'echo "wrangler deploy"',
  ]
  for (const command of prod) {
    await call($, command)
    expect(await bannerText($), command).toContain('🔴 PRODUÇÃO')
    await $.turn.complete(TURN)
    await $.turn.complete(TURN)
  }
  for (const command of safe) {
    await call($, command)
    expect(await bannerText($), command).toBeUndefined()
  }
})

test('funciona também no PowerShell e dentro de bash -c', async ($, on) => {
  world(on)
  await start($)
  await call($, '$env:X="1"; vercel --prod', 'PowerShell')
  expect(await bannerText($)).toContain('vercel --prod')
  await $.turn.complete(TURN)
  await $.turn.complete(TURN)
  await call($, `bash -c "wrangler deploy --env production"`)
  expect(await bannerText($)).toContain('wrangler deploy --env production')
})

test('git push para main só marca com deploy automático', async ($, on) => {
  world(on)
  await start($)
  await call($, 'git push origin main')
  expect(await bannerText($)).toBeUndefined()
})

test('git push para main com workflow de deploy marca; outra branch não', async ($, on) => {
  world(on, { workflows: ['ci.yml', 'deploy.yml'] })
  await start($)
  await call($, 'git push origin feature/x')
  expect(await bannerText($)).toBeUndefined()

  await call($, 'git push origin main')
  expect(await bannerText($)).toContain('git push origin main')
  await $.turn.complete(TURN)
  await $.turn.complete(TURN)

  // sem refspec, vale a branch atual (o git de mentira diz main)
  await call($, 'git push')
  expect(await bannerText($)).toContain('git push')
})

test('git push para main com vercel.json marca', async ($, on) => {
  world(on, { files: ['vercel.json'] })
  await start($)
  await call($, 'git push -u origin HEAD:main')
  expect(await bannerText($)).toContain('git push -u origin HEAD:main')
})

test('prova válida para o HEAD mostra ✅ com data e nota', async ($, on) => {
  world(on, { proofs: [proof('1111111111111111111111111111111111111111', 0), proof(HEAD, 2, 'fluxo de pedido conferido no 9851')] })
  await start($)
  await call($, 'vercel --prod')
  const text = await bannerText($)

  expect(text).toMatch(/homologação: ✅ validada em \d{2}\/12\/2026 \(fluxo de pedido conferido no 9851\)/)
})

test('prova de outro commit mostra ⚠️ com os 7 caracteres do HEAD', async ($, on) => {
  world(on, { proofs: [proof('1111111111111111111111111111111111111111', 0)] })
  await start($)
  await call($, 'vercel --prod')

  expect(await bannerText($)).toContain('⚠️ sem prova de homologação para o commit 7e5d1c2')
})

test('prova vencida (mais de 7 dias) mostra ⚠️', async ($, on) => {
  world(on, { proofs: [proof(HEAD, 8)] })
  await start($)
  await call($, 'vercel --prod')
  const text = await bannerText($)

  expect(text).toContain('⚠️ prova de homologação vencida')
  expect(text).not.toContain('✅')
})

test('prova com 6 dias ainda vale', async ($, on) => {
  world(on, { proofs: [proof(HEAD, 6)] })
  await start($)
  await call($, 'vercel --prod')

  expect(await bannerText($)).toContain('✅')
})

test('árvore suja mostra ⚠️ mesmo com prova', async ($, on) => {
  world(on, { dirty: true, proofs: [proof(HEAD, 0)] })
  await start($)
  await call($, 'vercel --prod')
  const text = await bannerText($)

  expect(text).toContain('⚠️ árvore suja')
  expect(text).not.toContain('✅')
})

test('pasta fora de repositório git mostra ⚠️', async ($, on) => {
  world(on, { isRepo: false })
  await start($)
  await call($, 'vercel --prod')

  expect(await bannerText($)).toContain('⚠️ sem prova de homologação (pasta fora de um repositório git)')
})

test('valor de --token, -t e variável de segredo aparece como ***', async ($, on) => {
  const w = world(on)
  await start($)
  const commands = [
    'vercel --prod --token abc123',
    'vercel --prod -t abc123',
    'vercel --prod --token=abc123',
    'VERCEL_TOKEN=abc123 vercel --prod',
    'CLOUDFLARE_API_TOKEN="abc 123" wrangler deploy --env production',
    'wrangler deploy --env production --api-key abc123',
  ]
  for (const command of commands) {
    await call($, command)
    const text = await bannerText($)

    expect(text, command).toContain('***')
    expect(text, command).not.toContain('abc')
    expect(w.statuses.at(-1), command).not.toContain('abc')
    await $.turn.complete(TURN)
    await $.turn.complete(TURN)
  }
  expect(await bannerText($)).toBeUndefined()
  expect(w.toasts.join(' ')).not.toContain('abc')
  // O comando que roda é o original, sem alteração.
  expect(w.ran[0]).toBe('vercel --prod --token abc123')
})

test('o texto do comando na faixa tem até 60 caracteres', async ($, on) => {
  world(on)
  await start($)
  await call($, `vercel --prod --scope ${'a'.repeat(120)}`)
  const text = (await bannerText($)) ?? ''
  const shown = text.slice('🔴 PRODUÇÃO: '.length, text.indexOf(' · '))

  expect(shown.length).toBeLessThanOrEqual(60)
  expect(shown.endsWith('…')).toBe(true)
})

test('comando que deu certo gera o lembrete com o commit', async ($, on) => {
  const w = world(on)
  await start($)
  await call($, 'vercel --prod')

  expect(w.toasts).toEqual(['Publicado em produção: commit 7e5d1c2. Avise o responsável: commit, o que subiu e o resultado.'])
})

test('comando que falhou não gera o lembrete', async ($, on) => {
  const w = world(on, { result: 'error' })
  await start($)
  await call($, 'vercel --prod')

  expect(w.toasts).toEqual([])
})

test('comando negado pelo motor não gera o lembrete', async ($, on) => {
  const w = world(on, { result: 'deny' })
  await start($)
  await call($, 'vercel --prod')

  expect(w.toasts).toEqual([])
})

test('o mod nunca nega o comando: a negação do motor passa como veio', async ($, on) => {
  world(on, { result: 'deny' })
  await start($)
  const r = await call($, 'vercel --prod')

  expect(r.deny).toBe('negado pelo motor')
  // Negado, nada rodou: sem faixa.
  expect(await bannerText($)).toBeUndefined()
})

test('a faixa fica até o fim do turno seguinte', async ($, on) => {
  world(on)
  await start($)
  await call($, 'vercel --prod')

  await $.turn.complete(TURN)
  expect(await bannerText($)).toContain('🔴 PRODUÇÃO')
  await $.turn.complete(TURN)
  expect(await bannerText($)).toBeUndefined()
})

test('o botão Ok tira a faixa e o status', async ($, on) => {
  const w = world(on)
  await start($)
  await call($, 'vercel --prod')
  const ui = await $.ui.mount({
    plugin: 'faixa-producao',
    surface: 'terminal',
    component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 5, bodyColumns: 80, scroll: { offset: 0, bodyRows: 5 }, view: {} },
  })
  await ui.press({ key: 'ok' })
  await ui.unmount()

  expect(await bannerText($)).toBeUndefined()
  expect(w.statuses.at(-1)).toBeUndefined()
})

test('/faixa-producao off desliga, on liga, status informa', async ($, on) => {
  const w = world(on)
  await start($)
  const run = (args: string) =>
    $.command.run({ command: 'faixa-producao', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

  expect((await run('status')).text).toContain('ligada')
  expect((await run('off')).text).toContain('desligada')
  expect((await run('status')).text).toContain('desligada')
  await call($, 'vercel --prod')
  expect(await bannerText($)).toBeUndefined()
  expect(w.toasts).toEqual([])
  expect(w.ran).toEqual(['vercel --prod'])

  expect((await run('on')).text).toContain('ligada')
  await call($, 'vercel --prod')
  expect(await bannerText($)).toContain('🔴 PRODUÇÃO')
})

test('erro interno (estado quebrado): o comando passa e o mod avisa', async ($, on) => {
  const w = world(on, { brokenStore: true })
  await start($)
  const r = await call($, 'vercel --prod')

  expect(r.deny).toBeUndefined()
  expect(w.ran).toEqual(['vercel --prod'])
  expect(w.toasts).toEqual(['faixa-producao: erro interno, comando liberado'])
})

test('erro interno (git e node falham): o comando passa e não há faixa', async ($, on) => {
  const w = world(on, { brokenProcess: true })
  await start($)
  const r = await call($, 'vercel --prod')

  expect(r.deny).toBeUndefined()
  expect(w.ran).toEqual(['vercel --prod'])
})

test('comando comum passa sem custo: nenhum processo é iniciado', async ($, on) => {
  const w = world(on)
  await start($)
  await call($, 'ls -la')
  await call($, 'git status')

  expect(w.argvs).toEqual([])
  expect(await bannerText($)).toBeUndefined()
})
