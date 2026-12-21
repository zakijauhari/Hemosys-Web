import type { AiV2NarrativeOutput } from './v2'

export const V2_DISCLAIMER =
  'Hasil ini merupakan skrining awal, bukan diagnosis.'

export const V2_NEUTRAL_SUMMARY =
  'Berdasarkan jawaban yang diberikan, belum ada faktor tertentu yang dapat diidentifikasi. Hasil ini bukan diagnosis dan tidak memastikan Anda anemia atau bebas anemia.'

const OUTPUT_KEYS = new Set(['summary', 'factors_narrated', 'disclaimer'])
const NARRATIVE_KEYS = new Set(['factor_id', 'explanation'])
const MAX_TEXT = 2400

export type V2OutputValidation =
  | { ok: true; value: AiV2NarrativeOutput }
  | { ok: false; errors: string[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseStoredV2Explanation(
  value: unknown,
): AiV2NarrativeOutput | null {
  if (!isRecord(value)) return null
  if (typeof value.summary !== 'string' || typeof value.disclaimer !== 'string') {
    return null
  }
  if (!Array.isArray(value.factors_narrated)) return null
  const factors: AiV2NarrativeOutput['factors_narrated'] = []
  for (const item of value.factors_narrated) {
    if (
      !isRecord(item) ||
      typeof item.factor_id !== 'string' ||
      typeof item.explanation !== 'string'
    ) {
      return null
    }
    factors.push({ factor_id: item.factor_id, explanation: item.explanation })
  }
  return {
    summary: value.summary,
    factors_narrated: factors,
    disclaimer: value.disclaimer,
  }
}

export function validateV2Output(
  value: unknown,
  inputFactorIds: ReadonlySet<string>,
): V2OutputValidation {
  const errors: string[] = []
  if (!isRecord(value)) return { ok: false, errors: ['Output harus object.'] }

  for (const key of Object.keys(value)) {
    if (!OUTPUT_KEYS.has(key)) errors.push(`Field output tidak diizinkan: ${key}.`)
  }

  const summary = typeof value.summary === 'string' ? value.summary.trim() : ''
  if (summary.length < 1 || summary.length > MAX_TEXT) {
    errors.push('summary tidak valid.')
  }

  const narrated: AiV2NarrativeOutput['factors_narrated'] = []
  const seen = new Set<string>()
  if (!Array.isArray(value.factors_narrated)) {
    errors.push('factors_narrated harus array.')
  } else {
    if (value.factors_narrated.length !== inputFactorIds.size) {
      errors.push('factors_narrated harus tepat mencakup faktor input.')
    }
    for (const item of value.factors_narrated) {
      if (!isRecord(item)) {
        errors.push('faktor narasi tidak valid.')
        continue
      }
      for (const key of Object.keys(item)) {
        if (!NARRATIVE_KEYS.has(key)) {
          errors.push(`Field faktor narasi tidak diizinkan: ${key}.`)
        }
      }
      const factorId =
        typeof item.factor_id === 'string' ? item.factor_id.trim() : ''
      const explanation =
        typeof item.explanation === 'string' ? item.explanation.trim() : ''
      if (!inputFactorIds.has(factorId)) {
        errors.push('faktor narasi tidak dikenal atau tidak aktif.')
      } else if (seen.has(factorId)) {
        errors.push('faktor narasi duplikat.')
      } else {
        seen.add(factorId)
      }
      if (explanation.length < 1 || explanation.length > MAX_TEXT) {
        errors.push('explanation tidak valid.')
      }
      if (factorId && explanation) {
        narrated.push({ factor_id: factorId, explanation })
      }
    }
    for (const id of inputFactorIds) {
      if (!seen.has(id)) errors.push(`Faktor input tidak dinarasikan: ${id}.`)
    }
  }

  if (value.disclaimer !== V2_DISCLAIMER) {
    errors.push('disclaimer tidak sesuai.')
  }

  if (errors.length > 0) return { ok: false, errors }
  return {
    ok: true,
    value: {
      summary,
      factors_narrated: narrated,
      disclaimer: V2_DISCLAIMER,
    },
  }
}