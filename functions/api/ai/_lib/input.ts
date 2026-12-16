import {
  AI_AGE_BANDS,
  type AiAgeBand,
  type AiExplanationInput,
  type AiFinding,
  type AiFollowUp,
  type AiHbStatus,
} from './types'

const INPUT_KEYS = new Set(['findings', 'hbStatus', 'followUp', 'ageBand'])
const FINDING_KEYS = new Set(['code', 'description'])
const FINDING_CODE_PATTERN = /^[a-z][a-z0-9_]{0,79}$/
const HB_STATUSES = new Set<AiHbStatus>(['not_assessed', 'unknown'])
const FOLLOW_UPS = new Set<AiFollowUp>([
  'general_education',
  'discuss_with_health_worker',
  'clinical_assessment_recommended',
  'not_applicable',
])
const MAX_FINDINGS = 30
const MAX_DESCRIPTION_LENGTH = 500

export interface ValidationFailure {
  ok: false
  errors: string[]
}

export type InputValidationResult =
  | { ok: true; value: AiExplanationInput }
  | ValidationFailure

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function extraKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): string[] {
  return Object.keys(value).filter((key) => !allowed.has(key))
}

export function validateExplanationInput(
  value: unknown,
): InputValidationResult {
  const errors: string[] = []

  if (!isRecord(value)) {
    return { ok: false, errors: ['Input harus berupa object.'] }
  }

  for (const key of extraKeys(value, INPUT_KEYS)) {
    errors.push(`Field input tidak diizinkan: ${key}.`)
  }

  if (!Array.isArray(value.findings)) {
    errors.push('findings harus berupa array.')
  } else if (value.findings.length > MAX_FINDINGS) {
    errors.push(`findings maksimal ${MAX_FINDINGS} item.`)
  }

  const findings: AiFinding[] = []
  const codes = new Set<string>()

  if (Array.isArray(value.findings)) {
    value.findings.forEach((item, index) => {
      if (!isRecord(item)) {
        errors.push(`findings[${index}] harus berupa object.`)
        return
      }
      for (const key of extraKeys(item, FINDING_KEYS)) {
        errors.push(`Field findings[${index}] tidak diizinkan: ${key}.`)
      }

      const code = typeof item.code === 'string' ? item.code.trim() : ''
      const description =
        typeof item.description === 'string' ? item.description.trim() : ''

      if (!FINDING_CODE_PATTERN.test(code)) {
        errors.push(`findings[${index}].code tidak valid.`)
      } else if (codes.has(code)) {
        errors.push(`findings[${index}].code duplikat.`)
      } else {
        codes.add(code)
      }

      if (
        description.length < 1 ||
        description.length > MAX_DESCRIPTION_LENGTH
      ) {
        errors.push(`findings[${index}].description tidak valid.`)
      }

      if (code && description) {
        findings.push({ code, description })
      }
    })
  }

  const hbStatus = value.hbStatus
  if (typeof hbStatus !== 'string' || !HB_STATUSES.has(hbStatus as AiHbStatus)) {
    errors.push('hbStatus tidak valid.')
  }

  let followUp: AiFollowUp | undefined
  if (value.followUp !== undefined) {
    if (
      typeof value.followUp !== 'string' ||
      !FOLLOW_UPS.has(value.followUp as AiFollowUp)
    ) {
      errors.push('followUp tidak valid.')
    } else {
      followUp = value.followUp as AiFollowUp
    }
  }

  let ageBand: AiAgeBand | undefined
  if (value.ageBand !== undefined) {
    if (
      typeof value.ageBand !== 'string' ||
      !AI_AGE_BANDS.includes(value.ageBand as AiAgeBand)
    ) {
      errors.push('ageBand tidak valid.')
    } else {
      ageBand = value.ageBand as AiAgeBand
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: {
      findings,
      hbStatus: hbStatus as AiHbStatus,
      ...(followUp ? { followUp } : {}),
      ...(ageBand ? { ageBand } : {}),
    },
  }
}