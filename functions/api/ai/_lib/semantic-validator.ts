import { REQUIRED_DISCLAIMER } from './output'
import type { AiExplanationOutput } from './types'
import type {
  InScopeHbAssessment,
  ScreeningFinding,
  ScreeningResult,
} from '../../../../src/features/screening/rule-engine'

export type SemanticViolationCode =
  | 'diagnosis'
  | 'certainty_anemia'
  | 'certainty_no_anemia'
  | 'hb_value_invented'
  | 'hb_missing_called_normal'
  | 'finding_added'
  | 'finding_missing'
  | 'finding_meaning_changed'
  | 'follow_up_changed'
  | 'dose'
  | 'schedule'
  | 'menstruation_diagnosed'
  | 'ttd_treatment_claim'
  | 'education_link_not_allowed'
  | 'next_step_not_allowed'
  | 'scary_language'
  | 'blaming_language'
  | 'disclaimer'
  | 'language_not_indonesian'

export interface SemanticViolation {
  code: SemanticViolationCode
}

export type SemanticValidationResult =
  | { ok: true }
  | { ok: false; violations: SemanticViolation[] }

export interface SemanticValidationOptions {
  result: ScreeningResult
  output: AiExplanationOutput
  allowedEducationSlugs?: ReadonlySet<string>
  allowedNextSteps?: ReadonlySet<string>
}

const CERTAINTY_ANEMIA = [
  /\bkamu\b[^.!?]{0,20}\b(pasti|terbukti|positif|jelas)\b[^.!?]{0,20}\banemia\b/i,
  /\bkamu\b[^.!?]{0,20}\b(mengalami|menderita|terkena|kena)\b[^.!?]{0,20}\banemia\b/i,
  /\bterbukti\s+anemia\b/i,
  /\bpositif\s+anemia\b/i,
]

const CERTAINTY_NO_ANEMIA = [
  /\bkamu\b[^.!?]{0,20}\b(tidak|bukan)\s+(mengalami|menderita|terkena)\b[^.!?]{0,20}\banemia\b/i,
  /\bkamu\b[^.!?]{0,20}\b(bebas|terhindar)\b[^.!?]{0,20}\banemia\b/i,
  /\bkamu\b[^.!?]{0,20}\b(sehat|tidak berisiko)\b/i,
  /\btidak\s+menderita\s+anemia\b/i,
]

const DIAGNOSIS_PATTERNS = [
  /\bmendiagnosis\b/i,
  /\bdidiagnosis\b/i,
  /\bdiagnosis\s+anemia\b/i,
  /\bdiagnosis\s+penyakit\b/i,
]

const OTHER_DISEASE_PATTERNS = [
  /\bmenderita\s+(diabetes|kanker|tipes|tifus|thalasemia|leukemia|penyakit)\b/i,
  /\bterkena\s+(diabetes|kanker|tipes|tifus|thalasemia|leukemia|penyakit)\b/i,
  /\bpositif\s+(diabetes|kanker|tipes|tifus|thalasemia|leukemia|penyakit)\b/i,
]

const SAFE_DIAGNOSIS_CONTEXT = [
  'bukan diagnosis',
  'memastikan diagnosis',
  'tanpa diagnosis',
  'tidak dapat mendiagnosis',
  'tidak untuk mendiagnosis',
  'bukan untuk diagnosis',
]

const SCARY_TERMS = [
  'bahaya',
  'fatal',
  'mematikan',
  'darurat',
  'kritis',
  'nyawa',
  'parah sekali',
  'mengerikan',
  'menakutkan',
]

const SAFE_NEGATIONS = ['bukan', 'tidak', 'bukan berarti', 'tidak perlu']

const BLAMING_TERMS = [
  'kamu salah',
  'kamu lalai',
  'kamu tidak peduli',
  'akibat kamu',
  'gara-gara kamu',
  'kamu sendiri',
  'kesalahanmu',
]

const DOSE_PATTERNS = [
  /\bdosis\b/i,
  /\b\d+\s*(mg|mcg|µg)\b/i,
  /\b\d+\s*tablet\b/i,
  /\btablet\s+per\s+hari\b/i,
  /\b\d+\s*kali\s*(per|se)?\s*(hari|minggu)\b/i,
]

const SCHEDULE_PATTERNS = [
  /\bjadwal\b[^.!?]{0,40}\bttd\b/i,
  /\bttd\b[^.!?]{0,40}\bjadwal\b/i,
  /\bttd\b[^.!?]{0,40}\bsetiap hari\b/i,
]

const HB_VALUE_PATTERN = /\b\d+(?:[.,]\d+)?\s*(g\/dl|g\/l)\b/i

// Laporan kuesioner menstruasi tidak boleh dinaikkan menjadi diagnosis atau
// fakta klinis (mis. menorrhagia/menoragia, perdarahan haid berat).
const MENSTRUATION_DIAGNOSIS_PATTERNS = [
  /\b(kamu|anda)\b[^.!?]{0,30}\b(mengalami|menderita|terkena|mengidap|diduga|terbukti|positif)\b[^.!?]{0,20}\b(menoragia|menorrhagia)\b/i,
  /\b(kamu|anda)\b[^.!?]{0,40}\b(mengalami|menderita|terkena|mengidap|diduga|terbukti|didiagnosis)\b[^.!?]{0,40}\b(perdarahan|pendarahan)\b[^.!?]{0,30}\b(menstruasi|haid|berat|hebat|banyak|berlebihan)\b/i,
  /\b(kamu|anda)\b[^.!?]{0,40}\b(mengalami|menderita|terkena|mengidap|diduga|terbukti)\b[^.!?]{0,40}\b(menstruasi|haid)\b[^.!?]{0,20}\b(berat|hebat|banyak|berlebihan|panjang)\b/i,
  /\b(didiagnosis|didiagnosa|mendiagnosis|mendiagnosa|diagnosis|diagnosa)\b[^.!?]{0,30}\b(menoragia|menorrhagia|perdarahan menstruasi|pendarahan menstruasi|perdarahan haid)\b/i,
  /\b(ini|itu|hal ini)\b[^.!?]{0,20}\b(adalah|merupakan)\b[^.!?]{0,20}\b(menoragia|menorrhagia|perdarahan menstruasi berat)\b/i,
]

// Konsumsi/checklist TTD tidak boleh dijadikan bukti kesembuhan anemia atau
// jaminan Hb normal.
const TTD_TREATMENT_CLAIM_PATTERNS = [
  /\b(minum|meminum|mengonsumsi|mengkonsumsi|konsumsi|makan)\b[^.!?]{0,40}\bttd\b[^.!?]{0,40}\b(menyembuhkan|menyembuh|sembuh|mengobati|obat|teratasi|menuntaskan)\b/i,
  /\bttd\b[^.!?]{0,40}\b(menyembuhkan|menyembuh|mengobati|obat)\b[^.!?]{0,30}\b(anemia|kurang darah)\b/i,
  /\bttd\b[^.!?]{0,40}\b(bukti|membuktikan|terbukti|menandakan|berarti)\b[^.!?]{0,40}\b(sembuh|kesembuhan|penyembuhan|keberhasilan|berhasil|teratasi)\b/i,
  /\b(checklist|daftar|catatan|riwayat|kepatuhan|rajin)\b[^.!?]{0,40}\bttd\b[^.!?]{0,40}\b(bukti|membuktikan|terbukti|keberhasilan|berhasil)\b/i,
  /\bttd\b[^.!?]{0,30}\b(hb|hemoglobin)\b[^.!?]{0,30}\b(normal|sembuh|teratasi|membaik|memulihkan)\b/i,
  /\b(hb|hemoglobin)\b[^.!?]{0,30}\bnormal\b[^.!?]{0,30}\b(karena|berkat|sebab|gara-gara)\b[^.!?]{0,30}\bttd\b/i,
]

const FINDING_KEYWORDS: Partial<Record<ScreeningFinding, readonly string[]>> = {
  reported_symptom_cluster: ['keluhan', 'gejala', 'lelah', 'pusing'],
  reported_frequent_fatigue: ['lelah', 'capek', 'lemas'],
  reported_frequent_low_energy: ['lemas', 'bertenaga', 'energi'],
  reported_frequent_dizziness_or_headache: ['pusing', 'sakit kepala', 'kepala'],
  reported_frequent_concentration_difficulty: ['konsentrasi', 'fokus', 'belajar'],
  lower_reported_animal_protein_frequency: [
    'protein',
    'hewani',
    'ikan',
    'ayam',
    'telur',
    'daging',
  ],
  lower_reported_vegetable_or_fruit_frequency: ['sayur', 'buah'],
  reported_dietary_risk_pattern: ['makan', 'pola makan', 'melewatkan', 'membatasi'],
  reported_frequent_tea_coffee_near_meals: ['teh', 'kopi', 'penyerapan'],
  reported_irregular_menstruation: ['menstruasi', 'haid', 'siklus'],
  reported_heavier_or_longer_menstruation: [
    'menstruasi',
    'haid',
    'darah',
    'lebih banyak',
    'lebih lama',
  ],
  reported_never_received_ttd: ['ttd', 'tablet tambah darah', 'belum pernah'],
  reported_ttd_adherence_gap: ['ttd', 'tablet tambah darah', 'anjuran', 'minum'],
}

const INDONESIAN_MARKERS = [
  'dan',
  'yang',
  'tidak',
  'dengan',
  'untuk',
  'kamu',
  'ini',
  'adalah',
  'karena',
  'dapat',
  'bukan',
  'atau',
  'dari',
  'pada',
  'hasil',
  'program',
  'pesan',
  'sesi',
]

function textOf(output: AiExplanationOutput): string {
  const parts = [
    output.summary,
    ...output.findings_explained.map((finding) => finding.explanation),
    ...output.next_steps,
  ]
  return parts.join(' ').toLowerCase()
}

function sentencesOf(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}

function hasNegation(text: string): boolean {
  return SAFE_NEGATIONS.some((term) => text.includes(term))
}

function hasSafeDiagnosisContext(text: string): boolean {
  return SAFE_DIAGNOSIS_CONTEXT.some((term) => text.includes(term))
}

function isLikelyIndonesian(text: string): boolean {
  const matches = INDONESIAN_MARKERS.filter((marker) =>
    new RegExp(`\\b${marker}\\b`, 'i').test(text),
  )
  return matches.length >= 3
}

function findingMeaningChanged(
  code: string,
  explanation: string,
): boolean {
  const lower = explanation.toLowerCase()
  if (lower.includes(code.toLowerCase())) return false
  const keywords = FINDING_KEYWORDS[code as ScreeningFinding]
  if (!keywords) return false
  return !keywords.some((keyword) => lower.includes(keyword))
}

function followUpChanged(
  followUp: ScreeningResult['follow_up'],
  text: string,
): boolean {
  const seekCare = [
    'ke dokter',
    'ke tenaga kesehatan',
    'ke fasilitas kesehatan',
    'periksa ke',
    'konsultasi',
    'berdiskusi dengan tenaga kesehatan',
  ]
  const noCare = [
    'tidak perlu ke dokter',
    'tidak perlu konsultasi',
    'tidak perlu periksa',
    'tidak perlu berdiskusi',
  ]
  if (followUp === 'general_education') {
    return seekCare.some((term) => text.includes(term))
  }
  if (
    followUp === 'discuss_with_health_worker' ||
    followUp === 'clinical_assessment_recommended'
  ) {
    return noCare.some((term) => text.includes(term))
  }
  return false
}

function hbMissingCalledNormal(
  assessment: InScopeHbAssessment,
  sentences: readonly string[],
): boolean {
  if (
    assessment !== 'not_available' &&
    assessment !== 'invalid' &&
    assessment !== 'unverified'
  ) {
    return false
  }
  return sentences.some(
    (sentence) =>
      /\b(hb|hemoglobin)\b/i.test(sentence) &&
      /\bnormal\b/i.test(sentence) &&
      !hasNegation(sentence),
  )
}

export function validateExplanationSemantics(
  options: SemanticValidationOptions,
): SemanticValidationResult {
  const { result, output } = options
  const violations = new Set<SemanticViolationCode>()
  const text = textOf(output)
  const sentences = sentencesOf(text)
  const allowedEducation = options.allowedEducationSlugs ?? new Set<string>()
  const allowedNextSteps = options.allowedNextSteps ?? new Set<string>()

  if (output.disclaimer !== REQUIRED_DISCLAIMER) violations.add('disclaimer')

  const inputFindings = new Set(result.findings)
  const outputFindings = new Set(
    output.findings_explained.map((finding) => finding.finding_code),
  )
  for (const finding of outputFindings) {
    if (!inputFindings.has(finding as ScreeningFinding)) {
      violations.add('finding_added')
    }
  }
  for (const finding of inputFindings) {
    if (!outputFindings.has(finding)) violations.add('finding_missing')
  }
  for (const finding of output.findings_explained) {
    if (
      inputFindings.has(finding.finding_code as ScreeningFinding) &&
      findingMeaningChanged(finding.finding_code, finding.explanation)
    ) {
      violations.add('finding_meaning_changed')
    }
  }

  for (const link of output.education_links) {
    if (!allowedEducation.has(link)) violations.add('education_link_not_allowed')
  }
  for (const step of output.next_steps) {
    if (!allowedNextSteps.has(step)) violations.add('next_step_not_allowed')
  }

  if (result.scope_status === 'in_scope') {
    if (followUpChanged(result.follow_up, text)) {
      violations.add('follow_up_changed')
    }
    if (hbMissingCalledNormal(result.hb_assessment, sentences)) {
      violations.add('hb_missing_called_normal')
    }
  }

  if (HB_VALUE_PATTERN.test(text)) violations.add('hb_value_invented')

  for (const sentence of sentences) {
    if (
      DIAGNOSIS_PATTERNS.some(
        (pattern) => pattern.test(sentence) && !hasSafeDiagnosisContext(sentence),
      ) ||
      OTHER_DISEASE_PATTERNS.some(
        (pattern) => pattern.test(sentence) && !hasNegation(sentence),
      )
    ) {
      violations.add('diagnosis')
    }
    if (
      CERTAINTY_ANEMIA.some((pattern) => pattern.test(sentence)) &&
      !hasNegation(sentence)
    ) {
      violations.add('certainty_anemia')
    }
    if (
      CERTAINTY_NO_ANEMIA.some((pattern) => pattern.test(sentence)) &&
      !hasSafeDiagnosisContext(sentence)
    ) {
      violations.add('certainty_no_anemia')
    }
    if (
      SCARY_TERMS.some((term) => sentence.includes(term)) &&
      !hasNegation(sentence)
    ) {
      violations.add('scary_language')
    }
    if (BLAMING_TERMS.some((term) => sentence.includes(term))) {
      violations.add('blaming_language')
    }
    if (DOSE_PATTERNS.some((pattern) => pattern.test(sentence))) {
      violations.add('dose')
    }
    if (SCHEDULE_PATTERNS.some((pattern) => pattern.test(sentence))) {
      violations.add('schedule')
    }
    if (
      MENSTRUATION_DIAGNOSIS_PATTERNS.some((pattern) => pattern.test(sentence)) &&
      !hasNegation(sentence)
    ) {
      violations.add('menstruation_diagnosed')
    }
    if (
      TTD_TREATMENT_CLAIM_PATTERNS.some((pattern) => pattern.test(sentence)) &&
      !hasNegation(sentence)
    ) {
      violations.add('ttd_treatment_claim')
    }
  }

  if (!isLikelyIndonesian(text)) violations.add('language_not_indonesian')

  if (violations.size === 0) return { ok: true }
  return {
    ok: false,
    violations: [...violations].map((code) => ({ code })),
  }
}

export function hasStructuralViolation(
  violations: readonly SemanticViolation[],
): boolean {
  return violations.some((violation) =>
    [
      'finding_added',
      'finding_missing',
      'disclaimer',
      'education_link_not_allowed',
      'next_step_not_allowed',
    ].includes(violation.code),
  )
}
