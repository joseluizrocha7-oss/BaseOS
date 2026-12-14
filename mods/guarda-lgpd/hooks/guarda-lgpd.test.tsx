import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import { mock } from 'claude-code/testing'

import { EXEMPLO_CELULAR, EXEMPLO_CPF, EXEMPLO_EMAIL, cpfValido, isSuspicious, scan } from './detect'

// CPF inventado: 9 dígitos de base + DV calculado pelo algoritmo oficial.
function dv(base: string): string {
  let d = base
  for (const n of [9, 10]) {
    let s = 0
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i)
    d += String(((s * 10) % 11) % 10)
  }
  return d
}
const CPF_A = dv('273948156')
const CPF_B = dv('508214937')
const fmt = (d: string) => `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
// mesmo CPF com o último dígito trocado: DV inválido
const invalido = (d: string) => d.slice(0, 10) + String((Number(d[10]) + 1) % 10)

type World = { questions: { question: string; header: string }[]; written: string[] }

function world(on: On, brokenStore = false): World {
  const w: World = { questions: [], written: [] }
  mock.clock(on)
  if (brokenStore) {
    on('store.get', () => {
      throw new Error('store quebrado')
    })
  } else mock.store(on)
  on('command.register', () => ({ value: { command: 'guarda-lgpd' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  // Se o mod perguntar, a pergunta cai aqui e o teste (a) falha.
  on('tool.call', { tool: 'AskUserQuestion' }, (_, e) => {
    const q = e.questions[0]
    const question = q?.question ?? ''
    w.questions.push({ question, header: q?.header ?? '' })
    return { result: { questions: e.questions, answers: { [question]: 'Gravar' } } }
  })
  on('tool.call', { tool: ['Write', 'Edit', 'NotebookEdit'] }, (_, e) => {
    w.written.push(JSON.stringify(e))
    return { result: {} as never }
  })
  return w
}

async function start($: any, isInteractive = true) {
  await $.session.start({ cwd: '/', surface: isInteractive ? 'terminal' : null, isInteractive })
}

const write = ($: any, file_path: string, content: string) =>
  $.tool.call({ tool: 'Write', file_path, content })

test('seed com CPF válido: nega com instrução, resumo mascarado e sem pergunta (sessão interativa)', async ($, on) => {
  const w = world(on)
  await start($)
  const r = await write($, '/proj/db/seed/users.ts', `export const u = { cpf: '${fmt(CPF_A)}' }`)
  expect(w.questions).toEqual([])
  expect(w.written).toEqual([])
  const reason: string = r.deny
  expect(reason).toContain('guarda-lgpd: possível dado pessoal real em seed/users.ts')
  expect(reason).toContain('1 CPF válido')
  expect(reason).toContain(`***.${CPF_A.slice(3, 6)}.${CPF_A.slice(6, 9)}-**`)
  expect(reason).toContain('Regrave com dado inventado')
  expect(reason).toContain(EXEMPLO_CPF)
  expect(reason).toContain(EXEMPLO_CELULAR)
  expect(reason).toContain(EXEMPLO_EMAIL)
  expect(reason).not.toContain(CPF_A)
  expect(reason).not.toContain(fmt(CPF_A))
})

test('sessão não interativa nega do mesmo jeito, sem perguntar', async ($, on) => {
  const w = world(on)
  await start($, false)
  const r = await write($, '/proj/db/seed/users.ts', `cpf: '${fmt(CPF_A)}'`)
  expect(r.deny).toContain('Regrave com dado inventado')
  expect(w.questions).toEqual([])
})

test('nunca chama $.ui.ask: 4 gravações suspeitas, 0 perguntas', async ($, on) => {
  const w = world(on)
  await start($)
  await write($, 'C:\\proj\\public\\dados.json', `{"cpf":"${fmt(CPF_A)}"}`)
  await write($, '/proj/out/clientes.csv', `nome,cpf\nX,${fmt(CPF_A)}\n`)
  await write($, '/proj/out/dump.sql', `INSERT INTO t VALUES ('${CPF_A}');`)
  await write($, '/proj/sites/a/index.html', `<p>${fmt(CPF_A)}</p>`)
  expect(w.questions).toEqual([])
  expect(w.written).toEqual([])
})

test('11 dígitos seguidos também contam, e os 2 CPFs entram no resumo', async ($, on) => {
  world(on)
  await start($)
  const r = await write($, '/proj/src/__tests__/a.test.ts', `const a = "${CPF_A}"; const b = "${fmt(CPF_B)}"`)
  expect(r.deny).toContain('guarda-lgpd: possível dado pessoal real em __tests__/a.test.ts')
  expect(r.deny).toContain('2 CPFs válidos')
})

test('os exemplos inventados do motivo não são marcados (sem laço)', async ($, on) => {
  const w = world(on)
  // pelo detector
  expect(cpfValido(EXEMPLO_CPF.replace(/\D/g, ''))).toBe(false)
  const body = [EXEMPLO_CPF, EXEMPLO_CELULAR, '(21) 91234-5678', EXEMPLO_EMAIL, 'teste@gmail.com'].join('\n')
  const f = scan(body)
  expect(f).toEqual({ cpfs: [], cnpjs: 0, phones: 0, emails: 0, health: 0 })
  expect(isSuspicious(f)).toBe(false)
  // pelo hook: o agente regrava com os exemplos e a gravação passa
  await start($)
  const r = await write($, '/proj/db/seed/users.ts', body)
  expect(r.deny).toBeUndefined()
  expect(w.written.length).toBe(1)
})

test('não marca CPF inválido, famoso nem sequência óbvia', async ($, on) => {
  const w = world(on)
  await start($)
  const body = [
    fmt(invalido(CPF_A)),
    '000.000.000-00',
    '111.111.111-11',
    '123.456.789-09',
    '(11) 99999-9999',
    '(21) 91234-5678',
    '(31) 90000-0000',
  ].join('\n')
  const r = await write($, '/proj/db/seed/users.ts', body)
  expect(r.deny).toBeUndefined()
  expect(w.written.length).toBe(1)
})

test('não marca e-mail @example.com nem teste@gmail.com', async ($, on) => {
  const w = world(on)
  await start($)
  const body = 'maria@example.com\njoao@example.com\nana@x.test\nteste@gmail.com\nteste2@hotmail.com\n'
  const r = await write($, '/proj/tests/fixtures/users.json', body)
  expect(r.deny).toBeUndefined()
  expect(w.written.length).toBe(1)
})

test('arquivo fora de teste, seed ou pasta publicada passa', async ($, on) => {
  const w = world(on)
  await start($)
  const r = await write($, '/proj/src/clientes/service.ts', `const cpf = '${fmt(CPF_A)}'`)
  expect(r.deny).toBeUndefined()
  expect(w.written.length).toBe(1)
})

test('Edit e NotebookEdit olham o texto novo', async ($, on) => {
  world(on)
  await start($)
  const a = await $.tool.call({
    tool: 'Edit',
    file_path: '/proj/e2e/data.ts',
    old_string: 'x',
    new_string: `cpf: '${fmt(CPF_A)}'`,
  })
  const b = await $.tool.call({
    tool: 'NotebookEdit',
    notebook_path: '/proj/examples/n.ipynb',
    new_source: `cpf = '${fmt(CPF_B)}'`,
  })
  expect(a.deny).toContain('guarda-lgpd')
  expect(b.deny).toContain('guarda-lgpd')
})

test('celular + e-mail real juntos negam; um sinal só não', async ($, on) => {
  world(on)
  await start($)
  expect((await write($, '/proj/seeds/a.ts', 'tel: "(11) 98421-7365"')).deny).toBeUndefined()
  expect((await write($, '/proj/seeds/b.ts', 'maria.silva@gmail.com')).deny).toBeUndefined()
  const r = await write($, '/proj/seeds/c.ts', 'tel: "+55 11 98421-7365", mail: "maria.silva@gmail.com"')
  expect(r.deny).toContain('1 celular')
  expect(r.deny).toContain('1 e-mail de domínio real')
  expect(r.deny).not.toContain('98421')
  expect(r.deny).not.toContain('maria.silva')
})

test('termo de saúde com nome só reforça outro sinal', async ($, on) => {
  world(on)
  await start($)
  expect((await write($, '/proj/seeds/a.csv', 'Beneficiário: Maria Souza Lima, CID J45.0\n')).deny).toBeUndefined()
  const r = await write($, '/proj/seeds/b.csv', 'Beneficiário: Maria Souza Lima, CID J45.0, tel (11) 98421-7365\n')
  expect(r.deny).toContain('termo de saúde')
})

test('erro interno do mod deixa gravar', async ($, on) => {
  const w = world(on, true)
  await start($)
  const r = await write($, '/proj/db/seed/users.ts', `cpf: '${fmt(CPF_A)}'`)
  expect(r.deny).toBeUndefined()
  expect(w.written.length).toBe(1)
  expect(w.questions).toEqual([])
})

test('arquivo grande: só os primeiros 2 MB valem', async ($, on) => {
  world(on)
  await start($)
  const filler = 'x'.repeat(2 * 1024 * 1024 + 10)
  expect((await write($, '/proj/seeds/big.txt', `${filler}\n${fmt(CPF_A)}`)).deny).toBeUndefined()
  expect((await write($, '/proj/seeds/big2.txt', `${fmt(CPF_A)}\n${filler}`)).deny).toContain('guarda-lgpd')
})

test('/guarda-lgpd off libera e status mostra; on volta a negar', async ($, on) => {
  const w = world(on)
  await start($)
  const off = await $.command.run({ command: 'guarda-lgpd', args: 'off' } as never)
  expect(off.text).toContain('desligado')
  const r = await write($, '/proj/db/seed/users.ts', `cpf: '${fmt(CPF_A)}'`)
  expect(r.deny).toBeUndefined()
  expect(w.written.length).toBe(1)
  expect(w.questions).toEqual([])
  const st = await $.command.run({ command: 'guarda-lgpd', args: 'status' } as never)
  expect(st.text).toContain('desligado')
  await $.command.run({ command: 'guarda-lgpd', args: 'on' } as never)
  const r2 = await write($, '/proj/db/seed/users.ts', `cpf: '${fmt(CPF_A)}'`)
  expect(r2.deny).toContain('guarda-lgpd')
})
