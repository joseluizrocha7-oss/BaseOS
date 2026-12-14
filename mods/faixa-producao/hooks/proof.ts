// Prova de homologação: lê o mesmo arquivo que o hlg-validado.mjs grava e que a
// guarda.mjs confere (~/.claude/hooks/hlg-validado.json, ou GUARDA_PROVA_HLG).
// Cada item: { commit, pasta, nota, data (ISO) }. Vale 7 dias, só para o commit.

import type { Io } from './detect'

export const VALID_MS = 7 * 24 * 60 * 60 * 1000
export const SHORT = 60

export type Proof = { commit: string; nota: string; data: string }

// O node resolve o caminho como a guarda (variável de ambiente ou pasta do usuário)
// e imprime o conteúdo; arquivo ausente imprime nada.
const READ_SCRIPT =
  "const p=process.env.GUARDA_PROVA_HLG||require('path').join(process.env.CLAUDE_CONFIG_DIR||require('path').join(require('os').homedir(),'.claude'),'hooks','hlg-validado.json');" +
  "let t='';try{t=require('fs').readFileSync(p,'utf8')}catch{}process.stdout.write(t)"

const SECRET_NAME = '[A-Za-z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD)[A-Za-z0-9_]*'
const VALUE = '"[^"]*"|\'[^\']*\'|\\S+'

// Troca valor de segredo por *** antes de mostrar o comando.
export function sanitize(text: string): string {
  return text
    .replace(new RegExp(`(\\b${SECRET_NAME}=)(?:${VALUE})`, 'gi'), '$1***')
    .replace(new RegExp(`(^|\\s)(--?(?:token|t|api-token|api-key|apikey|password|secret|key)(?:=|\\s+))(?:${VALUE})`, 'gi'), '$1$2***')
}

export const clip = (text: string, max = SHORT): string => {
  const one = text.replace(/\s+/g, ' ').trim()
  return one.length > max ? `${one.slice(0, max - 1)}…` : one
}

export function fmtDate(iso: string): string {
  const d = new Date(Date.parse(iso))
  const two = (n: number) => String(n).padStart(2, '0')
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`
}

export async function readProofs(io: Io): Promise<Proof[]> {
  try {
    const out = await io.run(['node', '-e', READ_SCRIPT])
    const list: unknown = JSON.parse(out.stdout)
    if (!Array.isArray(list)) return []
    return list.filter(
      (p): p is Proof =>
        typeof p === 'object' && p !== null && typeof (p as Proof).commit === 'string' && typeof (p as Proof).data === 'string',
    )
  } catch {
    return []
  }
}

export type Gist = { commit: string | undefined; text: string }

// O resumo de uma linha: comando + situação da homologação para o commit atual.
export async function summarize(io: Io, command: string, dir: string | undefined, now: number): Promise<Gist> {
  const head = `🔴 PRODUÇÃO: ${clip(sanitize(command))}`
  let commit: string | undefined
  let isDirty = false
  try {
    const rev = await io.run(['git', 'rev-parse', 'HEAD'], dir)
    commit = rev.exitCode === 0 && rev.stdout.trim() !== '' ? rev.stdout.trim() : undefined
    if (commit !== undefined) {
      const st = await io.run(['git', 'status', '--porcelain', '--untracked-files=no'], dir)
      isDirty = st.exitCode === 0 ? st.stdout.trim() !== '' : false
    }
  } catch {
    commit = undefined
  }
  if (commit === undefined) {
    return { commit, text: `${head} · ⚠️ sem prova de homologação (pasta fora de um repositório git)` }
  }
  const short = commit.slice(0, 7)
  if (isDirty) return { commit, text: `${head} · ⚠️ árvore suja` }
  const found = (await readProofs(io)).find(p => p.commit === commit)
  if (found === undefined) {
    return { commit, text: `${head} · ⚠️ sem prova de homologação para o commit ${short}` }
  }
  const at = Date.parse(found.data)
  if (!Number.isFinite(at) || now - at >= VALID_MS) {
    const when = Number.isFinite(at) ? ` (${fmtDate(found.data)})` : ''
    return { commit, text: `${head} · ⚠️ prova de homologação vencida${when} para o commit ${short}` }
  }
  const note = typeof found.nota === 'string' && found.nota.trim() !== '' ? ` (${clip(sanitize(found.nota))})` : ''
  return { commit, text: `${head} · homologação: ✅ validada em ${fmtDate(found.data)}${note}` }
}
