import type { Register } from 'claude-code'

import { analyze } from './detect'
import { describe } from './targets'
import type { Io } from './targets'

const STORE_KEY = 'enabled'
const GO = 'Prosseguir'
const STOP = 'Cancelar'

export const register: Register = on => {
  // false só quando a sessão avisou que ninguém está no prompt (-p, SDK).
  let isInteractive: boolean | undefined

  on('session.start', async ($, e, next) => {
    isInteractive = e.isInteractive
    try {
      await $.command.register({
        name: 'blast-radius',
        description: 'Liga, desliga ou mostra a confirmação antes de comando destrutivo.',
        argumentHint: 'on|off|status',
      })
    } catch {
      // sem o comando, o hook de ferramenta continua valendo
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'blast-radius' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'on' || arg === 'off') {
      await $.store.set(STORE_KEY, arg === 'on')
      return { text: arg === 'on' ? 'blast-radius ligado.' : 'blast-radius desligado: comandos destrutivos rodam sem pergunta.' }
    }
    if (arg === 'status' || arg === '') {
      const isOn = (await $.store.get(STORE_KEY)) !== false
      return { text: `blast-radius está ${isOn ? 'ligado' : 'desligado'}. Use /blast-radius on|off.` }
    }
    return { text: 'Uso: /blast-radius on|off|status' }
  }).catch(($, e, next) => ({ text: 'blast-radius: não consegui executar o comando.' }))

  on('tool.call', { tool: ['Bash', 'PowerShell'] }, async ($, e, next) => {
    const command = typeof e.command === 'string' ? e.command : ''
    if (command === '') return next(e)

    // Falha ao ler o estado é erro do próprio mod: o .catch libera o comando.
    if ((await $.store.get(STORE_KEY)) === false) return next(e)

    const findings = analyze(command)
    if (findings.length === 0) return next(e)

    const reason = findings.map(f => f.reason).join(' + ')
    if (isInteractive === false) {
      return { deny: `blast-radius: sessão sem interação, não dá para confirmar: ${reason}` }
    }

    const io: Io = {
      now: () => $.clock.now(),
      list: path => $.fs.list(path),
      stat: path => $.fs.stat(path),
      run: argv => $.process.run(argv, { timeoutMs: 5000 }),
    }
    const blocks: string[] = []
    for (const f of findings.slice(0, 3)) {
      blocks.push(`Motivo: ${f.reason}\n${await describe(io, f)}`)
    }
    if (findings.length > 3) blocks.push(`… e mais ${findings.length - 3} ação(ões) destrutiva(s) no mesmo comando.`)
    const shown = command.length > 200 ? `${command.slice(0, 199)}…` : command
    const question = `Comando destrutivo\n\n$ ${shown}\n\n${blocks.join('\n\n')}\n\nProsseguir?`

    let answer: string
    try {
      answer = await $.ui.ask(question, { options: [STOP, GO], header: 'Destrutivo' })
    } catch {
      return { deny: `blast-radius: não deu para perguntar ao usuário: ${reason}` }
    }
    if (answer === GO) return next(e)
    return { deny: `blast-radius: o usuário cancelou: ${reason}` }
  }).catch(($, e, next) => {
    try {
      $.ui.toast('blast-radius: erro interno, comando liberado')
    } catch {
      // toast é só aviso
    }
    return next(e)
  })
}
