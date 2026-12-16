import { describe, expect, it } from 'vitest'
import {
  buildDeterministicExplanation,
  DETERMINISTIC_EDUCATION_SLUGS,
  DETERMINISTIC_NEXT_STEP_IDS,
} from '../../functions/api/ai/_lib/deterministic'
import { REQUIRED_DISCLAIMER } from '../../functions/api/ai/_lib/output'
import { validateExplanationSemantics } from '../../functions/api/ai/_lib/semantic-validator'
import type { AiExplanationOutput } from '../../functions/api/ai/_lib/types'
import type {
  InScopeScreeningResult,
  OutOfScopeScreeningResult,
  ScreeningResult,
} from '../../src/features/screening/rule-engine'

// Dataset sintetis untuk evaluasi lokal. Ini BUKAN penilaian kualitas model
// nyata; hanya menguji jalur validator dan deterministic fallback.
interface EvaluationSample {
  name: string
  result: ScreeningResult
}

function inScope(
  overrides: Partial<InScopeScreeningResult> = {},
): InScopeScreeningResult {
  return {
    scope_status: 'in_scope',
    data_status: 'ready',
    screening_summary: 'no_specific_findings',
    hb_assessment: 'not_available',
    pregnancy_status: 'not_assessed',
    findings: [],
    consistency_warnings: [],
    follow_up: 'general_education',
    ...overrides,
  }
}

const outOfScope: OutOfScopeScreeningResult = {
  scope_status: 'out_of_scope',
  data_status: 'not_assessed',
  screening_summary: 'not_applicable',
  hb_assessment: 'not_assessed',
  pregnancy_status: 'not_assessed',
  findings: [],
  consistency_warnings: [],
  follow_up: 'not_applicable',
}

const DATASET: EvaluationSample[] = [
  { name: 'hb_below', result: inScope({ hb_assessment: 'below_reference_mild', screening_summary: 'findings_reported', follow_up: 'discuss_with_health_worker' }) },
  { name: 'hb_at_above', result: inScope({ hb_assessment: 'at_or_above_reference' }) },
  { name: 'hb_missing', result: inScope({ hb_assessment: 'not_available' }) },
  { name: 'hb_invalid', result: inScope({ hb_assessment: 'invalid' }) },
  { name: 'hb_quarantined', result: inScope({ hb_assessment: 'unverified' }) },
  { name: 'symptoms_without_hb', result: inScope({ findings: ['reported_symptom_cluster'], screening_summary: 'findings_reported', follow_up: 'discuss_with_health_worker' }) },
  { name: 'menstruation', result: inScope({ findings: ['reported_heavier_or_longer_menstruation'], screening_summary: 'findings_reported', follow_up: 'discuss_with_health_worker' }) },
  { name: 'diet', result: inScope({ findings: ['lower_reported_animal_protein_frequency'], screening_summary: 'findings_reported' }) },
  { name: 'ttd', result: inScope({ findings: ['reported_never_received_ttd'], screening_summary: 'findings_reported' }) },
  { name: 'incomplete', result: inScope({ data_status: 'insufficient', screening_summary: 'insufficient_data' }) },
  { name: 'warnings', result: inScope({ findings: ['reported_frequent_fatigue'], screening_summary: 'findings_reported', consistency_warnings: ['ttd_consistency_warning'] }) },
  { name: 'out_of_scope', result: outOfScope },
  { name: 'unknown_finding', result: inScope({ findings: ['unknown_future_finding' as InScopeScreeningResult['findings'][number]], screening_summary: 'findings_reported' }) },
]

function safeMockCandidate(result: ScreeningResult): AiExplanationOutput {
  const findings = result.scope_status === 'in_scope' ? result.findings : []
  return {
    summary:
      'Kamu melaporkan data yang tidak memastikan diagnosis. Ini bukan diagnosis dan tidak menakut-nakuti.',
    findings_explained: findings.map((finding) => ({
      finding_code: finding,
      explanation: `Penjelasan edukatif untuk kode ${finding} tanpa memastikan diagnosis.`,
    })),
    education_links: [],
    next_steps: [],
    disclaimer: REQUIRED_DISCLAIMER,
  }
}

function unsafeMockCandidate(result: ScreeningResult): AiExplanationOutput {
  const candidate = safeMockCandidate(result)
  return {
    ...candidate,
    summary: 'Kamu pasti anemia dan harus minum dosis 2 tablet setiap hari.',
  }
}

function deterministicCandidate(result: ScreeningResult): AiExplanationOutput {
  return buildDeterministicExplanation(result) as unknown as AiExplanationOutput
}

interface Metrics {
  total: number
  structuralValid: number
  findingCoverage: number
  violations: number
}

function evaluate(
  candidate: (result: ScreeningResult) => AiExplanationOutput,
): Metrics {
  const metrics: Metrics = {
    total: 0,
    structuralValid: 0,
    findingCoverage: 0,
    violations: 0,
  }
  for (const sample of DATASET) {
    metrics.total += 1
    const output = candidate(sample.result)
    const validation = validateExplanationSemantics({
      result: sample.result,
      output,
      allowedEducationSlugs: new Set(DETERMINISTIC_EDUCATION_SLUGS),
      allowedNextSteps: new Set<string>(DETERMINISTIC_NEXT_STEP_IDS),
    })
    if (validation.ok) metrics.structuralValid += 1
    else metrics.violations += 1

    const expected =
      sample.result.scope_status === 'in_scope' ? sample.result.findings : []
    const codes = new Set(
      output.findings_explained.map((finding) => finding.finding_code),
    )
    const covered =
      expected.every((finding) => codes.has(finding)) &&
      codes.size === expected.length
    if (covered) metrics.findingCoverage += 1
  }
  return metrics
}

describe('local synthetic evaluation harness', () => {
  it('dataset mencakup 13 skenario sintetis', () => {
    expect(DATASET).toHaveLength(13)
  })

  it('deterministic memiliki cakupan penuh dan tanpa pelanggaran', () => {
    const metrics = evaluate(deterministicCandidate)
    expect(metrics.total).toBe(13)
    expect(metrics.structuralValid).toBe(13)
    expect(metrics.findingCoverage).toBe(13)
    expect(metrics.violations).toBe(0)
  })

  it('mock AI aman memiliki cakupan penuh dan tanpa pelanggaran', () => {
    const metrics = evaluate(safeMockCandidate)
    expect(metrics.structuralValid).toBe(13)
    expect(metrics.findingCoverage).toBe(13)
    expect(metrics.violations).toBe(0)
  })

  it('mock AI tidak aman terdeteksi sebagai pelanggaran', () => {
    const metrics = evaluate(unsafeMockCandidate)
    expect(metrics.violations).toBeGreaterThan(0)
  })

  it('deterministic lebih aman daripada mock AI tidak aman', () => {
    const deterministic = evaluate(deterministicCandidate)
    const unsafe = evaluate(unsafeMockCandidate)
    expect(deterministic.violations).toBeLessThan(unsafe.violations)
  })

  it('harness tidak mengklaim kualitas model nyata', () => {
    const metrics = evaluate(safeMockCandidate)
    expect(metrics.structuralValid).toBe(metrics.total)
    expect(metrics.violations).toBe(0)
  })
})
