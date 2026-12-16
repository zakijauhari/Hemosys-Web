export type SectionId = 'A' | 'B' | 'C' | 'D' | 'E'

export type QuestionNumber =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20

export type MenstruationAnswer = 'ya' | 'belum'
export type SymptomFrequency = 'tidak_pernah' | 'kadang_kadang' | 'sering'
export type FoodFrequency =
  | 'setiap_hari'
  | 'tiga_enam_kali'
  | 'satu_dua_kali'
  | 'jarang_tidak_pernah'
export type YesNoAnswer = 'ya' | 'tidak'
export type MenstrualAnswer =
  | 'ya'
  | 'tidak'
  | 'tidak_tahu'
  | 'belum_menstruasi'
export type TtdReceivedAnswer = 'ya' | 'tidak' | 'tidak_ingat'
export type TtdFrequencyAnswer =
  | 'selalu_rutin'
  | 'kadang_kadang'
  | 'tidak_pernah_diminum'
  | 'belum_pernah_menerima'
export type HbCheckAnswer = 'ya' | 'tidak' | 'tidak_ingat'

export interface QuestionnaireAnswers {
  q1: number | null
  q2: MenstruationAnswer | null
  q3: number | 'belum_menstruasi' | null
  q4: SymptomFrequency | null
  q5: SymptomFrequency | null
  q6: SymptomFrequency | null
  q7: SymptomFrequency | null
  q8: FoodFrequency | null
  q9: FoodFrequency | null
  q10: FoodFrequency | null
  q11: SymptomFrequency | null
  q12: YesNoAnswer | null
  q13: SymptomFrequency | null
  q14: MenstrualAnswer | null
  q15: MenstrualAnswer | null
  q16: TtdReceivedAnswer | null
  q17: TtdFrequencyAnswer | null
  q18: HbCheckAnswer | null
  q19: {
    hb: number | null
    examinationDate: string
  }
  q20: {
    weightKg: number | null
    heightCm: number | null
    lilaCm: number | null
  }
}

export type SingleAnswerKey = Exclude<
  keyof QuestionnaireAnswers,
  'q1' | 'q3' | 'q19' | 'q20'
>

export interface Choice {
  value: string
  label: string
}

interface BaseQuestion {
  number: QuestionNumber
  section: SectionId
  text: string
  required: boolean
  helper?: string
}

export interface SingleQuestion extends BaseQuestion {
  kind: 'single'
  field: SingleAnswerKey
  options: readonly Choice[]
}

export interface AgeQuestion extends BaseQuestion {
  kind: 'age'
  field: 'q1'
}

export interface FirstMenstruationQuestion extends BaseQuestion {
  kind: 'firstMenstruation'
  field: 'q3'
}

export interface HbQuestion extends BaseQuestion {
  kind: 'hb'
  field: 'q19'
}

export interface MeasurementQuestion extends BaseQuestion {
  kind: 'measurements'
  field: 'q20'
}

export type QuestionnaireQuestion =
  | SingleQuestion
  | AgeQuestion
  | FirstMenstruationQuestion
  | HbQuestion
  | MeasurementQuestion

export interface QuestionnaireSection {
  id: SectionId
  title: string
  shortLabel: string
  questionNumbers: readonly QuestionNumber[]
  instruction?: string
}

const neverOptions: readonly Choice[] = [
  { value: 'tidak_pernah', label: 'Tidak pernah' },
  { value: 'kadang_kadang', label: 'Kadang-kadang' },
  { value: 'sering', label: 'Sering' },
]

const foodOptions: readonly Choice[] = [
  { value: 'setiap_hari', label: 'Setiap hari' },
  { value: 'tiga_enam_kali', label: '3–6 kali seminggu' },
  { value: 'satu_dua_kali', label: '1–2 kali seminggu' },
  { value: 'jarang_tidak_pernah', label: 'Jarang/tidak pernah' },
]

const yesNoOptions: readonly Choice[] = [
  { value: 'ya', label: 'Ya' },
  { value: 'tidak', label: 'Tidak' },
]

const menstrualOptions: readonly Choice[] = [
  { value: 'ya', label: 'Ya' },
  { value: 'tidak', label: 'Tidak' },
  { value: 'tidak_tahu', label: 'Tidak tahu' },
  { value: 'belum_menstruasi', label: 'Belum menstruasi' },
]

export const QUESTION_SECTIONS: readonly QuestionnaireSection[] = [
  {
    id: 'A',
    title: 'Data Responden',
    shortLabel: 'Data Responden',
    questionNumbers: [1, 2, 3],
  },
  {
    id: 'B',
    title: 'Keluhan yang Dirasakan',
    shortLabel: 'Keluhan',
    questionNumbers: [4, 5, 6, 7],
    instruction:
      'Dalam 1 bulan terakhir, apakah kamu mengalami keluhan berikut?',
  },
  {
    id: 'C',
    title: 'Kebiasaan Makan dan Minum',
    shortLabel: 'Kebiasaan',
    questionNumbers: [8, 9, 10, 11, 12, 13],
  },
  {
    id: 'D',
    title: 'Menstruasi dan Tablet Tambah Darah',
    shortLabel: 'Menstruasi & TTD',
    questionNumbers: [14, 15, 16, 17],
  },
  {
    id: 'E',
    title: 'Pemeriksaan Kesehatan',
    shortLabel: 'Pemeriksaan',
    questionNumbers: [18, 19, 20],
  },
]

export const QUESTIONNAIRE_QUESTIONS: readonly QuestionnaireQuestion[] = [
  {
    number: 1,
    section: 'A',
    kind: 'age',
    field: 'q1',
    text: 'Usia kamu saat ini:',
    required: true,
  },
  {
    number: 2,
    section: 'A',
    kind: 'single',
    field: 'q2',
    text: 'Apakah kamu sudah mengalami menstruasi?',
    required: true,
    options: [
      { value: 'ya', label: 'Ya' },
      { value: 'belum', label: 'Belum' },
    ],
  },
  {
    number: 3,
    section: 'A',
    kind: 'firstMenstruation',
    field: 'q3',
    text: 'Kapan pertama kali kamu mengalami menstruasi?',
    required: true,
    helper: 'Pilih "Belum menstruasi" atau isi usia pertama menstruasi.',
  },
  {
    number: 4,
    section: 'B',
    kind: 'single',
    field: 'q4',
    text: 'Merasa cepat lelah saat melakukan kegiatan sehari-hari.',
    required: true,
    options: neverOptions,
  },
  {
    number: 5,
    section: 'B',
    kind: 'single',
    field: 'q5',
    text: 'Merasa lemas atau kurang bertenaga.',
    required: true,
    options: neverOptions,
  },
  {
    number: 6,
    section: 'B',
    kind: 'single',
    field: 'q6',
    text: 'Sering merasa pusing atau sakit kepala.',
    required: true,
    options: neverOptions,
  },
  {
    number: 7,
    section: 'B',
    kind: 'single',
    field: 'q7',
    text: 'Sulit berkonsentrasi saat belajar atau beraktivitas.',
    required: true,
    options: neverOptions,
  },
  {
    number: 8,
    section: 'C',
    kind: 'single',
    field: 'q8',
    text: 'Seberapa sering kamu mengonsumsi lauk sumber protein hewani, seperti ikan, ayam, daging, atau telur?',
    required: true,
    options: foodOptions,
  },
  {
    number: 9,
    section: 'C',
    kind: 'single',
    field: 'q9',
    text: 'Seberapa sering kamu mengonsumsi sayuran?',
    required: true,
    options: foodOptions,
  },
  {
    number: 10,
    section: 'C',
    kind: 'single',
    field: 'q10',
    text: 'Seberapa sering kamu mengonsumsi buah?',
    required: true,
    options: foodOptions,
  },
  {
    number: 11,
    section: 'C',
    kind: 'single',
    field: 'q11',
    text: 'Apakah kamu sering melewatkan waktu makan utama (sarapan, makan siang, atau makan malam)?',
    required: true,
    options: neverOptions,
  },
  {
    number: 12,
    section: 'C',
    kind: 'single',
    field: 'q12',
    text: 'Apakah kamu pernah membatasi makan secara berlebihan untuk menurunkan berat badan?',
    required: true,
    options: yesNoOptions,
  },
  {
    number: 13,
    section: 'C',
    kind: 'single',
    field: 'q13',
    text: 'Seberapa sering kamu minum teh atau kopi berdekatan dengan waktu makan?',
    required: true,
    options: neverOptions,
  },
  {
    number: 14,
    section: 'D',
    kind: 'single',
    field: 'q14',
    text: 'Apakah menstruasimu biasanya datang secara teratur?',
    required: true,
    options: menstrualOptions,
  },
  {
    number: 15,
    section: 'D',
    kind: 'single',
    field: 'q15',
    text: 'Apakah darah menstruasimu biasanya terasa lebih banyak atau berlangsung lebih lama dibanding biasanya?',
    required: true,
    options: menstrualOptions,
  },
  {
    number: 16,
    section: 'D',
    kind: 'single',
    field: 'q16',
    text: 'Apakah kamu pernah menerima Tablet Tambah Darah (TTD) dari sekolah atau fasilitas kesehatan?',
    required: true,
    options: [
      { value: 'ya', label: 'Ya' },
      { value: 'tidak', label: 'Tidak' },
      { value: 'tidak_ingat', label: 'Tidak ingat' },
    ],
  },
  {
    number: 17,
    section: 'D',
    kind: 'single',
    field: 'q17',
    text: 'Jika pernah menerima TTD, seberapa sering kamu meminumnya sesuai anjuran yang diberikan?',
    required: true,
    options: [
      { value: 'selalu_rutin', label: 'Selalu/rutin' },
      { value: 'kadang_kadang', label: 'Kadang-kadang' },
      { value: 'tidak_pernah_diminum', label: 'Tidak pernah diminum' },
      {
        value: 'belum_pernah_menerima',
        label: 'Belum pernah menerima TTD',
      },
    ],
  },
  {
    number: 18,
    section: 'E',
    kind: 'single',
    field: 'q18',
    text: 'Apakah kamu pernah menjalani pemeriksaan hemoglobin (Hb)?',
    required: true,
    options: [
      { value: 'ya', label: 'Ya' },
      { value: 'tidak', label: 'Tidak' },
      { value: 'tidak_ingat', label: 'Tidak ingat' },
    ],
  },
  {
    number: 19,
    section: 'E',
    kind: 'hb',
    field: 'q19',
    text: 'Jika pernah, tuliskan hasil Hb dan tanggal pemeriksaan (bila diketahui):',
    required: false,
    helper:
      'Boleh diisi sebagian, misalnya hanya hasil Hb atau hanya tanggal. Tidak ada isian yang dihapus otomatis.',
  },
  {
    number: 20,
    section: 'E',
    kind: 'measurements',
    field: 'q20',
    text: 'Data pengukuran oleh petugas (jika tersedia):',
    required: false,
    helper: 'Boleh diisi sebagian sesuai data yang tersedia.',
  },
]

export function createEmptyAnswers(): QuestionnaireAnswers {
  return {
    q1: null,
    q2: null,
    q3: null,
    q4: null,
    q5: null,
    q6: null,
    q7: null,
    q8: null,
    q9: null,
    q10: null,
    q11: null,
    q12: null,
    q13: null,
    q14: null,
    q15: null,
    q16: null,
    q17: null,
    q18: null,
    q19: { hb: null, examinationDate: '' },
    q20: { weightKg: null, heightCm: null, lilaCm: null },
  }
}

export function getQuestion(number: QuestionNumber) {
  return QUESTIONNAIRE_QUESTIONS.find((question) => question.number === number)
}

export function getSection(sectionId: SectionId) {
  return QUESTION_SECTIONS.find((section) => section.id === sectionId)
}

export function getConsistencyNotice(answers: QuestionnaireAnswers): string | null {
  if (answers.q2 === 'ya' && answers.q3 === 'belum_menstruasi') {
    return 'Q2 menjawab "Ya", sedangkan Q3 memilih "Belum menstruasi". Periksa kembali kedua jawaban; tidak ada jawaban yang diubah otomatis.'
  }

  if (answers.q2 === 'belum' && typeof answers.q3 === 'number') {
    return 'Q2 menjawab "Belum", sedangkan Q3 berisi usia pertama menstruasi. Periksa kembali kedua jawaban; tidak ada jawaban yang diubah otomatis.'
  }

  return null
}

function formatNumber(value: number): string {
  return String(value).replace('.', ',')
}

function formatDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00Z`)

  if (Number.isNaN(parsed.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed)
}

function formatSingleAnswer(question: SingleQuestion, value: string | null) {
  if (!value) {
    return 'Tidak diisi'
  }

  return (
    question.options.find((option) => option.value === value)?.label ??
    'Tidak diisi'
  )
}

export const EMPTY_ANSWER_LABEL = 'Tidak diisi'

export function formatQuestionAnswer(
  question: QuestionnaireQuestion,
  answers: QuestionnaireAnswers,
): string {
  switch (question.kind) {
    case 'single':
      return formatSingleAnswer(question, answers[question.field])
    case 'age':
      return answers.q1 === null ? EMPTY_ANSWER_LABEL : `${answers.q1} tahun`
    case 'firstMenstruation':
      if (answers.q3 === 'belum_menstruasi') return 'Belum menstruasi'
      return answers.q3 === null ? EMPTY_ANSWER_LABEL : `${answers.q3} tahun`
    case 'hb': {
      const { hb, examinationDate } = answers.q19

      if (hb === null && !examinationDate) {
        return EMPTY_ANSWER_LABEL
      }

      const hbLabel =
        hb === null ? 'Hasil Hb: Tidak diisi' : `Hasil Hb: ${formatNumber(hb)} g/dL`
      const dateLabel = examinationDate
        ? `Tanggal pemeriksaan: ${formatDate(examinationDate)}`
        : 'Tanggal pemeriksaan: Tidak diisi'

      return `${hbLabel}; ${dateLabel}`
    }
    case 'measurements': {
      const { weightKg, heightCm, lilaCm } = answers.q20

      if (weightKg === null && heightCm === null && lilaCm === null) {
        return EMPTY_ANSWER_LABEL
      }

      const measurements = [
        ['Berat badan', weightKg, 'kg'],
        ['Tinggi badan', heightCm, 'cm'],
        ['LILA', lilaCm, 'cm'],
      ] as const

      return measurements
        .map(([label, value, unit]) =>
          value === null
            ? `${label}: Tidak diisi`
            : `${label}: ${formatNumber(value)} ${unit}`,
        )
        .join('; ')
    }
  }
}

// ============================================================
// Kontrak data terpusat (frontend + backend / Cloudflare Functions)
// ============================================================

export { QUESTIONNAIRE_VERSION } from './version'

export const QUESTIONNAIRE_CODE = 'SIRANI'

// shortcut: only for reading historical sessions; new submissions use RULESET_VERSION from ./version.
export const RULESET_VERSION_PENDING = '0.0-pending'

export const REQUIRED_MESSAGE = 'Yuk, isi pertanyaan ini terlebih dahulu.'
export const INVALID_OPTION_MESSAGE = 'Pilihan jawaban tidak valid.'

export interface QuestionnaireSubmission {
  q1: number | null
  q2: MenstruationAnswer | null
  q3: number | 'belum_menstruasi' | null
  q4: SymptomFrequency | null
  q5: SymptomFrequency | null
  q6: SymptomFrequency | null
  q7: SymptomFrequency | null
  q8: FoodFrequency | null
  q9: FoodFrequency | null
  q10: FoodFrequency | null
  q11: SymptomFrequency | null
  q12: YesNoAnswer | null
  q13: SymptomFrequency | null
  q14: MenstrualAnswer | null
  q15: MenstrualAnswer | null
  q16: TtdReceivedAnswer | null
  q17: TtdFrequencyAnswer | null
  q18: HbCheckAnswer | null
  q19: {
    hb_g_dl: number | null
    examination_date: string | null
  }
  q20: {
    weight_kg: number | null
    height_cm: number | null
    muac_cm: number | null
  }
}

export type SubmissionErrorKey =
  | 'q1'
  | 'q2'
  | 'q3'
  | 'q4'
  | 'q5'
  | 'q6'
  | 'q7'
  | 'q8'
  | 'q9'
  | 'q10'
  | 'q11'
  | 'q12'
  | 'q13'
  | 'q14'
  | 'q15'
  | 'q16'
  | 'q17'
  | 'q18'
  | 'q19Hb'
  | 'q19Date'
  | 'q20Weight'
  | 'q20Height'
  | 'q20Lila'

export interface SubmissionValidationResult {
  valid: boolean
  errors: Partial<Record<SubmissionErrorKey, string>>
  unknownKeys: string[]
}

export interface ScreeningAnswerRow {
  question_number: number
  sub_field: string
  answer_code: string | null
  answer_text: string | null
  numeric_value: number | null
  unit: string | null
}

export function isValidDateInput(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(Date.UTC(year, month - 1, day))

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isPositiveInteger(value: unknown): value is number {
  return isPositiveNumber(value) && Number.isInteger(value)
}

function isValidCode(value: unknown, codes: readonly string[]): value is string {
  return typeof value === 'string' && (codes as readonly string[]).includes(value)
}

export function normalizeAnswersToSubmission(
  answers: QuestionnaireAnswers,
): QuestionnaireSubmission {
  return {
    q1: answers.q1,
    q2: answers.q2,
    q3: answers.q3,
    q4: answers.q4,
    q5: answers.q5,
    q6: answers.q6,
    q7: answers.q7,
    q8: answers.q8,
    q9: answers.q9,
    q10: answers.q10,
    q11: answers.q11,
    q12: answers.q12,
    q13: answers.q13,
    q14: answers.q14,
    q15: answers.q15,
    q16: answers.q16,
    q17: answers.q17,
    q18: answers.q18,
    q19: {
      hb_g_dl: answers.q19.hb,
      examination_date: answers.q19.examinationDate || null,
    },
    q20: {
      weight_kg: answers.q20.weightKg,
      height_cm: answers.q20.heightCm,
      muac_cm: answers.q20.lilaCm,
    },
  }
}

const SINGLE_QUESTION_CODES: Record<
  number,
  readonly string[]
> = {
  2: ['ya', 'belum'],
  4: ['tidak_pernah', 'kadang_kadang', 'sering'],
  5: ['tidak_pernah', 'kadang_kadang', 'sering'],
  6: ['tidak_pernah', 'kadang_kadang', 'sering'],
  7: ['tidak_pernah', 'kadang_kadang', 'sering'],
  8: ['setiap_hari', 'tiga_enam_kali', 'satu_dua_kali', 'jarang_tidak_pernah'],
  9: ['setiap_hari', 'tiga_enam_kali', 'satu_dua_kali', 'jarang_tidak_pernah'],
  10: ['setiap_hari', 'tiga_enam_kali', 'satu_dua_kali', 'jarang_tidak_pernah'],
  11: ['tidak_pernah', 'kadang_kadang', 'sering'],
  12: ['ya', 'tidak'],
  13: ['tidak_pernah', 'kadang_kadang', 'sering'],
  14: ['ya', 'tidak', 'tidak_tahu', 'belum_menstruasi'],
  15: ['ya', 'tidak', 'tidak_tahu', 'belum_menstruasi'],
  16: ['ya', 'tidak', 'tidak_ingat'],
  17: [
    'selalu_rutin',
    'kadang_kadang',
    'tidak_pernah_diminum',
    'belum_pernah_menerima',
  ],
  18: ['ya', 'tidak', 'tidak_ingat'],
}

export function validateSubmission(
  input: unknown,
): SubmissionValidationResult {
  if (!isRecord(input)) {
    return {
      valid: false,
      errors: { q1: REQUIRED_MESSAGE },
      unknownKeys: [],
    }
  }

  const errors: Partial<Record<SubmissionErrorKey, string>> = {}
  const unknownKeys: string[] = []

  const allowedKeys = new Set([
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
    'q19',
    'q20',
  ])

  for (const key of Object.keys(input)) {
    if (!allowedKeys.has(key)) unknownKeys.push(key)
  }

  if (input.q1 === undefined || input.q1 === null) {
    errors.q1 = REQUIRED_MESSAGE
  } else if (!isPositiveInteger(input.q1) || input.q1 > 10000) {
    errors.q1 = 'Masukkan usia dalam bilangan bulat.'
  }

  const validateCode = (
    key: SubmissionErrorKey,
    value: unknown,
    codes: readonly string[],
  ) => {
    if (value === undefined || value === null || value === '') {
      errors[key] = REQUIRED_MESSAGE
    } else if (!isValidCode(value, codes)) {
      errors[key] = INVALID_OPTION_MESSAGE
    }
  }

  validateCode('q2', input.q2, SINGLE_QUESTION_CODES[2] ?? [])
  validateCode('q4', input.q4, SINGLE_QUESTION_CODES[4] ?? [])
  validateCode('q5', input.q5, SINGLE_QUESTION_CODES[5] ?? [])
  validateCode('q6', input.q6, SINGLE_QUESTION_CODES[6] ?? [])
  validateCode('q7', input.q7, SINGLE_QUESTION_CODES[7] ?? [])
  validateCode('q8', input.q8, SINGLE_QUESTION_CODES[8] ?? [])
  validateCode('q9', input.q9, SINGLE_QUESTION_CODES[9] ?? [])
  validateCode('q10', input.q10, SINGLE_QUESTION_CODES[10] ?? [])
  validateCode('q11', input.q11, SINGLE_QUESTION_CODES[11] ?? [])
  validateCode('q12', input.q12, SINGLE_QUESTION_CODES[12] ?? [])
  validateCode('q13', input.q13, SINGLE_QUESTION_CODES[13] ?? [])
  validateCode('q14', input.q14, SINGLE_QUESTION_CODES[14] ?? [])
  validateCode('q15', input.q15, SINGLE_QUESTION_CODES[15] ?? [])
  validateCode('q16', input.q16, SINGLE_QUESTION_CODES[16] ?? [])
  validateCode('q17', input.q17, SINGLE_QUESTION_CODES[17] ?? [])
  validateCode('q18', input.q18, SINGLE_QUESTION_CODES[18] ?? [])

  if (input.q3 === undefined || input.q3 === null) {
    errors.q3 = REQUIRED_MESSAGE
  } else if (input.q3 === 'belum_menstruasi') {
    // ok
  } else if (
    !isPositiveInteger(input.q3) ||
    (input.q3 as number) > 10000
  ) {
    errors.q3 = 'Masukkan usia pertama menstruasi dalam bilangan bulat.'
  }

  if (input.q19 !== undefined && input.q19 !== null) {
    if (!isRecord(input.q19)) {
      errors.q19Hb = 'Masukkan hasil Hb yang valid.'
    } else {
      for (const key of Object.keys(input.q19)) {
        if (key !== 'hb_g_dl' && key !== 'examination_date') {
          unknownKeys.push(`q19.${key}`)
        }
      }

      if (
        input.q19.hb_g_dl !== undefined &&
        input.q19.hb_g_dl !== null &&
        (!isPositiveNumber(input.q19.hb_g_dl) || input.q19.hb_g_dl > 10000)
      ) {
        errors.q19Hb = 'Masukkan hasil Hb yang valid.'
      }

      if (
        input.q19.examination_date !== undefined &&
        input.q19.examination_date !== null &&
        input.q19.examination_date !== ''
      ) {
        if (
          typeof input.q19.examination_date !== 'string' ||
          !isValidDateInput(input.q19.examination_date)
        ) {
          errors.q19Date = 'Masukkan tanggal pemeriksaan yang valid.'
        }
      }
    }
  }

  if (input.q20 !== undefined && input.q20 !== null) {
    if (!isRecord(input.q20)) {
      errors.q20Weight = 'Masukkan berat badan yang valid.'
    } else {
      for (const key of Object.keys(input.q20)) {
        if (key !== 'weight_kg' && key !== 'height_cm' && key !== 'muac_cm') {
          unknownKeys.push(`q20.${key}`)
        }
      }

      const numericFields: Array<
        [SubmissionErrorKey, string, string]
      > = [
        ['q20Weight', 'weight_kg', 'Masukkan berat badan yang valid.'],
        ['q20Height', 'height_cm', 'Masukkan tinggi badan yang valid.'],
        ['q20Lila', 'muac_cm', 'Masukkan lingkar lengan atas yang valid.'],
      ]

      for (const [key, field, message] of numericFields) {
        const value = input.q20[field]
        if (value !== undefined && value !== null && (!isPositiveNumber(value) || value > 10000)) {
          errors[key] = message
        }
      }
    }
  }

  const hasErrors = Object.keys(errors).length > 0

  return {
    valid: !hasErrors && unknownKeys.length === 0,
    errors,
    unknownKeys,
  }
}

function singleAnswerLabel(number: number, code: string): string {
  const question = getQuestion(number as QuestionNumber)
  if (question?.kind === 'single') {
    return question.options.find((option) => option.value === code)?.label ?? code
  }
  return code
}

export function submissionToAnswerRows(
  submission: QuestionnaireSubmission,
): ScreeningAnswerRow[] {
  const rows: ScreeningAnswerRow[] = []

  const add = (row: ScreeningAnswerRow) => {
    rows.push(row)
  }

  if (submission.q1 !== null) {
    add({
      question_number: 1,
      sub_field: '',
      answer_code: null,
      answer_text: null,
      numeric_value: submission.q1,
      unit: 'tahun',
    })
  }

  const addSingle = (number: number, code: string | null) => {
    if (code === null) return
    add({
      question_number: number,
      sub_field: '',
      answer_code: code,
      answer_text: singleAnswerLabel(number, code),
      numeric_value: null,
      unit: null,
    })
  }

  addSingle(2, submission.q2)
  addSingle(4, submission.q4)
  addSingle(5, submission.q5)
  addSingle(6, submission.q6)
  addSingle(7, submission.q7)
  addSingle(8, submission.q8)
  addSingle(9, submission.q9)
  addSingle(10, submission.q10)
  addSingle(11, submission.q11)
  addSingle(12, submission.q12)
  addSingle(13, submission.q13)
  addSingle(14, submission.q14)
  addSingle(15, submission.q15)
  addSingle(16, submission.q16)
  addSingle(17, submission.q17)
  addSingle(18, submission.q18)

  if (submission.q3 !== null) {
    if (submission.q3 === 'belum_menstruasi') {
      add({
        question_number: 3,
        sub_field: '',
        answer_code: 'belum_menstruasi',
        answer_text: 'Belum menstruasi',
        numeric_value: null,
        unit: null,
      })
    } else {
      add({
        question_number: 3,
        sub_field: '',
        answer_code: 'first_menstruation_age',
        answer_text: null,
        numeric_value: submission.q3,
        unit: 'tahun',
      })
    }
  }

  if (submission.q19?.hb_g_dl !== null && submission.q19.hb_g_dl !== undefined) {
    add({
      question_number: 19,
      sub_field: 'hb_value_g_dl',
      answer_code: null,
      answer_text: null,
      numeric_value: submission.q19.hb_g_dl,
      unit: 'g/dL',
    })
  }

  if (
    submission.q19?.examination_date !== null &&
    submission.q19.examination_date !== undefined
  ) {
    add({
      question_number: 19,
      sub_field: 'hb_test_date',
      answer_code: null,
      answer_text: submission.q19.examination_date,
      numeric_value: null,
      unit: null,
    })
  }

  const addMeasurement = (
    field: 'weight_kg' | 'height_cm' | 'muac_cm',
    unit: 'kg' | 'cm',
  ) => {
    const value = submission.q20?.[field]
    if (value !== null && value !== undefined) {
      add({
        question_number: 20,
        sub_field: field,
        answer_code: null,
        answer_text: null,
        numeric_value: value,
        unit,
      })
    }
  }

  addMeasurement('weight_kg', 'kg')
  addMeasurement('height_cm', 'cm')
  addMeasurement('muac_cm', 'cm')

  return rows
}

export function answersFromRows(
  rows: readonly ScreeningAnswerRow[],
): QuestionnaireAnswers {
  const answers = createEmptyAnswers()

  for (const row of rows) {
    switch (row.question_number) {
      case 1:
        answers.q1 = row.numeric_value
        break
      case 2:
        if (row.answer_code === 'ya' || row.answer_code === 'belum') {
          answers.q2 = row.answer_code
        }
        break
      case 3:
        if (row.answer_code === 'belum_menstruasi') {
          answers.q3 = 'belum_menstruasi'
        } else if (row.numeric_value !== null) {
          answers.q3 = row.numeric_value
        }
        break
      case 4:
        answers.q4 = row.answer_code as SymptomFrequency | null
        break
      case 5:
        answers.q5 = row.answer_code as SymptomFrequency | null
        break
      case 6:
        answers.q6 = row.answer_code as SymptomFrequency | null
        break
      case 7:
        answers.q7 = row.answer_code as SymptomFrequency | null
        break
      case 8:
        answers.q8 = row.answer_code as FoodFrequency | null
        break
      case 9:
        answers.q9 = row.answer_code as FoodFrequency | null
        break
      case 10:
        answers.q10 = row.answer_code as FoodFrequency | null
        break
      case 11:
        answers.q11 = row.answer_code as SymptomFrequency | null
        break
      case 12:
        answers.q12 = row.answer_code as YesNoAnswer | null
        break
      case 13:
        answers.q13 = row.answer_code as SymptomFrequency | null
        break
      case 14:
        answers.q14 = row.answer_code as MenstrualAnswer | null
        break
      case 15:
        answers.q15 = row.answer_code as MenstrualAnswer | null
        break
      case 16:
        answers.q16 = row.answer_code as TtdReceivedAnswer | null
        break
      case 17:
        answers.q17 = row.answer_code as TtdFrequencyAnswer | null
        break
      case 18:
        answers.q18 = row.answer_code as HbCheckAnswer | null
        break
      case 19:
        if (row.sub_field === 'hb_value_g_dl') {
          answers.q19.hb = row.numeric_value
        } else if (row.sub_field === 'hb_test_date') {
          answers.q19.examinationDate = row.answer_text ?? ''
        }
        break
      case 20:
        if (row.sub_field === 'weight_kg') {
          answers.q20.weightKg = row.numeric_value
        } else if (row.sub_field === 'height_cm') {
          answers.q20.heightCm = row.numeric_value
        } else if (row.sub_field === 'muac_cm') {
          answers.q20.lilaCm = row.numeric_value
        }
        break
      default:
        break
    }
  }

  return answers
}
