import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { looksLikeCorrection, memoryRequest } from './detect'
import type { ReflectText } from '../types'

const STORE_KEY = 'enabled'

const candidate = atom({ plugin: 'reflect', key: 'candidate' } as const, null as ReflectText)
const pending = atom({ plugin: 'reflect', key: 'pending' } as const, null as ReflectText)

const FROM_PERSON = new Set(['composer', 'bridge', 'unclassified'])

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      await $.command.register({
        name: 'reflect',
        description: 'Liga ou desliga a oferta de gravar correções como memória.',
        argumentHint: 'on|off|status',
      })
    } catch {
      // sem o comando, a faixa continua valendo
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'reflect' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'on' || arg === 'off') {
      await $.store.set(STORE_KEY, arg === 'on')
      if (arg === 'off') {
        await update($, candidate, () => null)
        await update($, pending, () => null)
      }
      return { text: arg === 'on' ? 'reflect ligado.' : 'reflect desligado.' }
    }
    if (arg === 'status' || arg === '') {
      const isOn = (await $.store.get(STORE_KEY)) !== false
      return { text: `reflect está ${isOn ? 'ligado' : 'desligado'}. Use /reflect on|off.` }
    }
    return { text: 'Uso: /reflect on|off|status' }
  }).catch(() => ({ text: 'reflect: não consegui executar o comando.' }))

  on('prompt.submit', async ($, e, next) => {
    // O prompt que o próprio mod envia ao apertar Gravar não conta como correção
    // e não apaga a faixa: a faixa já saiu quando o botão foi apertado.
    const kind = e.origin?.kind
    if (kind === 'plugin') return next(e)

    await update($, pending, () => null)
    const isOff = (await $.store.get(STORE_KEY)) === false
    const isPerson = kind !== undefined && FROM_PERSON.has(kind) && e.isMeta !== true && e.command === undefined
    const text = !isOff && isPerson && looksLikeCorrection(e.text) ? e.text.trim() : null
    await update($, candidate, () => text)

    return next(e)
  }).catch(($, e, next) => {
    try {
      $.ui.toast('reflect: erro interno, prompt enviado sem análise')
    } catch {
      // toast é só aviso
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && !e.isAborted) {
      const text = await read($, candidate)
      if (text !== null) {
        await update($, candidate, () => null)
        await update($, pending, () => text)
      }
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const text = await read($, pending)
    if (text === null || e.props.hasSurvey) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)

    const save = async () => {
      await update($, pending, () => null)
      const message = memoryRequest(text)
      try {
        const sent = await $.prompt.submit({
          text: message,
          asUser: true,
          consent: 'O usuário apertou "Gravar na memória" para guardar a correção como regra.',
        })
        if (sent.drop !== undefined) throw new Error(sent.drop)
      } catch {
        // Sem como enviar: deixa o texto no campo para o usuário só apertar Enter.
        try {
          await $.prompt.fill({ text: message, mode: 'replace' })
          $.ui.toast('reflect: texto no prompt, aperte Enter para gravar')
        } catch {
          $.ui.toast('reflect: não consegui enviar nem preencher o prompt')
        }
      }
    }

    return (
      <Box>
        <Text>💡 Isso parece uma correção. Gravar como regra permanente? </Text>
        <Button key="save" label="Gravar na memória" onPress={save} />
        <Text> </Text>
        <Button key="ignore" label="Ignorar" onPress={() => update($, pending, () => null)} />
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
