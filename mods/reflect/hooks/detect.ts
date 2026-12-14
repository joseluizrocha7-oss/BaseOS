// Detecção de correção do usuário. Código puro, sem custo de token.

const MAX_PROMPT = 1500
const MAX_QUOTED = 500

// Sem acento e em minúsculas: o texto também é normalizado antes de testar.
const PATTERNS: RegExp[] = [
  /\bnao (faca|use|escreva)\b/,
  /\bpare de\b/,
  /(^|[.!?,;:\n]\s*)para de\b/,
  /\bde novo\b/,
  /\bja (falei|disse)\b/,
  /\berrado\b/,
  /\bvoce esqueceu\b/,
  /\bsempre que\b/,
  /\bnunca\b/,
  /\bda proxima vez\b/,
  /\bdon'?t\b/,
  /\bstop\b/,
  /\bnever\b/,
  /\balways\b/,
  /\bwrong\b/,
]

function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[‘’]/g, "'")
    .toLowerCase()
}

/** Diz se o prompt parece uma correção. Ignora comando e texto longo. */
export function looksLikeCorrection(text: string): boolean {
  const t = text.trim()
  if (t === '' || t.length > MAX_PROMPT || t.startsWith('/')) return false
  const p = plain(t)
  return PATTERNS.some(re => re.test(p))
}

/** Mensagem que vai ao agente principal quando o usuário aperta Gravar. */
export function memoryRequest(correction: string): string {
  const t = correction.trim()
  const quoted = t.length > MAX_QUOTED ? `${t.slice(0, MAX_QUOTED - 1)}…` : t
  return (
    'Transforme esta correção em regra permanente, pela seção "Aprender com Correções" do CLAUDE.md. ' +
    'Mostre o texto da regra e o arquivo de _memoria/ onde ela entra, e grave só depois que eu confirmar. ' +
    `Correção: "${quoted}"`
  )
}
