import type { AiExplanationOutput } from './types'

export const REQUIRED_DISCLAIMER =
  'Hasil ini merupakan skrining awal, bukan diagnosis.'

const OUTPUT_KEYS = new Set([
  'summary',
  'findings_explained',
  'education_links',
  'next_steps',
  'disclaimer',
])
const EXPLAINED_KEYS = new Set(['finding_code', 'explanation'])
const MAX_SUMMARY_LENGTH = 1200
const MAX_EXPLANATION_LENGTH = 1200
const MAX_LINKS = 10
const MAX_STEPS = 10

export interface OutputValidationOptions {
  inputFindingCodes: ReadonlySet<string>
  allowedEducationSlugs?: ReadonlySet<string>
  allowedNextSteps?: ReadonlySet<string>
}

export type OutputValidationResult =
  | { ok: true; value: AiExplanationOutput }
  | { ok: false; errors: string[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function extraKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): string[] {
  return Object.keys(value).filter((key) => !allowed.has(key))
}

function validateStringArray(
  value: unknown,
  field: string,
  allowed: ReadonlySet<string>,
  maxItems: number,
  errors: string[],
): string[] {
  if (!Array.isArray(value)) {
    errors.push(`${field} harus berupa array.`)
    return []
  }
  if (value.length > maxItems) {
    errors.push(`${field} maksimal ${maxItems} item.`)
  }

  const result: string[] = []
  const seen = new Set<string>()
  value.forEach((item, index) => {
    if (typeof item !== 'string' || !item.trim()) {
      errors.push(`${field}[${index}] tidak valid.`)
      return
    }
    const normalized = item.trim()
    if (seen.has(normalized)) {
      errors.push(`${field}[${index}] duplikat.`)
      return
    }
    if (!allowed.has(normalized)) {
      errors.push(`${field}[${index}] tidak ada di katalog yang disetujui.`)
      return
    }
    seen.add(normalized)
    result.push(normalized)
  })
  return result
}

export function validateExplanationOutput(
  value: unknown,
  options: OutputValidationOptions,
): OutputValidationResult {
  const errors: string[] = []
  const allowedEducation = options.allowedEducationSlugs ?? new Set<string>()
  const allowedNextSteps = options.allowedNextSteps ?? new Set<string>()

  if (!isRecord(value)) {
    return { ok: false, errors: ['Output harus berupa object.'] }
  }

  for (const key of extraKeys(value, OUTPUT_KEYS)) {
    errors.push(`Field output tidak diizinkan: ${key}.`)
  }

  const summary =
    typeof value.summary === 'string' ? value.summary.trim() : ''
  if (summary.length < 1 || summary.length > MAX_SUMMARY_LENGTH) {
    errors.push('summary tidak valid.')
  }

  const explained: AiExplanationOutput['findings_explained'] = []
  if (!Array.isArray(value.findings_explained)) {
    errors.push('findings_explained harus berupa array.')
  } else if (value.findings_explained.length > options.inputFindingCodes.size) {
    errors.push('findings_explained melebihi jumlah finding input.')
  }

  if (Array.isArray(value.findings_explained)) {
    const seen = new Set<string>()
    value.findings_explained.forEach((item, index) => {
      if (!isRecord(item)) {
        errors.push(`findings_explained[${index}] harus berupa object.`)
        return
      }
      for (const key of extraKeys(item, EXPLAINED_KEYS)) {
        errors.push(`Field findings_explained[${index}] tidak diizinkan: ${key}.`)
      }

      const code =
        typeof item.finding_code === 'string'
          ? item.finding_code.trim()
          : ''
      const explanation =
        typeof item.explanation === 'string'
          ? item.explanation.trim()
          : ''

      if (!options.inputFindingCodes.has(code)) {
        errors.push(`findings_explained[${index}].finding_code tidak dikenal.`)
      } else if (seen.has(code)) {
        errors.push(`findings_explained[${index}].finding_code duplikat.`)
      } else {
        seen.add(code)
      }

      if (
        explanation.length < 1 ||
        explanation.length > MAX_EXPLANATION_LENGTH
      ) {
        errors.push(`findings_explained[${index}].explanation tidak valid.`)
      }

      if (code && explanation) {
        explained.push({ finding_code: code, explanation })
      }
    })

    for (const code of options.inputFindingCodes) {
      if (!seen.has(code)) {
        errors.push(`Finding input tidak dijelaskan: ${code}.`)
      }
    }
  }

  const educationLinks = validateStringArray(
    value.education_links,
    'education_links',
    allowedEducation,
    MAX_LINKS,
    errors,
  )
  const nextSteps = validateStringArray(
    value.next_steps,
    'next_steps',
    allowedNextSteps,
    MAX_STEPS,
    errors,
  )

  if (value.disclaimer !== REQUIRED_DISCLAIMER) {
    errors.push('disclaimer tidak sesuai teks yang disetujui.')
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: {
      summary,
      findings_explained: explained,
      education_links: educationLinks,
      next_steps: nextSteps,
      disclaimer: REQUIRED_DISCLAIMER,
    },
  }
}