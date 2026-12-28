import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Source, Startup } from './schemas'

const WINDOW_MS = 60_000
const LIMIT = 4
let windowStart = 0
let used = 0

/** Public deployment is offline-demo only unless an operator explicitly enables and protects live mode. */
export function liveGuard(req: Request): Response | null {
  const secret = process.env.VENTURE_SCOUT_LIVE_KEY
  if (!secret || secret.length < 32) return Response.json({ error: 'Live mode is disabled. Use the sample cases or configure a private deployment.' }, { status: 503 })
  const token = req.headers.get('x-venture-scout-key') || ''
  const a = Buffer.from(token)
  const b = Buffer.from(secret)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return Response.json({ error: 'Live access key is required.' }, { status: 401 })
  const now = Date.now()
  if (now - windowStart > WINDOW_MS) { used = 0; windowStart = now }
  if (used >= LIMIT) return Response.json({ error: 'Live usage limit reached. Wait one minute and retry.' }, { status: 429, headers: { 'Retry-After': '60' } })
  used++
  return null
}

export async function boundedJson(req: Request): Promise<unknown> {
  const max = 100_000
  if (Number(req.headers.get('content-length') || 0) > max || !req.body) return null
  const reader = req.body.getReader()
  let size = 0
  const chunks: Uint8Array[] = []
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > max) { await reader.cancel(); return null }
      chunks.push(value)
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch { return null }
}

function signedPayload(source: Source, startup: Startup) {
  const { proof: _proof, ...rest } = source
  // Keys are explicit so JSON property order cannot change the signature.
  return JSON.stringify([startup.name.trim().toLowerCase(), startup.website.trim().toLowerCase(),
    rest.id, rest.kind, rest.title, rest.url, rest.publisher, rest.date, rest.snippet, rest.retrievedAt])
}

export function signSource(source: Source, startup: Startup): Source {
  const key = process.env.VENTURE_SCOUT_LIVE_KEY
  if (!key) throw new Error('Live access is disabled')
  return { ...source, proof: createHmac('sha256', key).update(signedPayload(source, startup)).digest('hex') }
}

export function validSource(source: Source, startup: Startup) {
  if (!source.proof || !source.retrievedAt || !source.url.startsWith('https://')) return false
  const date = Date.parse(source.retrievedAt)
  if (!Number.isFinite(date) || date > Date.now() + 60_000 || Date.now() - date > 24 * 60 * 60 * 1000) return false
  const expected = signSource(source, startup).proof!
  const a = Buffer.from(source.proof)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}
