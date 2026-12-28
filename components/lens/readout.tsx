import type { Decision, Handoff } from '@/lib/schemas'
import type { Screening } from '@/lib/scoring'
import { outcomes } from './decision-step'

type Props = { score: number | null; coverage: number | null; unknown: number | null; sourceCandidates: number | null; screening: Screening | null; openGaps: number; risks: number | null; decision: Decision | null; handoff: Handoff }

function reviewStatus(decision: Decision | null, handoff: Handoff) {
  if (!decision) return 'Awaiting decision'
  if (decision.outcome === 'decline') return 'Closed screening'
  if (decision.outcome === 'diligence') return 'With Partnerships'
  if (!handoff.sentAt) return 'Ready to simulate'
  const states = Object.values(handoff.status)
  if (states.every(s => s === 'cleared')) return 'Simulated: all cleared'
  if (states.some(s => s === 'concerns')) return 'Simulated: concerns'
  return `Simulated: ${states.filter(s => s === 'cleared').length}/3 cleared`
}

export function Readout({ score, coverage, unknown, sourceCandidates, screening, openGaps, risks, decision, handoff }: Props) {
  return <section aria-label="Lens readout" className="hidden rounded-lg border border-border bg-card lg:block">
    <div className="border-b border-border px-4 py-3"><h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Screening readout</h2></div>
    <div className="flex flex-col gap-4 p-4">
      <Gauge label="Viability score (floor)" value={score} suffix="/100" />
      <Gauge label="Confidence coverage" value={coverage} suffix="%" tone="accent" />
      <Gauge label="Unknown criterion weight" value={unknown} suffix="%" tone="accent" />
      <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3">
        <div><dt className="text-xs text-muted-foreground">Open gaps</dt><dd className="font-mono text-lg">{risks === null ? '—' : openGaps}</dd></div>
        <div><dt className="text-xs text-muted-foreground">High risks</dt><dd className="font-mono text-lg">{risks ?? '—'}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Independent source candidates</dt><dd className="font-mono text-lg">{sourceCandidates ?? '—'}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Suggested status</dt><dd className="text-base font-semibold">{screening?.status ?? '—'}</dd></div>
        <div className="col-span-2"><dt className="text-xs text-muted-foreground">Human decision</dt><dd className="text-sm font-semibold">{decision ? outcomes.find(o => o.value === decision.outcome)?.label : 'Pending'}</dd></div>
        <div className="col-span-2"><dt className="text-xs text-muted-foreground">Review handoff</dt><dd className="text-sm font-semibold">{reviewStatus(decision, handoff)}</dd></div>
      </dl>
      <p className="text-xs leading-relaxed text-muted-foreground">Unknowns remain in the score denominator. Confidence coverage is model-rated, not independent verification. Source candidates require human validation.</p>
    </div>
  </section>
}

function Gauge({ label, value, suffix, tone = 'primary' }: { label: string; value: number | null; suffix: string; tone?: 'primary' | 'accent' }) {
  return <div className="flex flex-col gap-1.5"><div className="flex items-baseline justify-between gap-1"><span className="text-xs text-muted-foreground">{label}</span><span className="font-mono text-xl font-medium tabular-nums">{value ?? '—'}{value !== null ? <span className="text-sm text-muted-foreground">{suffix}</span> : null}</span></div>
    <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className={tone === 'primary' ? 'h-full bg-primary' : 'h-full bg-accent'} style={{ width: `${value ?? 0}%` }} /></div>
  </div>
}
