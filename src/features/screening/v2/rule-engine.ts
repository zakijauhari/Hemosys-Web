// Rule Engine SIRANI v2 — berbasis 8 kategori matriks "Skrining Anemia.pdf" §5.
// Mengidentifikasi "faktor yang perlu diperhatikan" + edukasi/anjuran + evidence.
// Bukan diagnosis, bukan skor, bukan kategori risiko.
//
// Pemetaan jawaban -> kategori hanya memakai hubungan yang didukung dokumen
// (redaksi pertanyaan/opsi/kelompok + matriks). Yang ambigu ditandai
// `pending_clarification` dan TIDAK diaktifkan.
import {
  SCREENING_V2_QUESTION_BY_ID,
  SCREENING_V2_NO_ANSWER,
  type ScreeningV2GroupId,
} from './questionnaire'
import {
  SCREENING_V2_CONTRACT_VERSION,
  type ScreeningV2Evidence,
  type ScreeningV2Factor,
  type ScreeningV2Result,
} from './result-contract'

export type ScreeningV2Answer = string | number | undefined

export type TriggerStatus = 'supported' | 'pending_clarification'

export interface ScreeningV2Trigger {
  question_id: string
  allowed_answers: readonly string[]
  status: TriggerStatus
  rationale: string
}

export interface ScreeningV2Category {
  factor_id: string
  label: string
  indicator_group: ScreeningV2GroupId
  education: readonly string[]
  follow_up: readonly string[]
  triggers: readonly ScreeningV2Trigger[]
}

const S = 'supported' as const
const P = 'pending_clarification' as const

// Delapan kategori persis seperti matriks PDF §5.
export const FACTOR_RULES: readonly ScreeningV2Category[] = [
  {
    factor_id: 'low_iron_intake_variety',
    label: 'Asupan zat besi kurang/pola makan tidak beragam',
    indicator_group: 'nutrition',
    education: [
      'Edukasi sumber zat besi hewani dan nabati serta pola makan beragam; tambahkan sumber vitamin C.',
    ],
    follow_up: [],
    triggers: [
      {
        question_id: 'q01_animal_iron_frequency',
        allowed_answers: ['Tidak pernah'],
        status: S,
        rationale: 'Tidak pernah mengonsumsi lauk sumber zat besi (Q1).',
      },
      {
        question_id: 'q01_animal_iron_frequency',
        allowed_answers: ['1–2 hari'],
        status: P,
        rationale: 'Ambang frekuensi 1–2 hari/tidak dinyatakan di PDF.',
      },
      {
        question_id: 'q02_plant_iron_frequency',
        allowed_answers: ['Tidak pernah'],
        status: S,
        rationale: 'Tidak pernah mengonsumsi sumber nabati (Q2).',
      },
      {
        question_id: 'q02_plant_iron_frequency',
        allowed_answers: ['1–2 hari'],
        status: P,
        rationale: 'Ambang frekuensi 1–2 hari/tidak dinyatakan di PDF.',
      },
      {
        question_id: 'q03_vitamin_c_frequency',
        allowed_answers: ['Tidak pernah'],
        status: S,
        rationale: 'Tidak pernah mengonsumsi sumber vitamin C (Q3).',
      },
      {
        question_id: 'q03_vitamin_c_frequency',
        allowed_answers: ['Jarang'],
        status: P,
        rationale: 'Ambang "Jarang" tidak dinyatakan di PDF.',
      },
      {
        question_id: 'q04_skip_meals',
        allowed_answers: ['Sering'],
        status: P,
        rationale: 'Melewatkan makan tidak disebut eksplisit pada kategori matriks.',
      },
    ],
  },
  {
    factor_id: 'tea_coffee_near_meals',
    label: 'Sering minum teh/kopi berdekatan dengan makan',
    indicator_group: 'nutrition',
    education: [
      'Edukasi untuk tidak mengonsumsi teh/kopi bersamaan dengan waktu makan sumber zat besi.',
    ],
    follow_up: [],
    triggers: [
      {
        question_id: 'q06_tea_coffee_near_meals',
        allowed_answers: ['Sering'],
        status: S,
        rationale: 'Q6 "Sering" bersesuaian dengan "sering minum teh/kopi".',
      },
      {
        question_id: 'q06_tea_coffee_near_meals',
        allowed_answers: ['Kadang-kadang'],
        status: P,
        rationale: 'Apakah "Kadang-kadang" termasuk "sering" belum jelas.',
      },
    ],
  },
  {
    factor_id: 'irregular_ttd',
    label: 'Tidak rutin konsumsi TTD',
    indicator_group: 'ttd',
    education: [],
    follow_up: [
      'Arahkan memperoleh informasi TTD dari sekolah/puskesmas dan mengikuti program serta petunjuk tenaga kesehatan.',
    ],
    triggers: [
      {
        question_id: 'q07_received_ttd',
        allowed_answers: ['Tidak'],
        status: S,
        rationale: 'Tidak pernah menerima TTD (Q7).',
      },
      {
        question_id: 'q08_ttd_schedule_adherence',
        allowed_answers: ['Kadang-kadang', 'Tidak pernah'],
        status: S,
        rationale: 'Q8 menunjukkan konsumsi tidak rutin.',
      },
      {
        question_id: 'q08_ttd_schedule_adherence',
        allowed_answers: ['Sering'],
        status: P,
        rationale: 'Apakah "Sering" (bukan "Selalu") termasuk tidak rutin belum jelas.',
      },
      {
        question_id: 'q07_received_ttd',
        allowed_answers: ['Tidak ingat'],
        status: P,
        rationale: '"Tidak ingat" bukan bukti tidak rutin.',
      },
    ],
  },
  {
    factor_id: 'menstruation_concerning',
    label:
      'Menstruasi lebih dari 7 hari, sangat banyak, atau mengganggu aktivitas',
    indicator_group: 'menstruation',
    education: [],
    follow_up: [
      'Anjurkan konsultasi ke puskesmas/bidan/dokter untuk penilaian lebih lanjut; jangan menyimpulkan anemia hanya dari menstruasi.',
    ],
    triggers: [
      {
        question_id: 'q15_menstruation_duration',
        allowed_answers: ['Lebih dari 7 hari'],
        status: S,
        rationale: 'Q15 "Lebih dari 7 hari" persis kategori matriks.',
      },
      {
        question_id: 'q16_menstrual_flow_amount',
        allowed_answers: ['Sangat banyak'],
        status: S,
        rationale: 'Q16 "Sangat banyak" persis kategori matriks.',
      },
      {
        question_id: 'q16_menstrual_flow_amount',
        allowed_answers: ['Banyak'],
        status: P,
        rationale: 'Apakah "Banyak" termasuk "sangat banyak" belum jelas.',
      },
      {
        question_id: 'q18_menstrual_complaints',
        allowed_answers: ['Ya, ringan', 'Ya, sedang', 'Ya, berat'],
        status: S,
        rationale: 'Q18 menanyakan keluhan yang mengganggu aktivitas.',
      },
      {
        question_id: 'q17_heavy_menstrual_practical',
        allowed_answers: ['Sering'],
        status: P,
        rationale:
          'Q17 (ganti pembalut 1–2 jam/kebocoran/gumpalan) tidak disebut eksplisit di matriks.',
      },
    ],
  },
  {
    factor_id: 'strict_diet',
    label: 'Diet ketat/pembatasan makan berkepanjangan',
    indicator_group: 'lifestyle',
    education: [
      'Edukasi pola makan seimbang dan pentingnya asupan zat gizi; arahkan konsultasi bila pembatasan makan ekstrem.',
    ],
    follow_up: [],
    triggers: [
      {
        question_id: 'q19_strict_diet_history',
        allowed_answers: ['Ya, masih'],
        status: S,
        rationale: 'Q19 "Ya, masih" bersesuaian dengan diet ketat/pembatasan makan.',
      },
      {
        question_id: 'q19_strict_diet_history',
        allowed_answers: ['Pernah, tetapi sudah tidak'],
        status: P,
        rationale: 'Status "pernah tetapi sudah tidak" apakah masih relevan belum jelas.',
      },
      {
        question_id: 'q05_weight_diet',
        allowed_answers: ['Ya, rutin'],
        status: P,
        rationale: 'Q5 (diet menurunkan berat badan) tidak eksplisit "diet ketat".',
      },
    ],
  },
  {
    factor_id: 'medical_history_concern',
    label:
      'Riwayat penyakit menahun, perdarahan, anemia/kelainan darah, atau riwayat talasemia keluarga',
    indicator_group: 'medical_history',
    education: [],
    follow_up: [
      'Sarankan menyampaikan riwayat tersebut kepada tenaga kesehatan untuk penilaian dan pemeriksaan sesuai kebutuhan.',
    ],
    triggers: [
      {
        question_id: 'q22_chronic_infection',
        allowed_answers: ['Ya'],
        status: S,
        rationale: 'Q22 penyakit/infeksi menahun (Ya).',
      },
      {
        question_id: 'q23_diagnosed_anemia_blood',
        allowed_answers: ['Anemia', 'Talasemia atau kelainan darah lain'],
        status: S,
        rationale: 'Q23 riwayat diagnosis anemia/kelainan darah.',
      },
      {
        question_id: 'q24_family_thalassemia',
        allowed_answers: ['Ya'],
        status: S,
        rationale: 'Q24 riwayat talasemia keluarga (Ya).',
      },
      {
        question_id: 'q25_nongynecologic_bleeding',
        allowed_answers: ['Ya'],
        status: S,
        rationale: 'Q25 riwayat perdarahan selain menstruasi (Ya).',
      },
      {
        question_id: 'q22_chronic_infection',
        allowed_answers: ['Tidak tahu'],
        status: P,
        rationale: '"Tidak tahu" bukan bukti riwayat penyakit.',
      },
      {
        question_id: 'q25_nongynecologic_bleeding',
        allowed_answers: ['Tidak tahu'],
        status: P,
        rationale: '"Tidak tahu" bukan bukti perdarahan.',
      },
    ],
  },
  {
    factor_id: 'symptoms_concerning',
    label:
      'Keluhan sering lelah, lemas, pusing, sakit kepala, berdebar, atau sesak saat aktivitas',
    indicator_group: 'symptoms',
    education: [],
    follow_up: [
      'Sarankan pemeriksaan Hb dan konsultasi, terutama bila keluhan menetap/berulang. Gejala tidak spesifik untuk anemia.',
    ],
    triggers: [
      {
        question_id: 'q26_fatigue_weeks',
        allowed_answers: ['Sering', 'Hampir setiap hari'],
        status: S,
        rationale: 'Q26 lelah/lemas/lesu sesuai kategori; "Sering"+ = keluhan sering.',
      },
      {
        question_id: 'q27_dizziness_headache',
        allowed_answers: ['Sering', 'Hampir setiap hari'],
        status: S,
        rationale: 'Q27 pusing/sakit kepala sesuai kategori.',
      },
      {
        question_id: 'q29_palpitations_dyspnea',
        allowed_answers: ['Sering', 'Hampir setiap hari'],
        status: S,
        rationale: 'Q29 berdebar/sesak saat aktivitas sesuai kategori.',
      },
      {
        question_id: 'q28_sleepy_concentration',
        allowed_answers: ['Sering', 'Hampir setiap hari'],
        status: P,
        rationale:
          'Q28 (mengantuk/sulit konsentrasi) ada di indikator §3 tetapi tidak di baris matriks §5.',
      },
    ],
  },
  {
    factor_id: 'observed_pallor',
    label: 'Tampak pucat',
    indicator_group: 'symptoms',
    education: [],
    follow_up: [
      'Sarankan penilaian langsung oleh tenaga kesehatan dan pemeriksaan Hb; pengamatan visual tidak cukup untuk diagnosis.',
    ],
    triggers: [
      {
        question_id: 'q30_observed_pallor',
        allowed_answers: ['Ya'],
        status: S,
        rationale: 'Q30 tampak pucat (Ya).',
      },
      {
        question_id: 'q30_observed_pallor',
        allowed_answers: ['Tidak yakin'],
        status: P,
        rationale: '"Tidak yakin" bukan bukti pucat.',
      },
    ],
  },
]

export const STANDARD_NOTES: readonly string[] = [
  'Hasil ini bukan diagnosis dan tidak memastikan Anda anemia atau bebas anemia.',
  'Berdasarkan jawaban yang diberikan, faktor yang perlu diperhatikan di atas tidak boleh dianggap diagnosis anemia.',
  'Status anemia hanya dapat ditentukan melalui pemeriksaan Hb dan penilaian tenaga kesehatan.',
]

export const NEUTRAL_NOTE =
  'Berdasarkan jawaban yang diberikan, belum ada faktor tertentu yang dapat diidentifikasi.'

export function isNoAnswer(value: ScreeningV2Answer): boolean {
  return value === SCREENING_V2_NO_ANSWER
}

// Kosong/undefined BUKAN jawaban negatif; keduanya tidak dianggap sebagai bukti.
export function hasUsableAnswer(value: ScreeningV2Answer): boolean {
  if (value === undefined || value === null) return false
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0
  const trimmed = value.trim()
  return trimmed !== '' && !isNoAnswer(trimmed)
}

function answerString(value: ScreeningV2Answer): string | null {
  if (!hasUsableAnswer(value)) return null
  return typeof value === 'number' ? String(value) : (value as string).trim()
}

function evidenceFor(
  category: ScreeningV2Category,
  answers: Readonly<Record<string, ScreeningV2Answer>>,
): ScreeningV2Evidence[] {
  const evidence: ScreeningV2Evidence[] = []
  const seen = new Set<string>()
  for (const trigger of category.triggers) {
    if (trigger.status !== 'supported') continue
    const question = SCREENING_V2_QUESTION_BY_ID.get(trigger.question_id)
    if (!question) continue
    const value = answerString(answers[trigger.question_id])
    if (value === null) continue
    if (!trigger.allowed_answers.includes(value)) continue
    const key = trigger.question_id
    if (seen.has(key)) continue
    seen.add(key)
    evidence.push({
      question_id: question.id,
      question_number: question.number,
      answer: value,
    })
  }
  return evidence
}

export function evaluateScreeningV2(
  answers: Readonly<Record<string, ScreeningV2Answer>> = {},
): ScreeningV2Result {
  const factors: ScreeningV2Factor[] = []
  const education: string[] = []
  const followUp: string[] = []
  const evidence: ScreeningV2Evidence[] = []

  for (const category of FACTOR_RULES) {
    const categoryEvidence = evidenceFor(category, answers)
    if (categoryEvidence.length === 0) continue

    factors.push({
      factor_id: category.factor_id,
      label: category.label,
      indicator_group: category.indicator_group,
      source_question_ids: [...new Set(categoryEvidence.map((e) => e.question_id))],
      evidence: categoryEvidence,
      education: [...category.education],
      follow_up: [...category.follow_up],
      notes: [],
    })
    evidence.push(...categoryEvidence)
    for (const item of category.education) {
      if (!education.includes(item)) education.push(item)
    }
    for (const item of category.follow_up) {
      if (!followUp.includes(item)) followUp.push(item)
    }
  }

  const notes = [...STANDARD_NOTES]
  if (factors.length === 0) notes.unshift(NEUTRAL_NOTE)

  return {
    contract_version: SCREENING_V2_CONTRACT_VERSION,
    scope: 'in_scope',
    factors_to_consider: factors,
    education,
    follow_up: followUp,
    evidence,
    notes,
  }
}

export function supportedTriggers(
  category: ScreeningV2Category,
): readonly ScreeningV2Trigger[] {
  return category.triggers.filter((trigger) => trigger.status === 'supported')
}

export function pendingClarificationTriggers(): readonly ScreeningV2Trigger[] {
  return FACTOR_RULES.flatMap((category) =>
    category.triggers.filter((trigger) => trigger.status === 'pending_clarification'),
  )
}