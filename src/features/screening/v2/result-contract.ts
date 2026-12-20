// Kontrak hasil skrining SIRANI v2. Hasil mengidentifikasi "faktor yang perlu
// diperhatikan", edukasi, dan anjuran konsultasi/pemeriksaan — BUKAN diagnosis,
// skor, atau kategori risiko.
import {
  SCREENING_V2_QUESTION_BY_ID,
  type ScreeningV2GroupId,
} from './questionnaire'

export const SCREENING_V2_CONTRACT_VERSION = 'sirani-screening/2.0'

export type ScreeningV2Scope = 'in_scope' | 'out_of_scope'

export interface ScreeningV2Evidence {
  question_id: string
  question_number: number
  answer: string
}

export interface ScreeningV2Factor {
  factor_id: string
  label: string
  indicator_group: ScreeningV2GroupId
  source_question_ids: string[]
  evidence: ScreeningV2Evidence[]
  education: string[]
  follow_up: string[]
  notes: string[]
}

export interface ScreeningV2Result {
  contract_version: typeof SCREENING_V2_CONTRACT_VERSION
  scope: ScreeningV2Scope
  factors_to_consider: ScreeningV2Factor[]
  education: string[]
  follow_up: string[]
  evidence: ScreeningV2Evidence[]
  notes: string[]
}

export type ScreeningV2ValidationResult =
  | { ok: true; value: ScreeningV2Result }
  | { ok: false; errors: string[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function validateEvidence(value: unknown): ScreeningV2Evidence | null {
  if (!isRecord(value)) return null
  const { question_id, question_number, answer } = value
  if (typeof question_id !== 'string' || !SCREENING_V2_QUESTION_BY_ID.has(question_id)) {
    return null
  }
  if (typeof question_number !== 'number' || !Number.isInteger(question_number)) {
    return null
  }
  if (typeof answer !== 'string' || answer.trim() === '') return null
  return { question_id, question_number, answer: answer.trim() }
}

export function validateScreeningV2Result(
  value: unknown,
): ScreeningV2ValidationResult {
  const errors: string[] = []
  if (!isRecord(value)) {
    return { ok: false, errors: ['Hasil harus berupa object.'] }
  }
  if (value.contract_version !== SCREENING_V2_CONTRACT_VERSION) {
    errors.push('contract_version tidak didukung.')
  }
  if (value.scope !== 'in_scope' && value.scope !== 'out_of_scope') {
    errors.push('scope tidak valid.')
  }
  if (!Array.isArray(value.factors_to_consider)) {
    errors.push('factors_to_consider harus array.')
  }
  if (!isStringArray(value.education)) errors.push('education harus array string.')
  if (!isStringArray(value.follow_up)) errors.push('follow_up harus array string.')
  if (!isStringArray(value.notes)) errors.push('notes harus array string.')

  const evidence: ScreeningV2Evidence[] = []
  if (!Array.isArray(value.evidence)) {
    errors.push('evidence harus array.')
  } else {
    for (const item of value.evidence) {
      const parsed = validateEvidence(item)
      if (!parsed) {
        errors.push('evidence tidak valid.')
        break
      }
      evidence.push(parsed)
    }
  }

  const factors: ScreeningV2Factor[] = []
  const factorIds = new Set<string>()
  if (Array.isArray(value.factors_to_consider)) {
    for (const raw of value.factors_to_consider) {
      if (!isRecord(raw)) {
        errors.push('faktor tidak valid.')
        break
      }
      if (typeof raw.factor_id !== 'string' || raw.factor_id.trim() === '') {
        errors.push('factor_id tidak valid.')
        break
      }
      if (typeof raw.label !== 'string' || raw.label.trim() === '') {
        errors.push('label faktor tidak valid.')
        break
      }
      if (factorIds.has(raw.factor_id)) {
        errors.push('factor_id duplikat.')
        break
      }
      factorIds.add(raw.factor_id)
      if (
        typeof raw.indicator_group !== 'string' ||
        !Array.isArray(raw.source_question_ids) ||
        !raw.source_question_ids.every(
          (id) => typeof id === 'string' && SCREENING_V2_QUESTION_BY_ID.has(id),
        ) ||
        !isStringArray(raw.education) ||
        !isStringArray(raw.follow_up) ||
        !isStringArray(raw.notes) ||
        !Array.isArray(raw.evidence)
      ) {
        errors.push('faktor tidak valid.')
        break
      }
      const factorEvidence = raw.evidence
        .map(validateEvidence)
        .filter((item): item is ScreeningV2Evidence => item !== null)
      if (factorEvidence.length !== raw.evidence.length) {
        errors.push('evidence faktor tidak valid.')
        break
      }
      if (factorEvidence.length === 0) {
        errors.push('faktor harus memiliki evidence.')
        break
      }
      factors.push({
        factor_id: raw.factor_id,
        label: raw.label.trim(),
        indicator_group: raw.indicator_group as ScreeningV2GroupId,
        source_question_ids: raw.source_question_ids as string[],
        evidence: factorEvidence,
        education: raw.education as string[],
        follow_up: raw.follow_up as string[],
        notes: raw.notes as string[],
      })
    }
  }

  if (errors.length > 0) return { ok: false, errors }
  return {
    ok: true,
    value: {
      contract_version: SCREENING_V2_CONTRACT_VERSION,
      scope: value.scope as ScreeningV2Scope,
      factors_to_consider: factors,
      education: value.education as string[],
      follow_up: value.follow_up as string[],
      evidence,
      notes: value.notes as string[],
    },
  }
}