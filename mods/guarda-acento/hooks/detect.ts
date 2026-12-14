// Lógica pura do guarda-acento: acha comando de Bash/PowerShell que grava
// texto acentuado por um caminho que estraga o UTF-8. Nada aqui usa `$`.

export const DENY_BASH =
  'guarda-acento: texto com acento não vai por heredoc, printf, echo > ou sed -i no Git Bash (estraga o UTF-8). Grave com a ferramenta Write ou Edit.'
export const DENY_PS =
  'guarda-acento: Set-Content, Add-Content e Out-File com texto acentuado precisam de -Encoding utf8 (o padrão grava ANSI ou UTF-16 e estraga o acento). Passe -Encoding utf8.'

const NON_ASCII = /[^\x00-\x7F]/

// Interpretadores que leem o script do stdin e não gravam o texto como arquivo.
const STDIN_READERS = new Set(['python', 'python3', 'py', 'node', 'nodejs', 'deno', 'bun', 'ruby', 'php', 'git'])
const PRODUCERS = new Set(['echo', 'printf', 'cat', 'tee', 'print'])
const WRAPPERS = new Set(['sudo', 'env', 'command', 'time', 'nohup', 'exec', 'builtin', 'then', 'do', 'else', 'if', 'while', '!', '{'])

type Scanned = { shell: string; heredocs: number }

/**
 * Percorre o comando como o shell: troca o conteúdo de aspas por `""` e remove o
 * corpo dos heredocs. Sobra só o "esqueleto" do shell, onde `>` e `tee` são
 * de verdade. Aspas, `$(...)` e heredocs dentro de aspas ficam de fora.
 */
function skeleton(cmd: string): Scanned {
  const n = cmd.length
  let i = 0
  let shell = ''
  let heredocs = 0
  const pending: { delim: string; strip: boolean }[] = []

  const HEREDOC = /^<<(-?)[ \t]*(?:'([^']*)'|"([^"]*)"|\\?([\w.-]+))/

  const consumeBodies = (list: { delim: string; strip: boolean }[]) => {
    for (const p of list) {
      while (i < n) {
        let end = cmd.indexOf('\n', i)
        if (end === -1) end = n
        let line = cmd.slice(i, end).replace(/\r$/, '')
        i = Math.min(end + 1, n)
        if (p.strip) line = line.replace(/^\t+/, '')
        if (line === p.delim) break
      }
    }
    list.length = 0
  }

  const skipSingle = () => {
    const close = cmd.indexOf("'", i + 1)
    i = close === -1 ? n : close + 1
  }
  const skipDouble = () => {
    i++
    while (i < n) {
      const c = cmd[i]
      if (c === '\\') i += 2
      else if (c === '"') {
        i++
        return
      } else if (c === '$' && cmd[i + 1] === '(') skipSubst()
      else i++
    }
  }
  const skipSubst = () => {
    i += 2
    let depth = 1
    const local: { delim: string; strip: boolean }[] = []
    while (i < n && depth > 0) {
      const c = cmd[i]
      if (c === '\\') i += 2
      else if (c === "'") skipSingle()
      else if (c === '"') skipDouble()
      else if (c === '(') {
        depth++
        i++
      } else if (c === ')') {
        depth--
        i++
      } else if (c === '<' && cmd[i + 1] === '<' && cmd[i + 2] !== '<') {
        const m = HEREDOC.exec(cmd.slice(i))
        if (m) {
          local.push({ delim: m[2] ?? m[3] ?? m[4] ?? '', strip: m[1] === '-' })
          i += m[0].length
        } else i += 2
      } else if (c === '\n' && local.length > 0) {
        i++
        consumeBodies(local)
      } else i++
    }
  }

  while (i < n) {
    const c = cmd[i]
    if (c === '\\') {
      // caractere escapado (`\>`) não é operador: vira letra comum
      shell += cmd[i + 1] === '\n' ? ' ' : '_'
      i += 2
    } else if (c === "'") {
      skipSingle()
      shell += '""'
    } else if (c === '"') {
      skipDouble()
      shell += '""'
    } else if (c === '#' && (i === 0 || /\s/.test(cmd[i - 1] ?? ''))) {
      const end = cmd.indexOf('\n', i)
      i = end === -1 ? n : end
    } else if (c === '<' && cmd[i + 1] === '<' && cmd[i + 2] === '<') {
      shell += '<<<'
      i += 3
    } else if (c === '<' && cmd[i + 1] === '<') {
      const m = HEREDOC.exec(cmd.slice(i))
      if (m) {
        pending.push({ delim: m[2] ?? m[3] ?? m[4] ?? '', strip: m[1] === '-' })
        heredocs++
        shell += '<<'
        i += m[0].length
      } else {
        shell += '<<'
        i += 2
      }
    } else if (c === '\n') {
      shell += '\n'
      i++
      if (pending.length > 0) consumeBodies(pending)
    } else {
      shell += c
      i++
    }
  }
  return { shell, heredocs }
}

function commandWord(words: string[]): { cmd: string; args: string[] } {
  let k = 0
  while (k < words.length) {
    const w = words[k] ?? ''
    if (/^[A-Za-z_]\w*=/.test(w) || WRAPPERS.has(w.toLowerCase())) k++
    else break
  }
  const first = (words[k] ?? '').replace(/\\/g, '/').split('/').pop() ?? ''
  return { cmd: first.toLowerCase().replace(/\.exe$/, ''), args: words.slice(k + 1) }
}

const REDIRECT = /(\d*|&)>>?(?!&)[ \t]*([^\s<>|&;]*)/g

/** Redireciona stdout (ou stdout+stderr) para arquivo de verdade? */
function redirectsToFile(seg: string): boolean {
  for (const m of seg.matchAll(REDIRECT)) {
    if (m[1] === '2') continue
    const target = m[2] ?? ''
    if (target === '' || /^\/dev\//.test(target) || /^nul$/i.test(target)) continue
    return true
  }
  return false
}

/** true quando o comando do Bash grava texto acentuado de um jeito que estraga o UTF-8. */
export function bashBreaksUtf8(command: string): boolean {
  if (!NON_ASCII.test(command)) return false
  const { shell } = skeleton(command)

  for (const seg of shell.split(/&&|\|\||[;|\n()`]/)) {
    const words = seg.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) continue
    const { cmd, args } = commandWord(words)
    const hasHeredoc = /<<(?!<)/.test(seg)

    if (cmd === 'tee' && args.some(a => !a.startsWith('-') && !/^\/dev\//.test(a))) return true
    if (cmd === 'sed' && args.some(a => /^-[A-Za-z]*i/.test(a) || a.startsWith('--in-place'))) return true
    if (cmd === 'perl' && args.some(a => /^-[A-Za-z]*i/.test(a))) return true

    if (redirectsToFile(seg)) {
      if (PRODUCERS.has(cmd)) return true
      if (hasHeredoc && !STDIN_READERS.has(cmd)) return true
    }
  }
  return false
}

const PS_WRITER = /\b(?:Set-Content|Add-Content|Out-File)\b/i
const PS_UTF8 = /-enc[a-z]*[\s:]+['"]?utf-?8(?:nobom|bom)?['"]?(?![\w-])/i

/** true quando o PowerShell grava texto acentuado sem -Encoding utf8. */
export function powershellBreaksUtf8(command: string): boolean {
  if (!NON_ASCII.test(command)) return false
  if (!PS_WRITER.test(command)) return false
  return !PS_UTF8.test(command)
}
