// Lógica pura do guarda-lgpd: caminho de risco e busca de dado pessoal real.
// Nada aqui usa `$`: é testável sem o motor.

export const MAX_SCAN = 2 * 1024 * 1024

const TEST_TOKENS = new Set([
  'test', 'tests', 'teste', 'testes', 'spec', 'seed', 'seeds',
  'fixture', 'fixtures', 'mock', 'mocks', 'exemplo', 'exemplos',
  'example', 'examples', 'e2e',
])
const PUBLISHED_DIRS = new Set(['public', 'sites', 'static', 'dist'])
const EXPORT_EXT = /\.(csv|tsv|xlsx|xls)$/i

function tokens(segment: string): string[] {
  return segment
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/** Caminho de teste/seed/fixture/exemplo/mock, pasta publicada ou exportação. */
export function isRiskyPath(path: string, content: string): boolean {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean)
  for (const part of parts) {
    if (PUBLISHED_DIRS.has(part.toLowerCase())) return true
    if (tokens(part).some(t => TEST_TOKENS.has(t))) return true
  }
  const name = parts[parts.length - 1] ?? ''
  if (EXPORT_EXT.test(name)) return true
  if (/\.sql$/i.test(name)) {
    if (/dump|backup|export/i.test(name)) return true
    if (/\bINSERT\s+INTO\b|\bCOPY\s+\S+.*\bFROM\s+stdin\b/i.test(content)) return true
  }
  return false
}

// ---------- CPF e CNPJ ----------

const CPF_FAMOSO = '12345678909' // CPF de exemplo conhecido, DV válido: é inventado

export function cpfValido(d: string): boolean {
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d) || d === CPF_FAMOSO) return false
  for (const n of [9, 10]) {
    let soma = 0
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i)
    if (((soma * 10) % 11) % 10 !== Number(d[n])) return false
  }
  return true
}

export function cnpjValido(d: string): boolean {
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  for (const n of [12, 13]) {
    let soma = 0
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (pesos[pesos.length - n + i] ?? 0)
    const resto = soma % 11
    if ((resto < 2 ? 0 : 11 - resto) !== Number(d[n])) return false
  }
  return true
}

export function maskCpf(d: string): string {
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`
}

// ---------- celular ----------

const SEQ_UP = '0123456789012345678'
const SEQ_DOWN = '9876543210987654321'

function isObvious(last8: string): boolean {
  return /^(\d)\1{7}$/.test(last8) || SEQ_UP.includes(last8) || SEQ_DOWN.includes(last8)
}

// ---------- varredura ----------

export type Findings = {
  cpfs: string[] // dígitos, únicos, só os válidos
  cnpjs: number
  phones: number
  emails: number
  health: number // linhas com termo de saúde junto de nome próprio
}

const CPF_FMT = /(?<!\d)\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)/g
const CPF_RAW = /(?<![\w.\-/])\d{11}(?![\w\-/]|\.\d)/g
const CNPJ_FMT = /(?<!\d)\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}(?!\d)/g
const CNPJ_RAW = /(?<![\w.\-/])\d{14}(?![\w\-/]|\.\d)/g
const PHONE = /(?<!\d)(?:\+?55[\s.-]?)?\(?([1-9][1-9])\)?[\s.-]?(9\d{4})[\s.-]?(\d{4})(?!\d)/g
const EMAIL =
  /(?<![\w.+%-])([\w.+%-]+)@(?:gmail|hotmail|outlook|yahoo|uol|bol|terra|icloud|live)\.(?:com(?:\.[a-z]{2})?|net|org|br)(?![\w-])/gi
const EMAIL_FALSO = /^(?:teste|test|exemplo|example|fulano|ciclano|beltrano|fake|mock|dummy)/i
const HEALTH_TERM = /\b(?:diagn[oó]stico|carteirinha|benefici[aá]rio)\b/i
const HEALTH_TERM_ALL = new RegExp(HEALTH_TERM.source, 'gi')
const CID = /\b[A-Z]\d{2}(?:\.\d)?\b/
const NOME_PROPRIO = /\p{Lu}\p{Ll}{2,}(?:\s+(?:d[aeo]s?\s+)?\p{Lu}\p{Ll}{2,})+/u

export function scan(content: string): Findings {
  const text = content.length > MAX_SCAN ? content.slice(0, MAX_SCAN) : content
  const cpfs = new Set<string>()

  for (const re of [CPF_FMT, CPF_RAW]) {
    for (const m of text.matchAll(re)) {
      const d = m[0].replace(/\D/g, '')
      if (cpfValido(d)) cpfs.add(d)
    }
  }

  const cnpjs = new Set<string>()
  for (const re of [CNPJ_FMT, CNPJ_RAW]) {
    for (const m of text.matchAll(re)) {
      const d = m[0].replace(/\D/g, '')
      if (cnpjValido(d)) cnpjs.add(d)
    }
  }

  const phones = new Set<string>()
  for (const m of text.matchAll(PHONE)) {
    const raw = m[0].replace(/\D/g, '')
    if (raw.length === 11 && cpfValido(raw)) continue
    const subscriber = `${m[2] ?? ''}${m[3] ?? ''}`
    if (isObvious(subscriber.slice(1))) continue
    phones.add(`${m[1]}${subscriber}`)
  }

  const emails = new Set<string>()
  for (const m of text.matchAll(EMAIL)) {
    if (EMAIL_FALSO.test(m[1] ?? '')) continue
    emails.add(m[0].toLowerCase())
  }

  let health = 0
  for (const line of text.split('\n')) {
    if (line.length > 2000) continue
    if (!HEALTH_TERM.test(line) && !CID.test(line)) continue
    if (NOME_PROPRIO.test(line.replace(HEALTH_TERM_ALL, ' '))) health++
  }

  return { cpfs: [...cpfs], cnpjs: cnpjs.size, phones: phones.size, emails: emails.size, health }
}

/** Decide se o achado merece pergunta: 1 CPF válido, ou 2 sinais distintos, ou 3 do mesmo. */
export function isSuspicious(f: Findings): boolean {
  if (f.cpfs.length >= 1) return true
  const kinds = [f.phones > 0, f.emails > 0, f.cnpjs >= 3].filter(Boolean).length
  // termo de saúde sozinho não vale: só reforça outro sinal
  const total = kinds + (kinds >= 1 && f.health > 0 ? 1 : 0)
  return total >= 2 || f.phones >= 3 || f.emails >= 3
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Resumo sempre mascarado: nunca devolve CPF ou celular inteiro. */
export function summarize(f: Findings): string {
  const out: string[] = []
  if (f.cpfs.length > 0) {
    const shown = f.cpfs.slice(0, 2).map(maskCpf).join(', ')
    const more = f.cpfs.length > 2 ? ', …' : ''
    out.push(`${plural(f.cpfs.length, 'CPF válido', 'CPFs válidos')} (${shown}${more})`)
  }
  if (f.cnpjs >= 3) out.push(plural(f.cnpjs, 'CNPJ válido', 'CNPJs válidos'))
  if (f.phones > 0) out.push(plural(f.phones, 'celular', 'celulares'))
  if (f.emails > 0) out.push(plural(f.emails, 'e-mail de domínio real', 'e-mails de domínio real'))
  if (f.health > 0) out.push('termo de saúde junto de nome próprio')
  return out.join(', ')
}

/**
 * Dado inventado que o próprio detector NÃO marca (prova no teste, sem laço):
 * - CPF com DV inválido (e não o CPF de exemplo 123.456.789-09, que o detector também ignora);
 * - celular fictício: últimos 8 dígitos repetidos ou em sequência (90000-0000, 91234-5678).
 *   Escolha: o detector já ignora esse padrão, então não precisou mudar a regra;
 *   "99999-0000" seria marcado, por isso não serve;
 * - e-mail @example.com, ou nome de uso começando por teste/exemplo/fulano em domínio real.
 */
export const EXEMPLO_CPF = '123.456.789-00'
export const EXEMPLO_CELULAR = '(11) 90000-0000'
export const EXEMPLO_EMAIL = 'maria@example.com'

/** Últimos 2 segmentos do caminho: identifica o arquivo sem expor a pasta toda. */
export function shortPath(path: string): string {
  return path.replace(/\\/g, '/').split('/').filter(Boolean).slice(-2).join('/')
}
