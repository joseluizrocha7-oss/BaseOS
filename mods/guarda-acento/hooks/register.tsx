import type { Register } from 'claude-code'

import { DENY_BASH, DENY_PS, bashBreaksUtf8, powershellBreaksUtf8 } from './detect'

const STORE_KEY = 'enabled'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      await $.command.register({
        name: 'guarda-acento',
        description: 'Liga, desliga ou mostra a trava de texto acentuado gravado por heredoc, printf, echo > ou sed -i.',
        argumentHint: 'on|off|status',
      })
    } catch {
      // sem o comando, o hook de ferramenta continua valendo
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'guarda-acento' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'on' || arg === 'off') {
      await $.store.set(STORE_KEY, arg === 'on')
      return {
        text: arg === 'on'
          ? 'guarda-acento ligado.'
          : 'guarda-acento desligado: texto acentuado grava por heredoc, printf e sed -i sem trava.',
      }
    }
    if (arg === 'status' || arg === '') {
      const isOn = (await $.store.get(STORE_KEY)) !== false
      return { text: `guarda-acento está ${isOn ? 'ligado' : 'desligado'}. Use /guarda-acento on|off.` }
    }
    return { text: 'Uso: /guarda-acento on|off|status' }
  }).catch(($, e, next) => ({ text: 'guarda-acento: não consegui executar o comando.' }))

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const command = typeof e.command === 'string' ? e.command : ''
    if (command === '') return next(e)

    // Falha ao ler o estado é erro do próprio mod: o .catch libera o comando.
    if ((await $.store.get(STORE_KEY)) === false) return next(e)

    if (bashBreaksUtf8(command)) return { deny: DENY_BASH }
    return next(e)
  }).catch(($, e, next) => {
    try {
      $.ui.toast('guarda-acento: erro interno, comando liberado')
    } catch {
      // toast é só aviso
    }
    return next(e)
  })

  on('tool.call', { tool: 'PowerShell' }, async ($, e, next) => {
    const command = typeof e.command === 'string' ? e.command : ''
    if (command === '') return next(e)

    if ((await $.store.get(STORE_KEY)) === false) return next(e)

    if (powershellBreaksUtf8(command)) return { deny: DENY_PS }
    return next(e)
  }).catch(($, e, next) => {
    try {
      $.ui.toast('guarda-acento: erro interno, comando liberado')
    } catch {
      // toast é só aviso
    }
    return next(e)
  })
}
