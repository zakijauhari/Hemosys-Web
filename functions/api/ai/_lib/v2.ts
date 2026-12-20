import type { ScreeningV2Result } from '../../../../src/features/screening/v2/result-contract'

// Adapter input AI untuk kontrak hasil v2. Hanya mengirim data terstruktur yang
// diperlukan untuk narasi: kategori/faktor, evidence pemicu, edukasi, anjuran,
// catatan. Tidak mengirim identitas pengguna maupun jawaban mentah di luar
// evidence yang relevan.
export interface AiV2NarrativeInput {
  factors: {
    factor_id: string
    label: string
    evidence: { question_number: number; answer: string }[]
    education: string[]
    follow_up: string[]
    notes: string[]
  }[]
  education: string[]
  follow_up: string[]
  notes: string[]
}

export interface AiV2NarrativeOutput {
  summary: string
  factors_narrated: { factor_id: string; explanation: string }[]
  disclaimer: string
}

export function buildAiV2Input(result: ScreeningV2Result): AiV2NarrativeInput {
  return {
    factors: result.factors_to_consider.map((factor) => ({
      factor_id: factor.factor_id,
      label: factor.label,
      evidence: factor.evidence.map((item) => ({
        question_number: item.question_number,
        answer: item.answer,
      })),
      education: [...factor.education],
      follow_up: [...factor.follow_up],
      notes: [...factor.notes],
    })),
    education: [...result.education],
    follow_up: [...result.follow_up],
    notes: [...result.notes],
  }
}