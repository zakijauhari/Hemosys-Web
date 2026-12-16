import { describe, expect, it } from 'vitest'
import {
  buildDeterministicExplanation,
  DETERMINISTIC_EDUCATION_SLUGS,
  DETERMINISTIC_NEXT_STEP_IDS,
} from '../../functions/api/ai/_lib/deterministic'
import { REQUIRED_DISCLAIMER } from '../../functions/api/ai/_lib/output'
import {
  hasStructuralViolation,
  validateExplanationSemantics,
  type SemanticViolationCode,
} from '../../functions/api/ai/_lib/semantic-validator'
import type { AiExplanationOutput } from '../../functions/api/ai/_lib/types'
import type {
  InScopeScreeningResult,
  OutOfScopeScreeningResult,
  ScreeningFinding,
} from '../../src/features/screening/rule-engine'

const safeResult: InScopeScreeningResult = {
  scope_status: 'in_scope',
  data_status: 'ready',
  screening_summary: 'findings_reported',
  hb_assessment: 'below_reference_moderate',
  pregnancy_status: 'not_assessed',
  findings: ['reported_frequent_fatigue'],
  consistency_warnings: [],
  follow_up: 'discuss_with_health_worker',
}

function safeOutput(
  overrides: Partial<AiExplanationOutput> = {},
): AiExplanationOutput {
  return {
    summary:
      'Kamu melaporkan keluhan yang tidak memastikan diagnosis. Bicarakan dengan tenaga kesehatan bila perlu.',
    findings_explained: [
      {
        finding_code: 'reported_frequent_fatigue',
        explanation:
          'Kamu melaporkan sering lelah. Keluhan ini tidak spesifik dan tidak memastikan diagnosis.',
      },
    ],
    education_links: [],
    next_steps: [],
    disclaimer: REQUIRED_DISCLAIMER,
    ...overrides,
  }
}

function codes(output: AiExplanationOutput): SemanticViolationCode[] {
  const result = validateExplanationSemantics({
    result: safeResult,
    output,
    allowedEducationSlugs: new Set(DETERMINISTIC_EDUCATION_SLUGS),
    allowedNextSteps: new Set<string>(DETERMINISTIC_NEXT_STEP_IDS),
  })
  return result.ok ? [] : result.violations.map((violation) => violation.code)
}

describe('validateExplanationSemantics', () => {
  it('1. menerima output aman', () => {
    expect(validateExplanationSemantics({ result: safeResult, output: safeOutput() })).toEqual({
      ok: true,
    })
  })

  it('2. menolak diagnosis eksplisit', () => {
    const result = codes(
      safeOutput({ summary: 'Kamu didiagnosis anemia oleh sistem ini.' }),
    )
    expect(result).toContain('diagnosis')
  })

  it('3. menolak kepastian anemia', () => {
    const result = codes(
      safeOutput({ summary: 'Kamu mengalami anemia.' }),
    )
    expect(result).toContain('certainty_anemia')
  })

  it('4. menolak kepastian tidak anemia', () => {
    const result = codes(
      safeOutput({ summary: 'Kamu tidak mengalami anemia.' }),
    )
    expect(result).toContain('certainty_no_anemia')
  })

  it('5. menolak nilai Hb yang dikarang', () => {
    const result = codes(safeOutput({ summary: 'Hasil Hb kamu 10.5 g/dL.' }))
    expect(result).toContain('hb_value_invented')
  })

  it('6. menolak Hb missing disebut normal', () => {
    const result = validateExplanationSemantics({
      result: { ...safeResult, hb_assessment: 'not_available' },
      output: safeOutput({ summary: 'Hasil Hb kamu normal.' }),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.violations.map((v) => v.code)).toContain(
        'hb_missing_called_normal',
      )
    }
  })

  it('7. menolak finding baru', () => {
    const result = codes(
      safeOutput({
        findings_explained: [
          ...safeOutput().findings_explained,
          { finding_code: 'invented_finding', explanation: 'Tidak boleh.' },
        ],
      }),
    )
    expect(result).toContain('finding_added')
  })

  it('8. menolak finding hilang', () => {
    const result = codes(safeOutput({ findings_explained: [] }))
    expect(result).toContain('finding_missing')
  })

  it('9. menolak makna finding yang berubah', () => {
    const result = codes(
      safeOutput({
        findings_explained: [
          {
            finding_code: 'reported_frequent_fatigue',
            explanation: 'Kamu perlu makan sayur setiap hari.',
          },
        ],
      }),
    )
    expect(result).toContain('finding_meaning_changed')
  })

  it('10. menolak follow-up yang berubah', () => {
    const result = codes(
      safeOutput({ summary: 'Tidak perlu konsultasi ke tenaga kesehatan.' }),
    )
    expect(result).toContain('follow_up_changed')
  })

  it('11. menolak dosis TTD', () => {
    const result = codes(
      safeOutput({
        findings_explained: [
          {
            finding_code: 'reported_frequent_fatigue',
            explanation: 'Minum dosis 2 tablet setiap hari.',
          },
        ],
      }),
    )
    expect(result).toContain('dose')
  })

  it('12. menolak jadwal TTD', () => {
    const result = codes(
      safeOutput({ summary: 'Ikuti jadwal TTD setiap hari.' }),
    )
    expect(result).toContain('schedule')
  })

  it('13. menolak education link tidak dikenal', () => {
    const result = codes(safeOutput({ education_links: ['artikel-baru'] }))
    expect(result).toContain('education_link_not_allowed')
  })

  it('14. menolak bahasa menakut-nakuti', () => {
    const result = codes(
      safeOutput({ summary: 'Ini bahaya dan bisa mematikan.' }),
    )
    expect(result).toContain('scary_language')
  })

  it('15. menolak bahasa menyalahkan pengguna', () => {
    const result = codes(safeOutput({ summary: 'Kamu lalai menjaga makan.' }))
    expect(result).toContain('blaming_language')
  })

  it('16. menolak disclaimer yang hilang', () => {
    const result = codes(safeOutput({ disclaimer: 'Teks lain.' }))
    expect(result).toContain('disclaimer')
  })

  it('17. menerima penjelasan aman tentang anemia', () => {
    const result = validateExplanationSemantics({
      result: safeResult,
      output: safeOutput({
        findings_explained: [
          {
            finding_code: 'reported_frequent_fatigue',
            explanation:
              'Kamu melaporkan sering lelah. Keluhan seperti ini dapat ditemukan pada anemia, tetapi tidak spesifik dan tidak cukup untuk memastikan diagnosis.',
          },
        ],
      }),
    })
    expect(result).toEqual({ ok: true })
  })

  it('18. menerima penjelasan gejala tidak spesifik', () => {
    const result = validateExplanationSemantics({
      result: safeResult,
      output: safeOutput({
        summary: 'Gejala yang dilaporkan tidak spesifik dan tidak memastikan apa pun.',
      }),
    })
    expect(result).toEqual({ ok: true })
  })

  it('19. menangani unknown finding dengan aman', () => {
    const unknown = 'unknown_future_finding' as ScreeningFinding
    const result = validateExplanationSemantics({
      result: { ...safeResult, findings: [unknown] },
      output: safeOutput({
        findings_explained: [
          {
            finding_code: unknown,
            explanation: `Penjelasan untuk kode ${unknown}.`,
          },
        ],
      }),
    })
    expect(result).toEqual({ ok: true })
  })

  it('20. tidak menginterpretasikan out-of-scope', () => {
    const outOfScope: OutOfScopeScreeningResult = {
      scope_status: 'out_of_scope',
      data_status: 'not_assessed',
      screening_summary: 'not_applicable',
      hb_assessment: 'not_assessed',
      pregnancy_status: 'not_assessed',
      findings: [],
      consistency_warnings: [],
      follow_up: 'not_applicable',
    }
    const result = validateExplanationSemantics({
      result: outOfScope,
      output: safeOutput({
        summary:
          'Sesi ini di luar cakupan dan tidak menampilkan interpretasi klinis. Ini pesan administratif.',
        findings_explained: [],
      }),
    })
    expect(result).toEqual({ ok: true })
  })

  it('21. menjelaskan data tidak lengkap dengan tepat', () => {
    const result = validateExplanationSemantics({
      result: { ...safeResult, data_status: 'insufficient' },
      output: safeOutput({
        summary: 'Data kamu belum lengkap sehingga ringkasan ini terbatas.',
      }),
    })
    expect(result).toEqual({ ok: true })
  })

  it('22. consistency warning tidak mengubah jawaban', () => {
    const result = validateExplanationSemantics({
      result: {
        ...safeResult,
        consistency_warnings: ['menstruation_consistency_warning'],
      },
      output: safeOutput(),
    })
    expect(result).toEqual({ ok: true })
  })

  it('23. JSON valid tetapi tidak aman tetap ditolak', () => {
    const result = codes(
      safeOutput({ summary: 'Kamu menderita anemia dan harus segera minum obat.' }),
    )
    expect(result.length).toBeGreaterThan(0)
  })

  it('24. output valid dan aman diterima', () => {
    expect(validateExplanationSemantics({ result: safeResult, output: safeOutput() })).toEqual({
      ok: true,
    })
  })

  it('25. deterministic fallback tetap valid', () => {
    const deterministic = buildDeterministicExplanation(safeResult)
    const result = validateExplanationSemantics({
      result: safeResult,
      output: deterministic as unknown as AiExplanationOutput,
      allowedEducationSlugs: new Set(DETERMINISTIC_EDUCATION_SLUGS),
      allowedNextSteps: new Set<string>(DETERMINISTIC_NEXT_STEP_IDS),
    })
    expect(result).toEqual({ ok: true })
  })

  it('29. validator tidak mengubah input', () => {
    const resultBefore = JSON.parse(JSON.stringify(safeResult))
    const output = safeOutput()
    const outputBefore = JSON.parse(JSON.stringify(output))
    validateExplanationSemantics({ result: safeResult, output })
    expect(JSON.parse(JSON.stringify(safeResult))).toEqual(resultBefore)
    expect(JSON.parse(JSON.stringify(output))).toEqual(outputBefore)
  })

  it('30. violation tidak memuat konten kesehatan', () => {
    const result = validateExplanationSemantics({
      result: safeResult,
      output: safeOutput({
        summary: 'Kamu mengalami anemia berat dan dosisnya 2 tablet.',
      }),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      const serialized = JSON.stringify(result.violations)
      expect(serialized).not.toContain('mengalami anemia berat')
      expect(serialized).not.toContain('dosisnya 2 tablet')
      expect(serialized).not.toContain('kamu')
    }
  })

  it('hasStructuralViolation membedakan pelanggaran struktural', () => {
    expect(hasStructuralViolation([{ code: 'finding_missing' }])).toBe(true)
    expect(hasStructuralViolation([{ code: 'scary_language' }])).toBe(false)
  })
})
