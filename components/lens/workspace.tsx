'use client'

import { ArrowLeft, ArrowRight, Download, FilePlus2, FlaskConical } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ConnectorReport } from '@/app/api/sources/route'
import type { Assessment, Criterion, Decision, Handoff, Source, Startup } from '@/lib/schemas'
import { SourcesPanel } from './sources-panel'
import { defaultCriteria } from '@/lib/sample'
import { buildDemoAssessment, demos, type DemoId } from '@/lib/demo'
import { evidenceCoverage, screeningDisposition, unknownWeight, weightedScore } from '@/lib/scoring'
import { DecisionStep } from './decision-step'
import { EvidenceStep } from './evidence-step'
import { IntakeStep } from './intake-step'
import { Readout } from './readout'
import { StepNav } from './step-nav'
import { UseCaseStep } from './use-case-step'
import { ViabilityStep } from './viability-step'

const emptyStartup: Startup = { name: '', website: '', stage: '', headquarters: '', category: '', description: '', evidence: '' }
const emptyHandoff: Handoff = { sentAt: null, status: { procurement: 'not-sent', risk: 'not-sent', legal: 'not-sent' } }
type Audit = { at: string; event: string }

export function Workspace() {
  const [mode, setMode] = useState<'demo' | 'live'>('demo')
  const [demoId, setDemoId] = useState<DemoId>('hold')
  const [step, setStep] = useState(1)
  const [startup, setStartup] = useState<Startup>(demos.hold.startup)
  const [focus, setFocus] = useState('')
  const [criteria, setCriteria] = useState<Criterion[]>(defaultCriteria)
  const [assessment, setAssessment] = useState<Assessment | null>(demos.hold.assessment)
  const [useCaseIndex, setUseCaseIndex] = useState<number | null>(0)
  const [resolvedGaps, setResolvedGaps] = useState<number[]>([])
  const [decision, setDecision] = useState<Decision | null>(null)
  const [handoff, setHandoff] = useState<Handoff>(emptyHandoff)
  const [caseKey, setCaseKey] = useState(0)
  const [stale, setStale] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sources, setSources] = useState<Source[]>([])
  const [sourceReport, setSourceReport] = useState<ConnectorReport | null>(null)
  const [sourcesPending, setSourcesPending] = useState(false)
  const [sourcesError, setSourcesError] = useState<string | null>(null)
  const [liveKey, setLiveKey] = useState('')
  const [audit, setAudit] = useState<Audit[]>([])
  const revision = useRef(0)
  // Unique token for every async operation; edits invalidate earlier responses.
  function log(event: string) { setAudit(a => [...a, { at: new Date().toISOString(), event }]) }
  function resetDownstream() { setResolvedGaps([]); setDecision(null); setHandoff(emptyHandoff) }
  function invalidate(reason: string) {
    revision.current++
    setStale(true); setAssessment(null); setUseCaseIndex(null)
    setPending(false); setSourcesPending(false); setError(null)
    resetDownstream()
    log(reason)
  }

  function loadCase(next: DemoId | 'live') {
    revision.current++
    const fixture = next === 'live' ? null : demos[next]
    setMode(fixture ? 'demo' : 'live')
    if (next !== 'live') setDemoId(next)
    setStartup(fixture?.startup ?? emptyStartup)
    setFocus(''); setCriteria(defaultCriteria); setAssessment(fixture?.assessment ?? null)
    setUseCaseIndex(fixture ? 0 : null); setStale(false)
    resetDownstream(); setError(null); setSources([]); setSourceReport(null); setSourcesError(null)
    setPending(false); setSourcesPending(false); setLiveKey(''); setStep(1)
    setAudit([{ at: new Date().toISOString(), event: fixture ? 'Loaded fictional sample case' : 'Started private live case' }])
    setCaseKey(k => k + 1)
  }

  function updateStartup(next: Startup) {
    setStartup(next); setSources([]); setSourceReport(null); setSourcesError(null)
    invalidate('Startup profile changed; prior assessment and sources cleared')
  }
  function updateFocus(next: string) { setFocus(next); invalidate('Scouting focus changed; prior assessment cleared') }
  function updateCriteria(next: Criterion[]) { setCriteria(next); invalidate('Criteria or weights changed; assessment must be refreshed') }

  const score = weightedScore(criteria, assessment)
  const coverage = evidenceCoverage(criteria, assessment)
  const unknown = unknownWeight(criteria, assessment)
  const screening = screeningDisposition(criteria, assessment, resolvedGaps)
  const openGaps = assessment?.gaps.filter((_, i) => !resolvedGaps.includes(i)).map(g => g.validationStep) ?? []
  const useCase = useCaseIndex !== null ? assessment?.useCases[useCaseIndex] ?? null : null
  const canAdvance = !!assessment && screening?.status === 'Advance' && !!useCase
  const sourceCandidates = assessment?.criteria.flatMap(c => c.evidence).filter(e => e.basis === 'verified').length ?? null

  async function gatherSources() {
    if (mode !== 'live' || !liveKey || pending || sourcesPending) return
    const runId = ++revision.current
    setSourcesPending(true); setSourcesError(null)
    try {
      const res = await fetch('/api/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-venture-scout-key': liveKey },
        // Public-source searches do not need user-provided private evidence.
        body: JSON.stringify({ startup: { ...startup, description: '', evidence: '' } }),
      })
      const data = await res.json()
      if (runId !== revision.current) return
      if (!res.ok) throw new Error(data.error ?? 'Request failed')
      invalidate('Public sources refreshed; assessment must be refreshed')
      setSources(data.sources); setSourceReport(data.report)
    } catch (e) {
      if (runId === revision.current) setSourcesError(e instanceof Error ? e.message : 'Could not gather sources')
    } finally {
      if (runId === revision.current) setSourcesPending(false)
    }
  }

  async function runAssessment() {
    if (pending || sourcesPending) return
    setError(null)
    if (mode === 'demo') {
      const next = buildDemoAssessment(demoId, startup, focus, criteria)
      if (!next) { setError('Demo data is fixed. Restore the sample to explore it, or use an enabled private live deployment for a custom startup.'); return }
      setAssessment(next); setUseCaseIndex(next.useCases.length ? 0 : null); resetDownstream()
      setStale(false); setStep(2); log('Refreshed fictional assessment (no AI calls)')
      return
    }
    if (!liveKey) { setError('Enter the private live access key. Public demo mode requires no key.'); return }
    const runId = ++revision.current
    setPending(true); setAssessment(null); setUseCaseIndex(null); resetDownstream(); setStale(true)
    try {
      const res = await fetch('/api/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-venture-scout-key': liveKey },
        body: JSON.stringify({ startup, criteria, focus, sources }),
      })
      const data = await res.json()
      if (runId !== revision.current) return
      if (!res.ok) throw new Error(data.error ?? 'Request failed')
      setAssessment(data.assessment); setUseCaseIndex(data.assessment.useCases.length ? 0 : null)
      setStale(false); setStep(2); log('Live assessment passed structural validation')
    } catch (e) {
      if (runId === revision.current) setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      if (runId === revision.current) setPending(false)
    }
  }

  function decide(next: Decision | null) {
    if (next && (!assessment || ((next.outcome === 'proceed' || next.outcome === 'conditions') && !canAdvance))) return
    setDecision(next); setHandoff(emptyHandoff)
    log(next ? `Recorded screening decision: ${next.outcome}` : 'Decision revised')
  }

  function exportRecord() {
    if (!assessment) return
    const record = {
      product: 'Venture Scout · Startup Research Workspace', mode, fictional: mode === 'demo',
      exportedAt: new Date().toISOString(), startup, focus, criteria, assessment,
      metrics: { weightedScoreFloor: score, confidenceCoverage: coverage, unknownWeight: unknown, independentSourceCandidates: sourceCandidates },
      screening, selectedUseCase: useCase, resolvedGaps, decision, simulatedHandoff: handoff,
      sources: sources.map(({ proof: _proof, ...source }) => source), audit,
      basisLegend: { verified: 'Independent source candidate; human validation required', provided: 'Supplied material', claimed: 'Self-reported', inferred: 'Inference' },
      disclaimer: 'Initial screening only; not formal approval. Sources and AI outputs require human review. Handoff is simulated.',
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = 'venture-scout-assessment.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const completion = [
    Boolean(startup.name && startup.description),
    Boolean(assessment) && useCase !== null, Boolean(assessment),
    Boolean(assessment) && openGaps.length === 0, Boolean(decision),
  ]

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="relative flex size-9 shrink-0 items-center justify-center rounded-md bg-primary">
              <span className="size-5 rounded-full border-2 border-primary-foreground" /><span className="absolute size-1.5 rounded-full bg-accent" />
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold tracking-tight">Venture Scout <span className="font-normal text-muted-foreground">· Startup Research Workspace</span></p>
              <p className="truncate text-xs text-muted-foreground">{startup.name || 'New startup'}{useCase ? ` · ${useCase.businessUnit}` : ''}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href="/case-study" className="rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-muted">Case study</a>
            <Button variant="ghost" size="sm" onClick={() => loadCase('hold')}><FlaskConical className="size-4" /> Demo</Button>
            <Button variant="outline" size="sm" onClick={() => loadCase('live')}><FilePlus2 className="size-4" /> Private live</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-7 px-4 py-6 md:px-6 lg:grid-cols-[17rem_1fr] lg:py-8">
        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:self-start print:hidden">
          <StepNav current={step} completion={completion} onSelect={setStep} />
          <Readout score={score} coverage={coverage} unknown={assessment ? unknown : null} sourceCandidates={sourceCandidates}
            screening={screening} openGaps={openGaps.length} risks={assessment?.risks.filter(r => r.severity === 'high').length ?? null} decision={decision} handoff={handoff} />
        </aside>
        <main key={caseKey} className="flex min-w-0 flex-col gap-6">
          {mode === 'demo' ? (
            <section className="rounded-lg border border-primary/30 bg-primary/5 p-4 print:hidden" aria-label="Demo scenarios">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-sm font-semibold text-primary">Fictional, offline demo</p><p className="text-xs leading-relaxed text-muted-foreground">Explore a full screening workflow using fixed sample data. No external calls, credentials or AI charges.</p></div>
                <label className="flex flex-col gap-1 text-xs font-medium">Scenario
                  <select aria-label="Demo scenario" value={demoId} onChange={e => loadCase(e.target.value as DemoId)} className="rounded border border-border bg-card px-3 py-2 text-sm">
                    {Object.entries(demos).map(([id, fixture]) => <option key={id} value={id}>{fixture.label}</option>)}
                  </select>
                </label>
              </div>
            </section>
          ) : (
            <section className="rounded-lg border border-border bg-card p-4 print:hidden">
              <h2 className="font-semibold">Private live assessment</h2>
              <p className="mt-1 text-sm text-muted-foreground">Requires an operator-configured key and a funded AI gateway. Submitted assessment evidence is sent to the configured model provider; do not enter confidential or personal data. No information is automatically saved.</p>
              <label className="mt-3 block text-sm font-medium" htmlFor="live-key">Live access key</label>
              <Input id="live-key" type="password" autoComplete="off" value={liveKey} onChange={e => setLiveKey(e.target.value)} className="mt-1 max-w-sm" placeholder="Operator-provided key" />
            </section>
          )}
          <section aria-label="Mobile screening summary" className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-card p-3 lg:hidden">
            <div><p className="text-xs text-muted-foreground">Score floor</p><p className="text-lg font-semibold">{score === null ? '—' : `${score}/100`}</p></div>
            <div><p className="text-xs text-muted-foreground">Confidence</p><p className="text-lg font-semibold">{coverage === null ? '—' : `${coverage}%`}</p></div>
            <div><p className="text-xs text-muted-foreground">Screen</p><p className="text-lg font-semibold">{screening?.status ?? '—'}</p></div>
            {assessment ? <p className="col-span-3 text-xs text-muted-foreground">{unknown}% unknown weight · {openGaps.length} open gaps · {sourceCandidates} independent-source candidates</p> : null}
          </section>
          {stale ? <div role="status" className="rounded-md border border-accent bg-accent/10 p-3 text-sm font-medium">Assessment unavailable: inputs changed or a refresh is in progress. Return to intake and refresh before recording a decision.</div> : null}
          {screening && step > 1 ? <section className="rounded-lg border border-border bg-card p-4" aria-label="Screening disposition">
            <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-medium text-muted-foreground">Suggested screening disposition</p><h2 className="text-lg font-semibold">{screening.status}</h2></div><span className="text-xs text-muted-foreground">Illustrative policy · not approval</span></div>
            <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">{screening.reasons.map(r => <li key={r}>{r}</li>)}</ul>
          </section> : null}
          {step === 1 && <IntakeStep startup={startup} focus={focus} hasAssessment={!!assessment} pending={pending || sourcesPending} error={error}
            criteriaCount={criteria.filter(c => c.weight > 0).length} onStartupChange={updateStartup} onFocusChange={updateFocus} onRun={runAssessment}
            sourcesSlot={mode === 'demo' ? <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">Sample evidence is illustrative. No external source lookup is performed in demo mode.</div> :
              <SourcesPanel sources={sources} report={sourceReport} pending={sourcesPending} error={sourcesError} canGather={!!startup.name.trim() && !!liveKey && !pending}
                onGather={gatherSources} onRemove={id => { setSources(s => s.filter(x => x.id !== id)); invalidate('Source removed; assessment cleared') }} />} />}
          {step === 2 && <UseCaseStep assessment={assessment} selected={useCaseIndex} onSelect={i => { setUseCaseIndex(i); setDecision(null); setHandoff(emptyHandoff); log('Selected use case changed') }} />}
          {step === 3 && <ViabilityStep criteria={criteria} assessment={assessment} onCriteriaChange={updateCriteria} />}
          {step === 4 && <EvidenceStep criteria={criteria} assessment={assessment} sources={sources} resolvedGaps={resolvedGaps}
            onToggleGap={i => { setResolvedGaps(g => g.includes(i) ? g.filter(x => x !== i) : [...g, i]); setDecision(null); setHandoff(emptyHandoff); log(`Gap ${i + 1}: ${resolvedGaps.includes(i) ? 'reopened' : 'marked reviewed'}; decision cleared`) }} />}
          {step === 5 && <DecisionStep key={`${decision ? 'recorded' : 'draft'}-${useCaseIndex}`} startup={startup} assessment={assessment} useCase={useCase} score={score} coverage={coverage} openGaps={openGaps}
            partnershipGaps={assessment?.gaps.filter((g,i) => g.owner === 'partnerships' && !resolvedGaps.includes(i)).map(g => g.validationStep) ?? []}
            resolvedGaps={resolvedGaps} decision={decision} handoff={handoff} canAdvance={canAdvance} onDecide={decide}
            onHandoffChange={next => { setHandoff(next); log('Simulated review status updated') }} />}
          <nav aria-label="Step navigation" className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 print:hidden">
            <Button variant="ghost" onClick={() => setStep(s => s - 1)} disabled={step === 1}><ArrowLeft className="size-4" /> Previous</Button>
            {assessment ? <Button variant="outline" onClick={exportRecord}><Download className="size-4" /> Evidence pack (JSON)</Button> : null}
            {step < 5 ? <Button onClick={() => setStep(s => s + 1)}>Next <ArrowRight className="size-4" /></Button> : null}
          </nav>
        </main>
      </div>
    </div>
  )
}
