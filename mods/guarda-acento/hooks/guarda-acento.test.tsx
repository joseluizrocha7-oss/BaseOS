import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

function world(on: On, brokenStore = false): { ran: string[] } {
  const w = { ran: [] as string[] }
  mock.clock(on)
  if (brokenStore) {
    on('store.get', () => {
      throw new Error('store quebrado')
    })
  } else mock.store(on)
  on('command.register', () => ({ value: { command: 'guarda-acento' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', { tool: ['Bash', 'PowerShell'] }, (_, e) => {
    w.ran.push(e.command)
    return { result: { stdout: '', stderr: '', interrupted: false } }
  })
  return w
}

async function start($: any) {
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
}

const bash = ($: any, command: string) => $.tool.call({ tool: 'Bash', command })
const ps = ($: any, command: string) => $.tool.call({ tool: 'PowerShell', command })

const DENIED = [
  `cat > a.md <<'EOF'\nação e coração\nEOF`,
  `cat <<EOF > notas.md\nevolução\nEOF`,
  `cat >> a.md <<-EOF\n\tâmbito\n\tEOF`,
  `printf 'ação\\n' > a.txt`,
  `printf "%s\\n" "ação" >> a.txt`,
  `echo "olá mundo" > a.txt`,
  `echo "olá" >> a.txt`,
  `echo "olá" | tee a.txt`,
  `cat > a.md <<< "ação"`,
  `sed -i 's/a/ção/' x`,
  `sed -i.bak "s/a/ç/" x`,
  `sed -Ei 's/a/é/' x`,
  `cd /proj && echo "preço – R$ 10" > p.txt`,
]

const PASSED = [
  `cat > a.md <<'EOF'\nacao e coracao\nEOF`,
  `echo "olá"`,
  `grep "ação" arquivo`,
  `git commit -m "ação"`,
  `git commit -F - <<EOF\nação\nEOF`,
  `git commit -m "$(cat <<'EOF'\nfeat: ação do usuário\nEOF\n)"`,
  `python - <<EOF\nprint('ação')\nEOF`,
  `node - <<'EOF'\nconsole.log('ação')\nEOF`,
  `cat <<EOF\nação\nEOF`,
  `echo "olá" > /dev/null`,
  `echo "ação" 2>/dev/null`,
  `ls "ação" 2> erros.log`,
  `sed -n '1,5p' x`,
  `sed 's/a/ção/' x`,
  `echo "sed -i ação > x"`,
  `psql -c "select 'ação'" <<EOF\nEOF`,
  `echo foo > a.txt`,
  `sed -i 's/a/b/' x`,
]

test('nega gravação acentuada por heredoc, printf, echo >, tee e sed -i', async ($, on) => {
  const w = world(on)
  await start($)
  for (const command of DENIED) {
    const r = await bash($, command)
    expect({ command, deny: r.deny }).toEqual({
      command,
      deny: 'guarda-acento: texto com acento não vai por heredoc, printf, echo > ou sed -i no Git Bash (estraga o UTF-8). Grave com a ferramenta Write ou Edit.',
    })
  }
  expect(w.ran).toEqual([])
})

test('passa o mesmo comando sem acento e os casos sem gravação', async ($, on) => {
  const w = world(on)
  await start($)
  for (const command of PASSED) {
    const r = await bash($, command)
    expect({ command, deny: r.deny }).toEqual({ command, deny: undefined })
  }
  expect(w.ran).toEqual(PASSED)
})

test('cat > a.md <<EOF: com acento nega, sem acento passa', async ($, on) => {
  const w = world(on)
  await start($)
  const bad = await bash($, `cat > a.md <<'EOF'\nação\nEOF`)
  const ok = await bash($, `cat > a.md <<'EOF'\nacao\nEOF`)
  expect(bad.deny).toContain('guarda-acento')
  expect(ok.deny).toBeUndefined()
  expect(w.ran.length).toBe(1)
})

test('PowerShell: Set-Content com acento sem -Encoding nega', async ($, on) => {
  const w = world(on)
  await start($)
  const cmds = [
    `Set-Content -Path a.txt -Value "ação"`,
    `"ação" | Out-File a.txt`,
    `Add-Content a.txt "olá"`,
    `Set-Content a.txt "ação" -Encoding Default`,
    `Set-Content a.txt "ação" -Encoding ascii`,
  ]
  for (const command of cmds) {
    const r = await ps($, command)
    expect({ command, deny: r.deny }).toEqual({
      command,
      deny: 'guarda-acento: Set-Content, Add-Content e Out-File com texto acentuado precisam de -Encoding utf8 (o padrão grava ANSI ou UTF-16 e estraga o acento). Passe -Encoding utf8.',
    })
  }
  expect(w.ran).toEqual([])
})

test('PowerShell: com -Encoding utf8, sem acento ou sem gravação passa', async ($, on) => {
  const w = world(on)
  await start($)
  const cmds = [
    `Set-Content -Path a.txt -Value "ação" -Encoding utf8`,
    `Set-Content a.txt "ação" -Encoding UTF8`,
    `"ação" | Out-File a.txt -Encoding utf8NoBOM`,
    `Add-Content a.txt "olá" -Encoding:utf8`,
    `Set-Content a.txt "acao"`,
    `Write-Output "ação"`,
    `Get-Content a.txt`,
    `"ação" > a.txt`,
  ]
  for (const command of cmds) {
    const r = await ps($, command)
    expect({ command, deny: r.deny }).toEqual({ command, deny: undefined })
  }
  expect(w.ran).toEqual(cmds)
})

test('erro interno do mod deixa o comando passar', async ($, on) => {
  const w = world(on, true)
  await start($)
  const cmd = `cat > a.md <<'EOF'\nação\nEOF`
  const r = await bash($, cmd)
  expect(r.deny).toBeUndefined()
  const r2 = await ps($, `Set-Content a.txt "ação"`)
  expect(r2.deny).toBeUndefined()
  expect(w.ran.length).toBe(2)
})

test('/guarda-acento off desliga e status mostra', async ($, on) => {
  const w = world(on)
  await start($)
  const off = await $.command.run({ command: 'guarda-acento', args: 'off' } as never)
  expect(off.text).toContain('desligado')
  const r = await bash($, `echo "ação" > a.txt`)
  expect(r.deny).toBeUndefined()
  const st = await $.command.run({ command: 'guarda-acento', args: 'status' } as never)
  expect(st.text).toContain('desligado')
  await $.command.run({ command: 'guarda-acento', args: 'on' } as never)
  const r2 = await bash($, `echo "ação" > a.txt`)
  expect(r2.deny).toContain('guarda-acento')
  expect(w.ran.length).toBe(1)
})
