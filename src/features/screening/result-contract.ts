import type {
  ConsistencyWarning,
  InScopeDataStatus,
  InScopeFollowUp,
  InScopeHbAssessment,
  InScopeScreeningResult,
  InScopeScreeningSummary,
  OutOfScopeScreeningResult,
  PregnancyStatus,
  ScreeningFinding,
  ScreeningResult,
} from './rule-engine'

export type {
  ConsistencyWarning,
  InScopeDataStatus,
  InScopeFollowUp,
  InScopeHbAssessment,
  InScopeScreeningResult,
  InScopeScreeningSummary,
  OutOfScopeScreeningResult,
  PregnancyStatus,
  ScreeningFinding,
  ScreeningResult,
}

export type ScreeningResultValidation =
  | { status: 'valid'; result: ScreeningResult }
  | { status: 'unsupported_version' }
  | { status: 'invalid' }

const FINDING_CODES = {
  reported_symptom_cluster: true,
  reported_frequent_fatigue: true,
  reported_frequent_low_energy: true,
  reported_frequent_dizziness_or_headache: true,
  reported_frequent_concentration_difficulty: true,
  lower_reported_animal_protein_frequency: true,
  lower_reported_vegetable_or_fruit_frequency: true,
  reported_dietary_risk_pattern: true,
  reported_frequent_tea_coffee_near_meals: true,
  reported_irregular_menstruation: true,
  reported_heavier_or_longer_menstruation: true,
  reported_never_received_ttd: true,
  reported_ttd_adherence_gap: true,
} satisfies Record<ScreeningFinding, true>

const WARNING_CODES = {
  menstruation_consistency_warning: true,
  ttd_consistency_warning: true,
  hb_consistency_warning: true,
} satisfies Record<ConsistencyWarning, true>

const IN_SCOPE_DATA_STATUSES = [
  'ready',
  'insufficient',
  'contradictory_warning',
] as const satisfies readonly InScopeDataStatus[]

const IN_SCOPE_SUMMARIES = [
  'insufficient_data',
  'no_specific_findings',
  'findings_reported',
] as const satisfies readonly InScopeScreeningSummary[]

const IN_SCOPE_HB_ASSESSMENTS = [
  'not_available',
  'invalid',
  'unverified',
  'at_or_above_reference',
  'below_reference_mild',
  'below_reference_moderate',
  'below_reference_severe',
] as const satisfies readonly InScopeHbAssessment[]

const IN_SCOPE_FOLLOW_UPS = [
  'general_education',
  'discuss_with_health_worker',
  'clinical_assessment_recommended',
] as const satisfies readonly InScopeFollowUp[]

const FINDING_CODE_SET = new Set<ScreeningFinding>(
  Object.keys(FINDING_CODES) as ScreeningFinding[],
)
const WARNING_CODE_SET = new Set<ConsistencyWarning>(
  Object.keys(WARNING_CODES) as ConsistencyWarning[],
)
const IN_SCOPE_DATA_STATUS_SET = new Set<InScopeDataStatus>(IN_SCOPE_DATA_STATUSES)
const IN_SCOPE_SUMMARY_SET = new Set<InScopeScreeningSummary>(IN_SCOPE_SUMMARIES)
const IN_SCOPE_HB_SET = new Set<InScopeHbAssessment>(IN_SCOPE_HB_ASSESSMENTS)
const IN_SCOPE_FOLLOW_UP_SET = new Set<InScopeFollowUp>(IN_SCOPE_FOLLOW_UPS)

const RESULT_CONTRACT_PATTERN = /^hemosys-result\/(\d+)\.(\d+)$/
// major 1 is backward-compatible: minor versions may add optional fields that readers ignore.
const SUPPORTED_RESULT_MAJOR = 1

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCode<T extends string>(
  value: unknown,
  set: ReadonlySet<T>,
): value is T {
  return typeof value === 'string' && set.has(value as T)
}

function isArrayOfCodes<T extends string>(
  value: unknown,
  set: ReadonlySet<T>,
): value is readonly T[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && set.has(item as T))
  )
}

function isEmptyArray(value: unknown): value is readonly [] {
  return Array.isArray(value) && value.length === 0
}

function parseContractVersion(
  value: unknown,
): { major: number; minor: number } | null {
  if (typeof value !== 'string') return null
  const match = RESULT_CONTRACT_PATTERN.exec(value)
  if (!match) return null
  return { major: Number(match[1]), minor: Number(match[2]) }
}

export function isSupportedResultContractVersion(value: unknown): boolean {
  const parsed = parseContractVersion(value)
  return parsed !== null && parsed.major === SUPPORTED_RESULT_MAJOR
}

export function validateScreeningResult(
  value: unknown,
  contractVersion: unknown,
): ScreeningResultValidation {
  if (!isSupportedResultContractVersion(contractVersion)) {
    return { status: 'unsupported_version' }
  }

  if (!isRecord(value)) {
    return { status: 'invalid' }
  }

  const scope = value.scope_status

  if (scope === 'out_of_scope') {
    if (
      value.data_status !== 'not_assessed' ||
      value.screening_summary !== 'not_applicable' ||
      value.hb_assessment !== 'not_assessed' ||
      value.pregnancy_status !== 'not_assessed' ||
      !isEmptyArray(value.findings) ||
      !isEmptyArray(value.consistency_warnings) ||
      value.follow_up !== 'not_applicable'
    ) {
      return { status: 'invalid' }
    }

    return {
      status: 'valid',
      result: {
        scope_status: 'out_of_scope',
        data_status: 'not_assessed',
        screening_summary: 'not_applicable',
        hb_assessment: 'not_assessed',
        pregnancy_status: 'not_assessed',
        findings: [],
        consistency_warnings: [],
        follow_up: 'not_applicable',
      },
    }
  }

  if (scope === 'in_scope') {
    if (
      !isCode(value.data_status, IN_SCOPE_DATA_STATUS_SET) ||
      !isCode(value.screening_summary, IN_SCOPE_SUMMARY_SET) ||
      !isCode(value.hb_assessment, IN_SCOPE_HB_SET) ||
      value.pregnancy_status !== 'not_assessed' ||
      !isArrayOfCodes(value.findings, FINDING_CODE_SET) ||
      !isArrayOfCodes(value.consistency_warnings, WARNING_CODE_SET) ||
      !isCode(value.follow_up, IN_SCOPE_FOLLOW_UP_SET)
    ) {
      return { status: 'invalid' }
    }

    return {
      status: 'valid',
      result: {
        scope_status: 'in_scope',
        data_status: value.data_status,
        screening_summary: value.screening_summary,
        hb_assessment: value.hb_assessment,
        pregnancy_status: 'not_assessed',
        findings: value.findings,
        consistency_warnings: value.consistency_warnings,
        follow_up: value.follow_up,
      },
    }
  }

  return { status: 'invalid' }
}
