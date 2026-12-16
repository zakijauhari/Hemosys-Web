import type { QuestionnaireAnswers } from './questionnaire'
import { validateQuestionnaire, type ErrorKey } from './validation'

export type ScopeStatus = 'in_scope' | 'out_of_scope'
export type InScopeDataStatus =
  | 'ready'
  | 'insufficient'
  | 'contradictory_warning'
export type DataStatus = InScopeDataStatus | 'not_assessed'
export type InScopeScreeningSummary =
  | 'insufficient_data'
  | 'no_specific_findings'
  | 'findings_reported'
export type ScreeningSummary = InScopeScreeningSummary | 'not_applicable'
export type InScopeHbAssessment =
  | 'not_available'
  | 'invalid'
  | 'unverified'
  | 'at_or_above_reference'
  | 'below_reference_mild'
  | 'below_reference_moderate'
  | 'below_reference_severe'
export type HbAssessment = InScopeHbAssessment | 'not_assessed'
export type PregnancyStatus = 'not_assessed'
export type InScopeFollowUp =
  | 'general_education'
  | 'discuss_with_health_worker'
  | 'clinical_assessment_recommended'
export type FollowUp = InScopeFollowUp | 'not_applicable'

export type ScreeningFinding =
  | 'reported_symptom_cluster'
  | 'reported_frequent_fatigue'
  | 'reported_frequent_low_energy'
  | 'reported_frequent_dizziness_or_headache'
  | 'reported_frequent_concentration_difficulty'
  | 'lower_reported_animal_protein_frequency'
  | 'lower_reported_vegetable_or_fruit_frequency'
  | 'reported_dietary_risk_pattern'
  | 'reported_frequent_tea_coffee_near_meals'
  | 'reported_irregular_menstruation'
  | 'reported_heavier_or_longer_menstruation'
  | 'reported_never_received_ttd'
  | 'reported_ttd_adherence_gap'

export type ConsistencyWarning =
  | 'menstruation_consistency_warning'
  | 'ttd_consistency_warning'
  | 'hb_consistency_warning'

export interface InScopeScreeningResult {
  scope_status: 'in_scope'
  data_status: InScopeDataStatus
  screening_summary: InScopeScreeningSummary
  hb_assessment: InScopeHbAssessment
  pregnancy_status: PregnancyStatus
  findings: readonly ScreeningFinding[]
  consistency_warnings: readonly ConsistencyWarning[]
  follow_up: InScopeFollowUp
}

export interface OutOfScopeScreeningResult {
  scope_status: 'out_of_scope'
  data_status: 'not_assessed'
  screening_summary: 'not_applicable'
  hb_assessment: 'not_assessed'
  pregnancy_status: PregnancyStatus
  findings: readonly []
  consistency_warnings: readonly []
  follow_up: 'not_applicable'
}

export type ScreeningResult =
  | InScopeScreeningResult
  | OutOfScopeScreeningResult

const REQUIRED_ERROR_KEYS: readonly ErrorKey[] = [
  'q1',
  'q2',
  'q3',
  'q4',
  'q5',
  'q6',
  'q7',
  'q8',
  'q9',
  'q10',
  'q11',
  'q12',
  'q13',
  'q14',
  'q15',
  'q16',
  'q17',
  'q18',
]

const REFERENCE_HB_G_L = 120
const MILD_HB_MIN_G_L = 110
const MODERATE_HB_MIN_G_L = 80

// shortcut: a three-digit g/dL entry is treated as a suspected g/L unit error, not a clinical upper bound; replace with approved device/manual ranges when available.
const SUSPECTED_UNIT_ENTRY_MIN_G_DL = 100

function isOutOfScope(value: number | null): boolean {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    (value < 12 || value > 15)
  )
}

function isBelowReference(assessment: HbAssessment): boolean {
  return (
    assessment === 'below_reference_mild' ||
    assessment === 'below_reference_moderate' ||
    assessment === 'below_reference_severe'
  )
}

type HbInput =
  | { kind: 'missing' }
  | { kind: 'malformed' }
  | { kind: 'suspected_unit_entry' }
  | { kind: 'valid'; gDl: number }

function parseHbInput(value: unknown): HbInput {
  if (value === null || value === undefined) {
    return { kind: 'missing' }
  }

  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return { kind: 'malformed' }
  }

  if (value >= SUSPECTED_UNIT_ENTRY_MIN_G_DL) {
    return { kind: 'suspected_unit_entry' }
  }

  return { kind: 'valid', gDl: value }
}

function assessHb(answers: QuestionnaireAnswers): {
  assessment: InScopeHbAssessment
  warning: boolean
} {
  const hb = parseHbInput(answers.q19?.hb)

  if (hb.kind === 'missing') {
    return { assessment: 'not_available', warning: false }
  }

  if (hb.kind === 'malformed' || hb.kind === 'suspected_unit_entry') {
    return { assessment: 'invalid', warning: false }
  }

  if (answers.q18 !== 'ya') {
    return { assessment: 'unverified', warning: true }
  }

  const hbGL = hb.gDl * 10

  if (hbGL >= REFERENCE_HB_G_L) {
    return { assessment: 'at_or_above_reference', warning: false }
  }

  if (hbGL >= MILD_HB_MIN_G_L) {
    return { assessment: 'below_reference_mild', warning: false }
  }

  if (hbGL >= MODERATE_HB_MIN_G_L) {
    return { assessment: 'below_reference_moderate', warning: false }
  }

  return { assessment: 'below_reference_severe', warning: false }
}

function collectFindings(answers: QuestionnaireAnswers): ScreeningFinding[] {
  const findings: ScreeningFinding[] = []
  const frequentSymptoms = [answers.q4, answers.q5, answers.q6].filter(
    (answer) => answer === 'sering',
  ).length

  if (frequentSymptoms >= 2) {
    findings.push('reported_symptom_cluster')
  } else {
    if (answers.q4 === 'sering') findings.push('reported_frequent_fatigue')
    if (answers.q5 === 'sering') findings.push('reported_frequent_low_energy')
    if (answers.q6 === 'sering') {
      findings.push('reported_frequent_dizziness_or_headache')
    }
  }

  if (answers.q7 === 'sering') {
    findings.push('reported_frequent_concentration_difficulty')
  }

  if (
    answers.q8 === 'satu_dua_kali' ||
    answers.q8 === 'jarang_tidak_pernah'
  ) {
    findings.push('lower_reported_animal_protein_frequency')
  }

  if (
    answers.q9 === 'satu_dua_kali' ||
    answers.q9 === 'jarang_tidak_pernah' ||
    answers.q10 === 'satu_dua_kali' ||
    answers.q10 === 'jarang_tidak_pernah'
  ) {
    findings.push('lower_reported_vegetable_or_fruit_frequency')
  }

  if (answers.q11 === 'sering' || answers.q12 === 'ya') {
    findings.push('reported_dietary_risk_pattern')
  }

  if (answers.q13 === 'sering') {
    findings.push('reported_frequent_tea_coffee_near_meals')
  }

  if (answers.q2 === 'ya' && answers.q14 === 'tidak') {
    findings.push('reported_irregular_menstruation')
  }

  if (answers.q2 === 'ya' && answers.q15 === 'ya') {
    findings.push('reported_heavier_or_longer_menstruation')
  }

  if (answers.q16 === 'tidak') {
    findings.push('reported_never_received_ttd')
  }

  if (
    answers.q17 === 'kadang_kadang' ||
    answers.q17 === 'tidak_pernah_diminum'
  ) {
    findings.push('reported_ttd_adherence_gap')
  }

  return findings
}

function collectWarnings(
  answers: QuestionnaireAnswers,
  hbWarning: boolean,
): ConsistencyWarning[] {
  const warnings: ConsistencyWarning[] = []

  if (answers.q2 === 'ya' && answers.q3 === 'belum_menstruasi') {
    warnings.push('menstruation_consistency_warning')
  }

  if (answers.q2 === 'belum' && typeof answers.q3 === 'number') {
    warnings.push('menstruation_consistency_warning')
  }

  if (
    (answers.q16 === 'ya' && answers.q17 === 'belum_pernah_menerima') ||
    (answers.q16 === 'tidak' &&
      (answers.q17 === 'selalu_rutin' ||
        answers.q17 === 'kadang_kadang' ||
        answers.q17 === 'tidak_pernah_diminum'))
  ) {
    warnings.push('ttd_consistency_warning')
  }

  if (hbWarning) {
    warnings.push('hb_consistency_warning')
  }

  return warnings
}

function hasRequiredData(answers: QuestionnaireAnswers): boolean {
  const errors = validateQuestionnaire(answers)
  return REQUIRED_ERROR_KEYS.every((key) => !errors[key])
}

function resolveOutOfScope(): OutOfScopeScreeningResult {
  return {
    scope_status: 'out_of_scope',
    data_status: 'not_assessed',
    screening_summary: 'not_applicable',
    hb_assessment: 'not_assessed',
    pregnancy_status: 'not_assessed',
    findings: [],
    consistency_warnings: [],
    follow_up: 'not_applicable',
  }
}

export function evaluateScreening(
  answers: QuestionnaireAnswers,
): ScreeningResult {
  if (isOutOfScope(answers.q1)) {
    return resolveOutOfScope()
  }

  const hb = assessHb(answers)
  const findings = collectFindings(answers)
  const warnings = collectWarnings(answers, hb.warning)
  const requiredDataComplete = hasRequiredData(answers)
  const dataStatus: InScopeDataStatus = !requiredDataComplete
    ? 'insufficient'
    : warnings.length > 0
      ? 'contradictory_warning'
      : 'ready'

  let screeningSummary: InScopeScreeningSummary

  if (dataStatus === 'insufficient') {
    screeningSummary = 'insufficient_data'
  } else if (findings.length > 0 || isBelowReference(hb.assessment)) {
    screeningSummary = 'findings_reported'
  } else {
    screeningSummary = 'no_specific_findings'
  }

  let followUp: InScopeFollowUp

  if (hb.assessment === 'below_reference_severe') {
    followUp = 'clinical_assessment_recommended'
  } else if (
    findings.some(
      (finding) =>
        finding === 'reported_symptom_cluster' ||
        finding === 'reported_frequent_fatigue' ||
        finding === 'reported_frequent_low_energy' ||
        finding === 'reported_frequent_dizziness_or_headache' ||
        finding === 'reported_heavier_or_longer_menstruation',
    ) ||
    isBelowReference(hb.assessment)
  ) {
    followUp = 'discuss_with_health_worker'
  } else {
    followUp = 'general_education'
  }

  return {
    scope_status: 'in_scope',
    data_status: dataStatus,
    screening_summary: screeningSummary,
    hb_assessment: hb.assessment,
    pregnancy_status: 'not_assessed',
    findings,
    consistency_warnings: warnings,
    follow_up: followUp,
  }
}
