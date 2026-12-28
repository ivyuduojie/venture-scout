import { z } from 'zod'
import { startupSchema, type Source } from '@/lib/schemas'
import { boundedJson, liveGuard, signSource } from '@/lib/request-guard'
import { collectNews, collectSecFilings, type CollectorResult } from '@/lib/sources'

export const maxDuration = 60

const bodySchema = z.object({ startup: startupSchema })

export type ConnectorId = 'website' | 'sec' | 'news'
export type ConnectorReport = Record<ConnectorId, Omit<CollectorResult, 'sources'>>

export async function POST(req: Request) {
  const denied = liveGuard(req)
  if (denied) return denied
  const parsed = bodySchema.safeParse(await boundedJson(req))
  if (!parsed.success) {
    return Response.json({ error: 'Add a startup name before gathering sources.' }, { status: 400 })
  }
  const { startup } = parsed.data

  if (!startup.name.trim()) return Response.json({ error: 'A startup name is required.' }, { status: 400 })
  const [sec, news] = await Promise.all([collectSecFilings(startup), collectNews(startup)])
  const website: CollectorResult = { status: 'empty', message: 'Manual review only. Automatic arbitrary URL fetching is disabled.', sources: [] }

  const seen = new Set<string>()
  const sources: Source[] = []
  for (const draft of [...sec.sources, ...news.sources, ...website.sources]) {
    if (seen.has(draft.url)) continue
    seen.add(draft.url)
    if (!draft.url.startsWith('https://')) continue
    sources.push(signSource({ id: `S${sources.length + 1}`, ...draft, retrievedAt: new Date().toISOString() }, startup))
  }

  const report: ConnectorReport = {
    website: { status: website.status, message: website.message },
    sec: { status: sec.status, message: sec.message },
    news: { status: news.status, message: news.message },
  }
  return Response.json({ sources, report })
}
