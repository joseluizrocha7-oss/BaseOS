import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = {
  plugin: 'reflect',
  surface: 'terminal',
  component: 'AbovePrompt',
  requestId: 'reflect',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

type World = { sent: { text: string; kind: string }[]; filled: string[] }

function world(on: On, opts: { submitFails?: true; storeBroken?: true } = {}): World {
  const w: World = { sent: [], filled: [] }
  if (opts.storeBroken) {
    on('store.get', () => {
      throw new Error('store quebrado')
    })
  } else mock.store(on)
  on('command.register', () => ({ value: { command: 'reflect' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => {
    // o fundo do motor: o prompt chegou à sessão
    w.sent.push({ text: e.text, kind: e.origin.kind })
    if (e.origin.kind === 'plugin' && opts.submitFails) throw new Error('sem sessão')
    return { text: e.text }
  })
  on('turn.complete', () => ({ text: '' }))
  on('prompt.fill', (_, e) => {
    w.filled.push(e.text)
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  return w
}

// O prompt como o motor o levanta quando o usuário aperta Enter.
function typed($: any, text: string) {
  return $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } })
}

async function turn($: any, text: string) {
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await typed($, text)
  await $.turn.complete({
    answer: 'ok',
    durationMs: 10,
    isAborted: false,
    turnId: 't1',
    reason: 'answer',
  })
}

const SAVE = /Gravar como regra permanente/

test('"não use emoji" mostra a faixa depois do turno', async ($, on) => {
  world(on)
  await turn($, 'não use emoji nas respostas')
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: SAVE })).toBeDefined()
  expect(await ui.find({ key: 'save' })).toBeDefined()
  expect(await ui.find({ key: 'ignore' })).toBeDefined()
  await ui.unmount()
})

test('"rode os testes" não mostra a faixa', async ($, on) => {
  world(on)
  await turn($, 'rode os testes')
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: SAVE })).toBeUndefined()
  await ui.unmount()
})

test('a faixa só aparece depois do turno, não durante', async ($, on) => {
  world(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await typed($, 'nunca mais faça isso')
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: SAVE })).toBeUndefined()
  await ui.unmount()
})

test('detecta os termos em português e inglês, e ignora o resto', async ($, on) => {
  world(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const hits = [
    'não faça isso',
    'Não escreva em inglês',
    'pare de usar tabela',
    'Para de repetir',
    'refaz de novo',
    'já falei isso',
    'já disse que não',
    'isso está errado',
    'você esqueceu o teste',
    'sempre que mexer no banco, avise',
    'nunca apague a pasta',
    'da próxima vez rode o lint',
    "don't use var",
    'stop adding comments',
    'never commit .env',
    'always run the tests',
    'that is wrong',
  ]
  const misses = [
    'rode os testes',
    'crie o arquivo de configuração',
    'o que faz essa função?',
    '/clear nunca',
    `nunca ${'x'.repeat(1500)}`,
  ]
  for (const text of hits) {
    await turn($, text)
    const ui = await $.ui.mount(BAND)
    expect(await ui.find({ type: 'Text', text: SAVE }), text).toBeDefined()
    await ui.unmount()
  }
  for (const text of misses) {
    await turn($, text)
    const ui = await $.ui.mount(BAND)
    expect(await ui.find({ type: 'Text', text: SAVE }), text).toBeUndefined()
    await ui.unmount()
  }
})

test('Gravar envia a mensagem certa ao agente e a faixa some', async ($, on) => {
  const w = world(on)
  await turn($, 'não use emoji nas respostas')
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'save' })

  const mine = w.sent.filter(s => s.kind === 'plugin')
  expect(mine.length).toBe(1)
  expect(mine[0]?.text).toBe(
    'Transforme esta correção em regra permanente, pela seção "Aprender com Correções" do CLAUDE.md. ' +
      'Mostre o texto da regra e o arquivo de _memoria/ onde ela entra, e grave só depois que eu confirmar. ' +
      'Correção: "não use emoji nas respostas"',
  )
  expect(w.filled).toEqual([])
  expect(await ui.find({ type: 'Text', text: SAVE })).toBeUndefined()
  await ui.unmount()
})

test('o texto citado é cortado em 500 caracteres', async ($, on) => {
  const w = world(on)
  await turn($, `não use ${'a'.repeat(1000)}`)
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'save' })
  const text = w.sent.find(s => s.kind === 'plugin')?.text ?? ''
  const quoted = text.slice(text.indexOf('Correção: "') + 'Correção: "'.length, -1)
  expect(quoted.length).toBe(500)
  expect(quoted.endsWith('…')).toBe(true)
  await ui.unmount()
})

test('sem como enviar, Gravar preenche o prompt', async ($, on) => {
  const w = world(on, { submitFails: true })
  await turn($, 'não use emoji nas respostas')
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'save' })
  expect(w.filled.length).toBe(1)
  expect(w.filled[0]).toContain('Correção: "não use emoji nas respostas"')
  await ui.unmount()
})

test('Ignorar some e nada é enviado', async ($, on) => {
  const w = world(on)
  await turn($, 'já falei para não usar emoji')
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'ignore' })
  expect(await ui.find({ type: 'Text', text: SAVE })).toBeUndefined()
  expect(w.sent.filter(s => s.kind === 'plugin')).toEqual([])
  expect(w.filled).toEqual([])
  await ui.unmount()
})

test('o próximo prompt apaga a faixa', async ($, on) => {
  world(on)
  await turn($, 'não use emoji')
  await typed($, 'obrigado')
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: SAVE })).toBeUndefined()
  await ui.unmount()
})

test('/reflect off desliga a detecção', async ($, on) => {
  world(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const off = await $.command.run({ command: 'reflect', args: 'off' } as never)
  expect(off.text).toContain('desligado')
  await turn($, 'não use emoji')
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: SAVE })).toBeUndefined()
  await ui.unmount()
  const st = await $.command.run({ command: 'reflect', args: 'status' } as never)
  expect(st.text).toContain('desligado')
})

test('erro interno não trava o prompt', async ($, on) => {
  const w = world(on, { storeBroken: true })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const r = await typed($, 'não use emoji')
  expect(r.text).toBe('não use emoji')
  expect(w.sent.map(s => s.text)).toEqual(['não use emoji'])
})
