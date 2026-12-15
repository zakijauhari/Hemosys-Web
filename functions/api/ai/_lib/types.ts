export const AI_AGE_BANDS = [
  'under_12',
  '12_15',
  '16_17',
  '18_plus',
] as const

export type AiAgeBand = (typeof AI_AGE_BANDS)[number]

// Interpretasi Hb belum disetujui secara klinis. Hanya status non-interpretatif
// yang boleh masuk sampai ambang/wording Hb disahkan.
export type AiHbStatus = 'not_assessed' | 'unknown'

export interface AiFinding {
  code: string
  description: string
}

export interface AiExplanationInput {
  findings: AiFinding[]
  hbStatus: AiHbStatus
  ageBand?: AiAgeBand
}

export interface AiExplainedFinding {
  finding_code: string
  explanation: string
}

export interface AiExplanationOutput {
  summary: string
  findings_explained: AiExplainedFinding[]
  education_links: string[]
  next_steps: string[]
  disclaimer: string
}