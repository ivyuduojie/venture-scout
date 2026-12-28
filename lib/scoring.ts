import type { Assessment, Criterion, CriterionResult } from './schemas'

export function resultFor(assessment: Assessment | null, id: string): CriterionResult | undefined {
  return assessment?.criteria.find((c) => c.criterionId === id)
}

export function clampScore(score: number) {
  return Math.max(0, Math.min(5, Math.round(score)))
}

/** Conservative floor: unknown weighted criteria remain in the denominator, but are never rated zero. */
export function weightedScore(criteria: Criterion[], assessment: Assessment | null) {
  if (!assessment) return null
  let earned = 0
  let possible = 0
  let assessed = 0
  for (const c of criteria) {
    if (c.weight === 0) continue
    possible += 5 * c.weight
    const r = resultFor(assessment, c.id)
    if (!r || r.score === null) continue
    assessed += c.weight
    earned += clampScore(r.score) * c.weight
  }
  return possible === 0 || assessed === 0 ? null : Math.round((earned / possible) * 100)
}

export function evidenceCoverage(criteria: Criterion[], assessment: Assessment | null) {
  if (!assessment) return null
  let covered = 0
  let total = 0
  for (const c of criteria) {
    if (c.weight === 0) continue
    total += c.weight
    const r = resultFor(assessment, c.id)
    if (r && r.score !== null && r.confidence !== 'low') covered += c.weight
  }
  return total === 0 ? null : Math.round((covered / total) * 100)
}

export function unknownWeight(criteria: Criterion[], assessment: Assessment | null) {
  const active = criteria.filter(c => c.weight > 0)
  const total = active.reduce((sum, c) => sum + c.weight, 0)
  const unknown = active.filter(c => {
    const r = resultFor(assessment, c.id)
    return !r || r.score === null
  }).reduce((sum, c) => sum + c.weight, 0)
  return total === 0 ? null : Math.round(100 * unknown / total)
}

export type Screening = { status: 'Advance' | 'Hold' | 'Stop'; reasons: string[] }

/** Illustrative portfolio policy, not a regulatory or institutional approval framework. */
export function screeningDisposition(criteria: Criterion[], assessment: Assessment | null, resolvedGaps: number[] = []): Screening | null {
  if (!assessment) return null
  const score = weightedScore(criteria, assessment)
  const coverage = evidenceCoverage(criteria, assessment) ?? 0
  const unknown = unknownWeight(criteria, assessment) ?? 100
  const active = criteria.filter(c => c.weight > 0)
  const highRisks = assessment.risks.filter(r => r.severity === 'high').length
  const highGaps = assessment.gaps.filter((g, i) => g.priority === 'high' && !resolvedGaps.includes(i)).length
  const reasons: string[] = []
  if (!active.length || score === null) reasons.push('No assessable active criteria.')
  if (unknown > 20) reasons.push('More than 20% of criterion weight is unknown.')
  if (coverage < 60) reasons.push('Confidence coverage is below 60%.')
  if (highRisks) reasons.push(`${highRisks} high-severity risk(s) require review.`)
  if (highGaps) reasons.push(`${highGaps} high-priority gap(s) remain open.`)
  if (reasons.length) return { status: 'Hold', reasons }
  if (score !== null && score < 40) return { status: 'Stop', reasons: ['Evidence-supported viability is below 40/100.'] }
  if (score !== null && score >= 70 && coverage >= 80) return { status: 'Advance', reasons: ['Viability ≥70, confidence coverage ≥80%, and no material blockers under the demo policy.'] }
  return { status: 'Hold', reasons: ['Viability or confidence does not meet the advance threshold.'] }
}
