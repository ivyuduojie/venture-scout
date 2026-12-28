import type { Assessment, Criterion, Source } from './schemas'

/** Strict output checks that do not mistake valid source references for factual verification. */
export function validateAssessment(assessment: Assessment, criteria: Criterion[], sources: Source[]): string[] {
  const errors: string[] = []
  const active = criteria.filter(c => c.weight > 0)
  const ids = new Set(active.map(c => c.id))
  const seen = new Set<string>()
  for (const r of assessment.criteria) {
    if (!ids.has(r.criterionId)) errors.push(`Unexpected criterion: ${r.criterionId}`)
    if (seen.has(r.criterionId)) errors.push(`Duplicate criterion: ${r.criterionId}`)
    seen.add(r.criterionId)
    if (r.score !== null && (!Number.isInteger(r.score) || r.score < 0 || r.score > 5)) errors.push(`Invalid score: ${r.criterionId}`)
    if (r.score === null && r.confidence !== 'low') errors.push(`Unknown score must have low confidence: ${r.criterionId}`)
    for (const e of r.evidence) {
      const source = sources.find(s => s.id === e.sourceId)
      if (e.sourceId && !source) errors.push(`Unknown source: ${e.sourceId}`)
      if (e.basis === 'verified' && (!source || source.kind === 'website')) errors.push(`Unsupported independent-source reference: ${r.criterionId}`)
    }
  }
  for (const id of ids) if (!seen.has(id)) errors.push(`Missing criterion: ${id}`)
  return errors
}
