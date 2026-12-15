export type EducationCategoryId = 'dasar' | 'gizi' | 'siklus' | 'ttd'

export interface EducationCategory {
  id: EducationCategoryId
  label: string
}

export type EducationReferenceId =
  | 'who-anaemia'
  | 'who-menstrual-health'
  | 'kemkes-isi-piringku'
  | 'kemkes-aksi-bergizi'
  | 'kemkes-buku-saku-anemia'
  | 'unicef-mkm-guru'
  | 'unicef-mkm-remaja'
  | 'kemkes-anemia-remaja'

export interface EducationReference {
  title: string
  publisher: string
  date: string
  url: string
  accessed: string
}

export type EducationBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'callout'; tone: 'info' | 'warning'; title: string; text: string }
  | { type: 'faq'; items: { question: string; answer: string }[] }

export type EducationIllustrationKey =
  | 'anemia'
  | 'iron'
  | 'plate'
  | 'cycle'
  | 'ttd'

export interface EducationArticle {
  slug: string
  title: string
  summary: string
  category: EducationCategoryId
  illustration: EducationIllustrationKey
  updatedAt: string
  blocks: EducationBlock[]
  referenceIds: EducationReferenceId[]
}
