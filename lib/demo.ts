import { defaultCriteria, sampleAssessment, sampleStartup } from './sample.ts'
import type { Assessment, Criterion, Startup } from './schemas'

export type DemoId = 'hold' | 'advance' | 'stop'

const readyStartup: Startup = {
  name: 'Clearline (fictional)', website: '', stage: 'Series B', headquarters: 'Toronto, Canada',
  category: 'Operations & automation', description: 'Illustrative provider of document classification and workflow routing for banking operations.',
  evidence: 'Synthetic exercise: a reference call, product walkthrough, integration checklist, financial review and security questionnaire were supplied. These are invented for the demo, not real evidence.',
}
const readyAssessment: Assessment = {
  fit: { verdict: 'strong', summary: 'In this fictional exercise, the provider appears suitable for a limited, non-sensitive operations PoC. Formal risk, legal and procurement review is still required.' },
  useCases: [{ businessUnit: 'Operations', title: 'Document classification in a sandbox', valueHypothesis: 'Reduce manual categorization time without processing customer data.', fit: 'strong', rationale: 'Synthetic walkthrough and integration checklist support a limited trial.' }],
  criteria: defaultCriteria.map((c) => ({
    criterionId: c.id, score: 4, confidence: 'high', rationale: 'Illustrative good performance against this criterion. The sample is predetermined, not an AI finding.',
    evidence: [{ statement: 'Synthetic checklist supplied for the exercise.', basis: 'provided', sourceId: null }],
  })),
  gaps: [{ area: 'Success metrics', description: 'Baseline processing time is not yet measured.', validationStep: 'Measure a synthetic document flow before a trial.', priority: 'medium', owner: 'partnerships' }],
  risks: [{ title: 'False document classification', category: 'Operations', severity: 'medium', mitigation: 'Require human review of every output during a sandbox trial.', owner: 'risk' }],
}
const stopStartup: Startup = {
  name: 'Narrowpath (fictional)', website: '', stage: 'Seed', headquarters: 'Austin, TX', category: 'Payments',
  description: 'Illustrative consumer payments tool that does not support the required enterprise integration.',
  evidence: 'Synthetic exercise: review of product walkthrough and requirements mismatch. No real vendor information is represented.',
}
const stopAssessment: Assessment = {
  ...readyAssessment,
  fit: { verdict: 'weak', summary: 'The illustrative product does not meet minimum enterprise needs under this scenario.' },
  useCases: [{ businessUnit: 'Payments', title: 'Sandbox integration', valueHypothesis: 'Test potential compatibility.', fit: 'weak', rationale: 'Required interfaces and delivery capacity are absent in the fictional case.' }],
  criteria: defaultCriteria.map(c => ({
    criterionId: c.id, score: 1, confidence: 'high', rationale: 'Synthetic evidence indicates a material mismatch with the rubric.',
    evidence: [{ statement: 'Illustrative requirements analysis identifies a mismatch.', basis: 'provided', sourceId: null }],
  })),
  gaps: [], risks: [],
}

export const demos: Record<DemoId, { label: string; startup: Startup; assessment: Assessment }> = {
  hold: { label: 'Hold · fraud detection', startup: { ...sampleStartup, website: '', name: 'Kyvra (fictional)' }, assessment: sampleAssessment },
  advance: { label: 'Advance · operations', startup: readyStartup, assessment: readyAssessment },
  stop: { label: 'Stop · payments', startup: stopStartup, assessment: stopAssessment },
}

/** A sample assessment may only be reused for the unchanged sample profile; new criteria remain unknown. */
export function buildDemoAssessment(id: DemoId, startup: Startup, focus: string, criteria: Criterion[]): Assessment | null {
  const fixture = demos[id]
  if (JSON.stringify(startup) !== JSON.stringify(fixture.startup) || focus.trim()) return null
  return {
    ...fixture.assessment,
    criteria: criteria.filter(c => c.weight > 0).map(c => {
      const original = defaultCriteria.find(x => x.id === c.id && x.name === c.name && x.description === c.description)
      const result = original && fixture.assessment.criteria.find(r => r.criterionId === c.id)
      return result || { criterionId: c.id, score: null, confidence: 'low', rationale: 'Unknown: this criterion has no evidence in the fixed demo fixture.', evidence: [] }
    }),
  }
}
