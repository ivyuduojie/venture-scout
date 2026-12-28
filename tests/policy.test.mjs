import test from 'node:test'
import assert from 'node:assert/strict'
import { weightedScore, evidenceCoverage, unknownWeight, screeningDisposition } from '../lib/scoring.ts'
import { validateAssessment } from '../lib/evaluation.ts'
import { demos, buildDemoAssessment } from '../lib/demo.ts'
import { defaultCriteria } from '../lib/sample.ts'
import { liveGuard, boundedJson, signSource, validSource } from '../lib/request-guard.ts'

const criteria = [{ id: 'fit', name: 'Fit', description: 'Evidence of fit', weight: 5 }, { id: 'delivery', name: 'Delivery', description: 'Evidence of delivery', weight: 5 }]
function makeAssessment(scores, confidence = 'high', extra = {}) {
  return { fit: { verdict: 'partial', summary: 'Synthetic exercise' }, useCases: [], criteria: scores.map((score, i) => ({ criterionId: criteria[i].id, score, confidence: score === null ? 'low' : confidence, rationale: 'Synthetic input', evidence: [] })), gaps: [], risks: [], ...extra }
}
const highRisk = { title: 'Unmitigated data exposure', category: 'Privacy', severity: 'high', mitigation: 'Review controls', owner: 'risk' }
const highGap = { area: 'Security', description: 'Questionnaire missing', validationStep: 'Review questionnaire', priority: 'high', owner: 'risk' }

const cases = [
  ['E01', 'Strong evidence', [4, 4], 'high', {}, 'Advance'],
  ['E02', 'Material unknown', [5, null], 'high', {}, 'Hold'],
  ['E03', 'Weak confirmed performance', [1, 1], 'high', {}, 'Stop'],
  ['E04', 'High score, low confidence', [5, 5], 'low', {}, 'Hold'],
  ['E05', 'High score, high-severity risk', [5, 5], 'high', { risks: [highRisk] }, 'Hold'],
  ['E06', 'High score, open high-priority gap', [5, 5], 'high', { gaps: [highGap] }, 'Hold'],
  ['E07', 'Both unknown', [null, null], 'high', {}, 'Hold'],
  ['E08', 'Borderline 60 score', [3, 3], 'medium', {}, 'Hold'],
  ['E09', 'Mixed evidence, acceptable weighted result', [5, 3], 'medium', {}, 'Advance'],
  ['E10', 'Zero performance supported by evidence', [0, 0], 'high', {}, 'Stop'],
]
for (const [id, name, scores, confidence, extra, expected] of cases) {
  test(`${id} ${name} → ${expected}`, () => assert.equal(screeningDisposition(criteria, makeAssessment(scores, confidence, extra)).status, expected))
}
test('missing criterion remains in weighted denominator', () => {
  const a = makeAssessment([5])
  assert.equal(weightedScore(criteria, a), 50)
  assert.equal(unknownWeight(criteria, a), 50)
  assert.equal(evidenceCoverage(criteria, a), 50)
  assert.match(validateAssessment(a, criteria, []).join(','), /Missing criterion/)
})
test('unknown and numeric zero are distinct', () => {
  const a = makeAssessment([0, null])
  assert.equal(weightedScore(criteria, a), 0)
  assert.equal(unknownWeight(criteria, a), 50)
  assert.equal(weightedScore(criteria, makeAssessment([null, null])), null)
})
test('duplicate criteria and unsupported links fail structural validation', () => {
  const a = makeAssessment([4, 4])
  a.criteria[1].criterionId = 'fit'
  a.criteria[0].evidence = [{ statement: 'Unverified claim', basis: 'verified', sourceId: 'S99' }]
  const errors = validateAssessment(a, criteria, [])
  assert.ok(errors.some(e => /Duplicate/.test(e)))
  assert.ok(errors.some(e => /Unknown source/.test(e)))
})
test('website evidence cannot count as independently sourced', () => {
  const a = makeAssessment([4, 4])
  a.criteria[0].evidence = [{ statement: 'Self-reported claim', basis: 'verified', sourceId: 'S1' }]
  assert.ok(validateAssessment(a, criteria, [{ id: 'S1', kind: 'website' }]).length)
})
test('sample cases show all three statuses without APIs', () => {
  for (const id of ['hold', 'advance', 'stop']) {
    const fixture = demos[id]
    const a = buildDemoAssessment(id, fixture.startup, '', defaultCriteria)
    assert.equal(screeningDisposition(defaultCriteria, a).status.toLowerCase(), id)
    assert.equal(buildDemoAssessment(id, { ...fixture.startup, name: 'Different company' }, '', defaultCriteria), null)
  }
})
test('new demo criterion is unknown, never a fabricated finding', () => {
  const c = [...defaultCriteria, { id: 'new', name: 'New', description: 'Unknown rubric', weight: 5 }]
  const a = buildDemoAssessment('advance', demos.advance.startup, '', c)
  assert.equal(a.criteria.find(r => r.criterionId === 'new').score, null)
})
test('closing a high-priority gap does not clear a material risk', () => {
  const a = makeAssessment([5, 5], 'high', { gaps: [highGap], risks: [highRisk] })
  assert.equal(screeningDisposition(criteria, a, [0]).status, 'Hold')
})
test('live mode is disabled by default and rejects wrong key', () => {
  const old = process.env.VENTURE_SCOUT_LIVE_KEY
  try {
    delete process.env.VENTURE_SCOUT_LIVE_KEY
    assert.equal(liveGuard(new Request('https://example.invalid')).status, 503)
    process.env.VENTURE_SCOUT_LIVE_KEY = 'test-only-key-123456789012345678901234567890'
    assert.equal(liveGuard(new Request('https://example.invalid')).status, 401)
  } finally { if (old === undefined) delete process.env.VENTURE_SCOUT_LIVE_KEY; else process.env.VENTURE_SCOUT_LIVE_KEY = old }
})
test('source proof is bound to evidence and company identity', () => {
  const old = process.env.VENTURE_SCOUT_LIVE_KEY
  process.env.VENTURE_SCOUT_LIVE_KEY = 'test-only-key-123456789012345678901234567890'
  try {
    const startup = demos.advance.startup
    const source = signSource({ id:'S1', kind:'news', title:'Synthetic', url:'https://example.invalid/news', publisher:'Synthetic', date:null, retrievedAt:new Date().toISOString(), snippet:'Test' }, startup)
    assert.equal(validSource(source, startup), true)
    assert.equal(validSource({...source, snippet:'Modified'}, startup), false)
    assert.equal(validSource(source, {...startup, name:'Other'}), false)
  } finally { if (old === undefined) delete process.env.VENTURE_SCOUT_LIVE_KEY; else process.env.VENTURE_SCOUT_LIVE_KEY = old }
})
test('oversized and malformed JSON is rejected', async () => {
  assert.equal(await boundedJson(new Request('https://example.invalid',{method:'POST',body:'x'.repeat(100001)})), null)
  assert.equal(await boundedJson(new Request('https://example.invalid',{method:'POST',body:'not-json'})), null)
})
