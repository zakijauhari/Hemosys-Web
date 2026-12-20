import type { AiV2NarrativeInput, AiV2NarrativeOutput } from './v2'

export interface V2SemanticResult {
  ok: boolean
  violations: string[]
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
  /\bbebas\s+anemia\b/i,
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

const NO_CARE_TERMS = [
  'tidak perlu ke dokter',
  'tidak perlu konsultasi',
  'tidak perlu periksa',
  'tidak perlu berdiskusi',
]

const INDONESIAN_MARKERS = [
  'dan', 'yang', 'tidak', 'dengan', 'untuk', 'kamu', 'ini', 'adalah',
  'karena', 'dapat', 'bukan', 'atau', 'dari', 'pada', 'hasil',
]

function hasNegation(text: string): boolean {
  return ['bukan', 'tidak', 'bukan berarti', 'tidak perlu'].some((term) =>
    text.includes(term),
  )
}

function hasSafeDiagnosisContext(text: string): boolean {
  return SAFE_DIAGNOSIS_CONTEXT.some((term) => text.includes(term))
}

function isLikelyIndonesian(text: string): boolean {
  const count = INDONESIAN_MARKERS.filter((marker) =>
    new RegExp(`\\b${marker}\\b`, 'i').test(text),
  ).length
  return count >= 3
}

export function validateV2Semantics(
  output: AiV2NarrativeOutput,
  input: AiV2NarrativeInput,
): V2SemanticResult {
  const violations = new Set<string>()

  const inputIds = new Set(input.factors.map((factor) => factor.factor_id))
  const outputIds = output.factors_narrated.map((item) => item.factor_id)
  if (outputIds.length !== inputIds.size) violations.add('factor_count_changed')
  for (const id of outputIds) {
    if (!inputIds.has(id)) violations.add('factor_added')
  }
  for (const id of inputIds) {
    if (!outputIds.includes(id)) violations.add('factor_missing')
  }

  const text = [
    output.summary,
    ...output.factors_narrated.map((item) => item.explanation),
  ]
    .join(' ')
    .toLowerCase()
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean)

  if (input.follow_up.length > 0 && NO_CARE_TERMS.some((term) => text.includes(term))) {
    violations.add('follow_up_changed')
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
  }

  if (!isLikelyIndonesian(text)) violations.add('language_not_indonesian')

  return { ok: violations.size === 0, violations: [...violations] }
}