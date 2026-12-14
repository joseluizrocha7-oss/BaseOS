import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { analyze } from './detect'
import type { Io } from './detect'
import { clip, summarize } from './proof'

const STORE_ENABLED = 'enabled'
const TIMEOUT_MS = 5000

// A faixa vive o turno em que o comando apareceu e o turno seguinte: `ends` conta
// os turnos já terminados. O botão Ok a tira antes.
const banner = atom({ plugin: 'faixa-producao', key: 'banner' } as const, null)

function ioOf($: EngineInterface): Io {
  return {
    run: async (argv, cwd) => {
      const r = await $.process.run(argv, { timeoutMs: TIMEOUT_MS, ...(cwd === undefined ? {} : { cwd }) })

      return { exitCode: r.exitCode, stdout: r.stdout }
    },
    exists: async path => {
      try {
        await $.fs.stat(path)

        return true
      } catch {
        return false
      }
    },
    list: async path => (await $.fs.list(path)).map(entry => entry.name),
    read: path => $.fs.read(path),
  }
}

async function clearBanner($: EngineInterface): Promise<void> {
  await update($, banner, () => null)
  $.ui.status(undefined)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      await $.command.register({
        name: 'faixa-producao',
        description: 'Liga, desliga ou mostra a faixa de aviso em comando de produção.',
        argumentHint: 'on|off|status',
      })
    } catch {
      // sem o comando, a faixa continua valendo
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'faixa-producao' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()

    if (arg === 'on' || arg === 'off') {
      await $.store.set(STORE_ENABLED, arg === 'on')

      return {
        text:
          arg === 'on'
            ? 'faixa-producao ligada.'
            : 'faixa-producao desligada: comando de produção roda sem a faixa de aviso.',
      }
    }
    if (arg === 'status' || arg === '') {
      const isOn = (await $.store.get(STORE_ENABLED)) !== false

      return { text: `faixa-producao está ${isOn ? 'ligada' : 'desligada'}. Use /faixa-producao on|off.` }
    }

    return { text: 'Uso: /faixa-producao on|off|status' }
  }).catch(() => ({ text: 'faixa-producao: não consegui executar o comando.' }))

  on('tool.call', { tool: ['Bash', 'PowerShell'] }, async ($, e, next) => {
    const command = typeof e.command === 'string' ? e.command : ''

    if (command === '') {
      return next(e)
    }
    // Falha ao ler o estado é erro do próprio mod: o .catch libera o comando.
    if ((await $.store.get(STORE_ENABLED)) === false) {
      return next(e)
    }
    let commit: string | undefined
    let isShown = false

    try {
      const io = ioOf($)
      const hits = await analyze(io, command)
      const hit = hits[0]

      if (hit !== undefined) {
        const gist = await summarize(io, hit.text, hit.dir, await $.clock.now())

        commit = gist.commit
        await update($, banner, () => ({ text: gist.text, ends: 0 }))
        $.ui.status(gist.text)
        isShown = true
      }
    } catch {
      // Erro do próprio mod nunca segura o comando.
    }
    const ran = await next(e)

    try {
      if (isShown) {
        if (ran.deny !== undefined) {
          await clearBanner($)
        } else if (ran.isError !== true) {
          const short = commit === undefined ? '(não identificado)' : commit.slice(0, 7)

          $.ui.toast(`Publicado em produção: commit ${short}. Avise o responsável: commit, o que subiu e o resultado.`)
        }
      }
    } catch {
      // O lembrete é só aviso.
    }

    return ran
  }).catch(($, e, next) => {
    try {
      $.ui.toast('faixa-producao: erro interno, comando liberado')
    } catch {
      // toast é só aviso
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      try {
        const current = await read($, banner)

        if (current !== null) {
          if (current.ends >= 1) {
            await clearBanner($)
          } else {
            await update($, banner, () => ({ text: current.text, ends: current.ends + 1 }))
          }
        }
      } catch {
        // a faixa some no próximo turno de qualquer jeito
      }
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const current = await read($, banner)

    if (e.props.hasSurvey || current === null) {
      return next(e)
    }
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box>
        <Text color="error" weight="bold">
          {`${clip(current.text, 400)} `}
        </Text>
        <Button key="ok" label="Ok" onPress={() => clearBanner($)} />
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
