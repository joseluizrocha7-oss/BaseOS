import type { Register } from 'claude-code'

import {
  EXEMPLO_CELULAR,
  EXEMPLO_CPF,
  EXEMPLO_EMAIL,
  MAX_SCAN,
  isRiskyPath,
  isSuspicious,
  scan,
  shortPath,
  summarize,
} from './detect'

const STORE_KEY = 'enabled'

type Input = {
  file_path?: unknown
  notebook_path?: unknown
  content?: unknown
  new_string?: unknown
  new_source?: unknown
}

const text = (v: unknown): string => (typeof v === 'string' ? v : '')

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      await $.command.register({
        name: 'guarda-lgpd',
        description: 'Liga, desliga ou mostra o bloqueio de dado pessoal real em arquivo de teste, seed ou exemplo.',
        argumentHint: 'on|off|status',
      })
    } catch {
      // sem o comando, o hook de ferramenta continua valendo
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'guarda-lgpd' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'on' || arg === 'off') {
      await $.store.set(STORE_KEY, arg === 'on')
      return {
        text: arg === 'on'
          ? 'guarda-lgpd ligado.'
          : 'guarda-lgpd desligado: dado pessoal real em teste, seed e exemplo grava sem bloqueio.',
      }
    }
    if (arg === 'status' || arg === '') {
      const isOn = (await $.store.get(STORE_KEY)) !== false
      return { text: `guarda-lgpd está ${isOn ? 'ligado' : 'desligado'}. Use /guarda-lgpd on|off.` }
    }
    return { text: 'Uso: /guarda-lgpd on|off|status' }
  }).catch(($, e, next) => ({ text: 'guarda-lgpd: não consegui executar o comando.' }))

  on('tool.call', { tool: ['Write', 'Edit', 'NotebookEdit'] }, async ($, e, next) => {
    const input = e as unknown as Input
    const path = text(input.file_path) || text(input.notebook_path)
    const raw = text(input.content) || text(input.new_string) || text(input.new_source)
    if (path === '' || raw === '') return next(e)

    // Falha ao ler o estado é erro do próprio mod: o .catch libera a gravação.
    if ((await $.store.get(STORE_KEY)) === false) return next(e)

    const content = raw.length > MAX_SCAN ? raw.slice(0, MAX_SCAN) : raw
    if (!isRiskyPath(path, content)) return next(e)

    const findings = scan(content)
    if (!isSuspicious(findings)) return next(e)

    // Falha rápida, sem pergunta: nega com instrução e o agente regrava com dado inventado.
    const file = shortPath(path)
    const reason =
      `guarda-lgpd: possível dado pessoal real em ${file} (${summarize(findings)}). ` +
      'Regrave com dado inventado: ' +
      `CPF com DV inválido (${EXEMPLO_CPF}), ` +
      `celular com 8 dígitos finais repetidos ou em sequência (${EXEMPLO_CELULAR} ou (21) 91234-5678), ` +
      `e-mail @example.com (${EXEMPLO_EMAIL}). ` +
      'Não use o CPF 123.456.789-09 nem celular com final aleatório.'
    try {
      $.ui.toast(`guarda-lgpd: gravação recusada em ${file}; o agente deve usar dado inventado`)
    } catch {
      // toast é só aviso
    }
    return { deny: reason }
  }).catch(($, e, next) => {
    try {
      $.ui.toast('guarda-lgpd: erro interno, gravação liberada')
    } catch {
      // toast é só aviso
    }
    return next(e)
  })
}
