import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

// Monta o mundo embaixo do mod: sessão interativa, arquivos de mentira,
// git de mentira e a resposta do usuário ao diálogo.
type World = { questions: string[]; ran: string[] }

function world(
  on: On,
  answer: string | 'throw',
  broken: { store?: true; stat?: true; git?: true } = {},
): World {
  const w: World = { questions: [], ran: [] }
  mock.clock(on)
  if (broken.store) {
    on('store.get', () => {
      throw new Error('store quebrado')
    })
  } else mock.store(on)
  on('command.register', () => ({ value: { command: 'blast-radius' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  // o motor resolve o caminho contra a pasta do mod; o mock devolve ao relativo
  const rel = (p: string) => p.replace(/\\/g, '/').replace(/^.*\/blast-radius\//, '')

  const tree: Record<string, { kind: 'file' | 'dir'; children?: string[] }> = {
    build: { kind: 'dir', children: ['a.js', 'b.js', 'sub'] },
    'build/sub': { kind: 'dir', children: ['c.js'] },
    'a.txt': { kind: 'file' },
  }
  on('fs.stat', (_, e) => {
    const n = tree[rel(e.path)]
    if (!n || broken.stat) throw new Error('ENOENT')
    return { value: { kind: n.kind, size: 1, mtimeMs: 0, isLink: false } }
  })
  on('fs.list', (_, e) => {
    const n = tree[rel(e.path)]
    return {
      value: (n?.children ?? []).map(name => ({
        name,
        kind: tree[`${rel(e.path)}/${name}`]?.kind ?? 'file',
        size: 1,
        mtimeMs: 0,
        isLink: false,
      })),
    }
  })
  on('process.run', (_, e) => ({
    value: {
      exitCode: broken.git ? 128 : 0,
      stdout: broken.git ? '' : ' M src/app.ts\nM  README.md\n?? notas.txt\n',
      stderr: '',
      isStdoutTruncated: false,
      isStderrTruncated: false,
    },
  }))

  on('tool.call', { tool: 'AskUserQuestion' }, (_, e) => {
    const q = e.questions[0]?.question ?? ''
    w.questions.push(q)
    if (answer === 'throw') throw new Error('sem diálogo')
    return { result: { questions: e.questions, answers: { [q]: answer } } }
  })
  on('tool.call', { tool: ['Bash', 'PowerShell'] }, (_, e) => {
    w.ran.push(e.command)
    return { result: { stdout: '', stderr: '', interrupted: false } }
  })
  return w
}

async function start($: any) {
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
}

// 14/12/2026: apagar arquivo não pergunta mais; quem barra o irreversível é a
// guarda global (guarda.mjs, regraApagarRecursivo).
test('não pergunta mais para apagar arquivo, recursivo ou com curinga', async ($, on) => {
  const w = world(on, 'Cancelar')
  await start($)
  const cmds: [string, string][] = [
    ['Bash', 'rm -rf build'],
    ['Bash', 'rm -rf "$W/x/.visual-tmp"'],
    ['PowerShell', 'Remove-Item -Recurse -Force build'],
    ['Bash', 'rm *.log'],
    ['Bash', 'bash -c "rm -rf build"'],
    ['Bash', 'cd build && rm -rf *'],
    ['Bash', 'cmd /c "rmdir /s /q build"'],
    ['Bash', 'del /s /q build'],
    ['Bash', 'sudo rm -rf /tmp/x'],
    ['PowerShell', 'Remove-Item build\\* -Force'],
  ]
  for (const [tool, command] of cmds) {
    const r = await $.tool.call({ tool, command })
    expect(r.deny).toBeUndefined()
  }
  expect(w.questions).toEqual([])
  expect(w.ran).toEqual(cmds.map(c => c[1]))
})

test('sessão não interativa também deixa apagar arquivo passar', async ($, on) => {
  const w = world(on, 'Cancelar')
  await $.session.start({ cwd: '/', surface: null, isInteractive: false })
  const r = await $.tool.call({ tool: 'Bash', command: 'rm -rf build' })
  expect(r.deny).toBeUndefined()
  expect(w.ran).toEqual(['rm -rf build'])
})

test('pergunta para git reset --hard e lista os modificados', async ($, on) => {
  const w = world(on, 'Prosseguir')
  await start($)
  await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(w.questions.length).toBe(1)
  expect(w.questions[0]).toContain('git reset --hard')
  expect(w.questions[0]).toContain('2 arquivos modificados')
  expect(w.questions[0]).toContain('src/app.ts')
  expect(w.questions[0]).not.toContain('notas.txt')
})

test('git clean -fd lista os não rastreados', async ($, on) => {
  const w = world(on, 'Prosseguir')
  await start($)
  await $.tool.call({ tool: 'Bash', command: 'git clean -fd' })
  expect(w.questions[0]).toContain('notas.txt')
})

test('SQL, nuvem e git push --force descrevem o alvo sem lista', async ($, on) => {
  const w = world(on, 'Prosseguir')
  await start($)
  const cmds = [
    'psql -c "DROP TABLE clientes"',
    'psql -c "DELETE FROM clientes"',
    'psql -c "TRUNCATE clientes"',
    'supabase db reset',
    'npx prisma migrate reset --force',
    'wrangler r2 bucket delete meu-balde',
    'vercel rm projeto-x',
    'git push --force origin main',
    'git push -f',
    'git branch -D velho',
    'find . -name "*.log" -delete',
    'find . -name "*.tmp" -exec rm {} \;',
    'git checkout -- .',
    'git restore .',
    'Format-Volume -DriveLetter D',
    'psql -c "drop schema public cascade"',
  ]
  for (const command of cmds) await $.tool.call({ tool: 'Bash', command })
  expect(w.questions.length).toBe(cmds.length)
  expect(w.questions[0]).toContain('clientes')
  expect(w.questions[5]).toContain('meu-balde')
})

test('não pergunta para comando comum', async ($, on) => {
  const w = world(on, 'Prosseguir')
  await start($)
  const safe = [
    'rm a.txt',
    'rm -f a.txt',
    'git status',
    'git push origin main',
    'git reset --soft HEAD~1',
    'git clean -n',
    'git restore --staged .',
    'rmdir vazia',
    'git checkout -b nova',
    'git commit -m "remove DROP TABLE do exemplo"',
    'ls -la',
    'echo "rm -rf build"',
    'psql -c "DELETE FROM clientes WHERE id = 3"',
    'psql -c "SELECT * FROM t"',
    'truncate -s 0 app.log',
    'npm run build',
    'Remove-Item a.txt',
    'Remove-Item -Force a.txt',
  ]
  for (const command of safe) await $.tool.call({ tool: 'Bash', command })
  expect(w.questions).toEqual([])
  expect(w.ran).toEqual(safe)
})

test('cancelar nega com o motivo', async ($, on) => {
  const w = world(on, 'Cancelar')
  await start($)
  const r = await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(r.deny).toBe('blast-radius: o usuário cancelou: git reset --hard')
  expect(w.ran).toEqual([])
})

test('sem como perguntar, nega', async ($, on) => {
  const w = world(on, 'throw')
  await start($)
  const r = await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(r.deny).toContain('blast-radius: não deu para perguntar')
  expect(w.ran).toEqual([])
})

test('sessão não interativa nega sem perguntar', async ($, on) => {
  const w = world(on, 'Prosseguir')
  await $.session.start({ cwd: '/', surface: null, isInteractive: false })
  const r = await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(r.deny).toContain('sessão sem interação')
  expect(w.questions).toEqual([])
})

test('erro interno do mod deixa o comando passar', async ($, on) => {
  // o estado quebra: o mod não decidiu nada, então o comando segue
  const w = world(on, 'Cancelar', { store: true })
  await start($)
  const r = await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(r.deny).toBeUndefined()
  expect(w.ran).toEqual(['git reset --hard'])
  expect(w.questions).toEqual([])
})

test('falha ao listar os alvos ainda pergunta', async ($, on) => {
  const w = world(on, 'Prosseguir', { git: true })
  await start($)
  await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(w.questions.length).toBe(1)
  expect(w.questions[0]).toContain('Não deu para listar os arquivos')
})

test('/blast-radius off desliga e status mostra', async ($, on) => {
  const w = world(on, 'Cancelar')
  await start($)
  const off = await $.command.run({ command: 'blast-radius', args: 'off' } as never)
  expect(off.text).toContain('desligado')
  const r = await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(r.deny).toBeUndefined()
  expect(w.questions).toEqual([])
  const st = await $.command.run({ command: 'blast-radius', args: 'status' } as never)
  expect(st.text).toContain('desligado')
  await $.command.run({ command: 'blast-radius', args: 'on' } as never)
  const r2 = await $.tool.call({ tool: 'Bash', command: 'git reset --hard' })
  expect(r2.deny).toContain('cancelou')
})
