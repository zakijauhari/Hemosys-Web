import { educationArticles } from '../../../../src/features/education/content'
import type {
  ConsistencyWarning,
  InScopeHbAssessment,
  InScopeScreeningResult,
  ScreeningFinding,
  ScreeningResult,
} from '../../../../src/features/screening/rule-engine'
import { REQUIRED_DISCLAIMER } from './output'

export const DETERMINISTIC_EDUCATION_SLUGS: readonly string[] =
  educationArticles.map((article) => article.slug)

// ID dari docs/SCREENING_RECOMMENDATION_CATALOG.md. Teks final tetap
// IMPLEMENTATION_LIMITED dan menunggu tinjauan klinis.
export const DETERMINISTIC_NEXT_STEP_IDS = [
  'REC-GEN-001',
  'REC-GEN-002',
  'REC-GEN-003',
  'REC-DIET-001',
  'REC-DIET-002',
  'REC-TTD-001',
  'REC-TTD-002',
  'REC-HB-001',
  'REC-HB-002',
  'REC-CARE-001',
  'REC-CARE-002',
  'REC-CARE-003',
  'REC-CARE-004',
] as const

export type DeterministicNextStepId =
  (typeof DETERMINISTIC_NEXT_STEP_IDS)[number]

export interface DeterministicExplainedFinding {
  finding_code: string
  explanation: string
}

export interface DeterministicExplanation {
  summary: string
  findings_explained: DeterministicExplainedFinding[]
  education_links: string[]
  next_steps: string[]
  consistency_notes: string[]
  disclaimer: string
  explanation_source: 'deterministic'
}

const GENERIC_FINDING =
  'Temuan ini belum memiliki template penjelasan pada versi ini. Tanyakan kepada tenaga kesehatan tanpa menebak makna klinisnya.'

const FINDING_EXPLANATIONS: Record<ScreeningFinding, string> = {
  reported_symptom_cluster:
    'Kamu melaporkan beberapa keluhan yang sering muncul, seperti cepat lelah, lemas, atau pusing. Keluhan ini tidak spesifik dan tidak cukup untuk memastikan anemia.',
  reported_frequent_fatigue:
    'Kamu melaporkan sering merasa cepat lelah. Keluhan ini tidak spesifik dan tidak cukup untuk memastikan anemia.',
  reported_frequent_low_energy:
    'Kamu melaporkan sering merasa lemas atau kurang bertenaga. Keluhan ini tidak spesifik dan tidak cukup untuk memastikan anemia.',
  reported_frequent_dizziness_or_headache:
    'Kamu melaporkan sering merasa pusing atau sakit kepala. Keluhan ini tidak spesifik dan tidak cukup untuk memastikan anemia.',
  reported_frequent_concentration_difficulty:
    'Kamu melaporkan sering sulit berkonsentrasi. Keluhan ini tidak spesifik dan tidak cukup untuk memastikan anemia.',
  lower_reported_animal_protein_frequency:
    'Frekuensi makan sumber protein hewani yang kamu laporkan masih rendah. Ini hanya gambaran pola makan, bukan bukti kekurangan zat besi atau anemia.',
  lower_reported_vegetable_or_fruit_frequency:
    'Frekuensi makan sayur atau buah yang kamu laporkan masih rendah. Ini hanya gambaran pola makan, bukan bukti kekurangan zat besi atau anemia.',
  reported_dietary_risk_pattern:
    'Pola makan yang kamu laporkan perlu diperhatikan, misalnya melewatkan makan utama atau membatasi makan. Ini bukan diagnosis dan bukan bukti anemia.',
  reported_frequent_tea_coffee_near_meals:
    'Kamu melaporkan sering minum teh atau kopi berdekatan dengan waktu makan. Kebiasaan ini dapat mengganggu penyerapan zat besi, tetapi bukan bukti anemia.',
  reported_irregular_menstruation:
    'Kamu melaporkan siklus menstruasi yang tidak teratur. Ini bukan diagnosis gangguan menstruasi dan tidak cukup untuk memastikan anemia.',
  reported_heavier_or_longer_menstruation:
    'Kamu melaporkan perdarahan menstruasi yang terasa lebih banyak atau berlangsung lebih lama. Ini bukan label diagnosis heavy menstrual bleeding; bicarakan dengan tenaga kesehatan bila mengganggu.',
  reported_never_received_ttd:
    'Kamu melaporkan belum pernah menerima Tablet Tambah Darah (TTD). Ini bukan bukti Hb rendah maupun Hb normal.',
  reported_ttd_adherence_gap:
    'Kamu melaporkan belum meminum TTD sesuai anjuran. Ini bukan bukti Hb normal atau anemia; tetap ikuti arahan petugas kesehatan.',
}

const WARNING_NOTES: Record<ConsistencyWarning, string> = {
  menstruation_consistency_warning:
    'Jawaban tentang menstruasi (Q2/Q3) saling bertentangan dan perlu diklarifikasi. Tidak ada jawaban yang diubah otomatis.',
  ttd_consistency_warning:
    'Jawaban tentang TTD (Q16/Q17) saling bertentangan dan perlu diklarifikasi. Tidak ada jawaban yang diubah otomatis.',
  hb_consistency_warning:
    'Jawaban tentang pemeriksaan Hb (Q18/Q19) saling bertentangan dan perlu diklarifikasi. Tidak ada jawaban yang diubah otomatis.',
}

const HB_SUMMARY: Record<InScopeHbAssessment, string> = {
  not_available:
    'Hasil Hb belum tersedia. Ini bukan berarti Hb normal; hasil tidak dapat dinilai.',
  invalid:
    'Nilai Hb yang dimasukkan tidak dapat dibaca dan tidak diinterpretasi. Ini bukan hasil Hb normal.',
  unverified:
    'Hasil Hb belum terkonfirmasi karena Q18 bukan "Ya". Nilai ini tidak dianggap normal.',
  at_or_above_reference:
    'Hasil Hb berada pada atau di atas ambang rujukan yang dipakai untuk skrining ini. Ini bukan kepastian bebas anemia.',
  below_reference_mild:
    'Hasil Hb berada di bawah ambang rujukan (kategori ringan secara deskriptif). Ini bukan diagnosis.',
  below_reference_moderate:
    'Hasil Hb berada di bawah ambang rujukan (kategori sedang secara deskriptif). Ini bukan diagnosis.',
  below_reference_severe:
    'Hasil Hb berada di bawah ambang rujukan (kategori berat secara deskriptif). Ini bukan kegawatdaruratan otomatis.',
}

const DIET_FINDINGS: readonly ScreeningFinding[] = [
  'lower_reported_animal_protein_frequency',
  'lower_reported_vegetable_or_fruit_frequency',
  'reported_dietary_risk_pattern',
  'reported_frequent_tea_coffee_near_meals',
]

const SYMPTOM_FINDINGS: readonly ScreeningFinding[] = [
  'reported_symptom_cluster',
  'reported_frequent_fatigue',
  'reported_frequent_low_energy',
  'reported_frequent_dizziness_or_headache',
  'reported_frequent_concentration_difficulty',
]

const MENSTRUATION_FINDINGS: readonly ScreeningFinding[] = [
  'reported_irregular_menstruation',
  'reported_heavier_or_longer_menstruation',
]

const TTD_FINDINGS: readonly ScreeningFinding[] = [
  'reported_never_received_ttd',
  'reported_ttd_adherence_gap',
]

function hasAny(
  findings: readonly ScreeningFinding[],
  candidates: readonly ScreeningFinding[],
): boolean {
  return findings.some((finding) => candidates.includes(finding))
}

function buildSummary(result: InScopeScreeningResult): string {
  const parts: string[] = []

  if (result.data_status === 'insufficient') {
    parts.push(
      'Sebagian data wajib belum lengkap, sehingga ringkasan ini terbatas dan belum dapat disimpulkan.',
    )
  } else if (result.data_status === 'contradictory_warning') {
    parts.push(
      'Ada jawaban yang saling bertentangan dan perlu diklarifikasi sebelum disimpulkan.',
    )
  }

  if (result.screening_summary === 'no_specific_findings') {
    parts.push(
      'Tidak ada temuan spesifik yang dilaporkan. Ini bukan berarti bebas anemia atau bebas risiko.',
    )
  } else if (result.screening_summary === 'findings_reported') {
    parts.push('Ada temuan yang dilaporkan dari jawaban atau hasil Hb.')
  } else {
    parts.push('Data belum lengkap, sehingga ringkasan skrining belum dapat disusun.')
  }

  parts.push(HB_SUMMARY[result.hb_assessment])
  parts.push(
    'Gejala anemia tidak spesifik dan tidak cukup untuk memastikan diagnosis.',
  )
  parts.push(
    'Data pengukuran tubuh tidak dipakai untuk menyimpulkan anemia.',
  )

  return parts.join(' ')
}

function collectEducationLinks(result: InScopeScreeningResult): string[] {
  const links = new Set<string>()
  if (hasAny(result.findings, SYMPTOM_FINDINGS)) links.add('mengenal-anemia')
  if (hasAny(result.findings, DIET_FINDINGS)) {
    links.add('makanan-sumber-zat-besi')
    links.add('gizi-seimbang-remaja')
  }
  if (hasAny(result.findings, MENSTRUATION_FINDINGS)) {
    links.add('menstruasi-kesehatan-remaja')
  }
  if (hasAny(result.findings, TTD_FINDINGS)) links.add('tablet-tambah-darah')
  if (
    result.hb_assessment === 'below_reference_mild' ||
    result.hb_assessment === 'below_reference_moderate' ||
    result.hb_assessment === 'below_reference_severe' ||
    result.hb_assessment === 'not_available' ||
    result.hb_assessment === 'invalid' ||
    result.hb_assessment === 'unverified'
  ) {
    links.add('mengenal-anemia')
  }
  return [...links].filter((slug) =>
    DETERMINISTIC_EDUCATION_SLUGS.includes(slug),
  )
}

function collectNextSteps(result: InScopeScreeningResult): string[] {
  const steps = new Set<DeterministicNextStepId>()
  steps.add('REC-GEN-001')

  if (result.data_status === 'insufficient') steps.add('REC-GEN-002')
  if (hasAny(result.findings, DIET_FINDINGS)) steps.add('REC-DIET-001')
  if (result.findings.includes('reported_dietary_risk_pattern')) {
    steps.add('REC-DIET-002')
  }
  if (result.findings.includes('reported_never_received_ttd')) {
    steps.add('REC-TTD-001')
  }
  if (result.findings.includes('reported_ttd_adherence_gap')) {
    steps.add('REC-TTD-002')
  }

  if (result.hb_assessment === 'not_available') steps.add('REC-HB-001')
  if (
    result.hb_assessment === 'invalid' ||
    result.hb_assessment === 'unverified'
  ) {
    steps.add('REC-HB-002')
  }

  if (result.follow_up === 'discuss_with_health_worker') {
    if (hasAny(result.findings, SYMPTOM_FINDINGS)) steps.add('REC-CARE-001')
    if (hasAny(result.findings, MENSTRUATION_FINDINGS)) steps.add('REC-CARE-002')
    if (
      result.hb_assessment === 'below_reference_mild' ||
      result.hb_assessment === 'below_reference_moderate' ||
      result.hb_assessment === 'below_reference_severe'
    ) {
      steps.add('REC-CARE-003')
    }
  }
  if (result.follow_up === 'clinical_assessment_recommended') {
    steps.add('REC-CARE-004')
  }

  return [...steps].slice(0, 10)
}

function outOfScopeExplanation(): DeterministicExplanation {
  return {
    summary:
      'Sesi ini berada di luar cakupan program skrining awal. HEMOSYS tidak menampilkan interpretasi Hb, temuan klinis, atau tindak lanjut klinis. Ini pesan administratif, bukan diagnosis.',
    findings_explained: [],
    education_links: [],
    next_steps: ['REC-GEN-003'],
    consistency_notes: [],
    disclaimer: REQUIRED_DISCLAIMER,
    explanation_source: 'deterministic',
  }
}

export function buildDeterministicExplanation(
  result: ScreeningResult,
): DeterministicExplanation {
  if (result.scope_status === 'out_of_scope') {
    return outOfScopeExplanation()
  }

  const findingsExplained = result.findings.map((finding) => ({
    finding_code: finding,
    explanation: FINDING_EXPLANATIONS[finding] ?? GENERIC_FINDING,
  }))

  return {
    summary: buildSummary(result),
    findings_explained: findingsExplained,
    education_links: collectEducationLinks(result),
    next_steps: collectNextSteps(result),
    consistency_notes: result.consistency_warnings.map(
      (warning) => WARNING_NOTES[warning],
    ),
    disclaimer: REQUIRED_DISCLAIMER,
    explanation_source: 'deterministic',
  }
}
