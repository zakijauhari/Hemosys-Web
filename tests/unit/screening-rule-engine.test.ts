import { describe, expect, it } from 'vitest'
import {
  createEmptyAnswers,
  type QuestionnaireAnswers,
} from '../../src/features/screening/questionnaire'
import {
  evaluateScreening,
  type InScopeScreeningResult,
  type OutOfScopeScreeningResult,
  type ScreeningResult,
} from '../../src/features/screening/rule-engine'

function completeAnswers(): QuestionnaireAnswers {
  return {
    ...createEmptyAnswers(),
    q1: 13,
    q2: 'ya',
    q3: 12,
    q4: 'tidak_pernah',
    q5: 'tidak_pernah',
    q6: 'tidak_pernah',
    q7: 'tidak_pernah',
    q8: 'setiap_hari',
    q9: 'setiap_hari',
    q10: 'setiap_hari',
    q11: 'tidak_pernah',
    q12: 'tidak',
    q13: 'tidak_pernah',
    q14: 'ya',
    q15: 'tidak',
    q16: 'ya',
    q17: 'selalu_rutin',
    q18: 'tidak',
  }
}

function answers(
  overrides: Partial<QuestionnaireAnswers> = {},
): QuestionnaireAnswers {
  return { ...completeAnswers(), ...overrides }
}

const baseline: InScopeScreeningResult = {
  scope_status: 'in_scope',
  data_status: 'ready',
  screening_summary: 'no_specific_findings',
  hb_assessment: 'not_available',
  pregnancy_status: 'not_assessed',
  findings: [],
  consistency_warnings: [],
  follow_up: 'general_education',
}

function expected(
  overrides: Partial<InScopeScreeningResult> = {},
): InScopeScreeningResult {
  return { ...baseline, ...overrides }
}

function outOfScopeExpected(): OutOfScopeScreeningResult {
  return {
    scope_status: 'out_of_scope',
    data_status: 'not_assessed',
    screening_summary: 'not_applicable',
    hb_assessment: 'not_assessed',
    pregnancy_status: 'not_assessed',
    findings: [],
    consistency_warnings: [],
    follow_up: 'not_applicable',
  }
}

const scenarios: ReadonlyArray<{
  number: number
  title: string
  answers: QuestionnaireAnswers
  expected: ScreeningResult
}> = [
  {
    number: 1,
    title: 'tanpa keluhan atau faktor risiko',
    answers: answers(),
    expected: expected(),
  },
  {
    number: 2,
    title: 'satu keluhan lelah',
    answers: answers({ q4: 'sering' }),
    expected: expected({
      findings: ['reported_frequent_fatigue'],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 3,
    title: 'beberapa keluhan',
    answers: answers({
      q4: 'sering',
      q5: 'sering',
      q6: 'kadang_kadang',
      q7: 'sering',
    }),
    expected: expected({
      findings: [
        'reported_symptom_cluster',
        'reported_frequent_concentration_difficulty',
      ],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 4,
    title: 'keluhan dan perdarahan lebih berat',
    answers: answers({ q4: 'sering', q14: 'tidak', q15: 'ya' }),
    expected: expected({
      findings: [
        'reported_frequent_fatigue',
        'reported_irregular_menstruation',
        'reported_heavier_or_longer_menstruation',
      ],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 5,
    title: 'pola makan kurang',
    answers: answers({
      q8: 'satu_dua_kali',
      q9: 'jarang_tidak_pernah',
      q10: 'satu_dua_kali',
      q13: 'sering',
    }),
    expected: expected({
      findings: [
        'lower_reported_animal_protein_frequency',
        'lower_reported_vegetable_or_fruit_frequency',
        'reported_frequent_tea_coffee_near_meals',
      ],
      screening_summary: 'findings_reported',
    }),
  },
  {
    number: 6,
    title: 'pembatasan makan',
    answers: answers({
      q4: 'kadang_kadang',
      q8: 'jarang_tidak_pernah',
      q11: 'sering',
      q12: 'ya',
    }),
    expected: expected({
      findings: [
        'lower_reported_animal_protein_frequency',
        'reported_dietary_risk_pattern',
      ],
      screening_summary: 'findings_reported',
    }),
  },
  {
    number: 7,
    title: 'TTD rutin',
    answers: answers(),
    expected: expected(),
  },
  {
    number: 8,
    title: 'TTD tidak diminum',
    answers: answers({ q17: 'tidak_pernah_diminum' }),
    expected: expected({
      findings: ['reported_ttd_adherence_gap'],
      screening_summary: 'findings_reported',
    }),
  },
  {
    number: 9,
    title: 'Hb di atas referensi dengan keluhan',
    answers: answers({
      q4: 'sering',
      q18: 'ya',
      q19: { hb: 12.5, examinationDate: '' },
    }),
    expected: expected({
      hb_assessment: 'at_or_above_reference',
      findings: ['reported_frequent_fatigue'],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 10,
    title: 'Hb di bawah referensi ringan',
    answers: answers({
      q18: 'ya',
      q19: { hb: 11.5, examinationDate: '' },
    }),
    expected: expected({
      hb_assessment: 'below_reference_mild',
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 11,
    title: 'Hb berat',
    answers: answers({
      q18: 'ya',
      q19: { hb: 7.5, examinationDate: '' },
    }),
    expected: expected({
      hb_assessment: 'below_reference_severe',
      screening_summary: 'findings_reported',
      follow_up: 'clinical_assessment_recommended',
    }),
  },
  {
    number: 12,
    title: 'Hb tidak tersedia dengan keluhan',
    answers: answers({ q4: 'sering', q15: 'ya' }),
    expected: expected({
      findings: [
        'reported_frequent_fatigue',
        'reported_heavier_or_longer_menstruation',
      ],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 13,
    title: 'Hb tidak valid',
    answers: answers({
      q18: 'ya',
      q19: { hb: -5, examinationDate: '' },
    }),
    expected: expected({ hb_assessment: 'invalid' }),
  },
  {
    number: 14,
    title: 'Hb historis',
    answers: answers({
      q18: 'ya',
      q19: { hb: 11.8, examinationDate: '2020-01-01' },
    }),
    expected: expected({
      hb_assessment: 'below_reference_mild',
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 15,
    title: 'belum menstruasi',
    answers: answers({
      q2: 'belum',
      q3: 'belum_menstruasi',
      q14: 'belum_menstruasi',
      q15: 'belum_menstruasi',
    }),
    expected: expected(),
  },
  {
    number: 16,
    title: 'kontradiksi TTD',
    answers: answers({ q16: 'ya', q17: 'belum_pernah_menerima' }),
    expected: expected({
      data_status: 'contradictory_warning',
      consistency_warnings: ['ttd_consistency_warning'],
    }),
  },
  {
    number: 17,
    title: 'kontradiksi menstruasi',
    answers: answers({
      q2: 'belum',
      q3: 12,
      q14: 'belum_menstruasi',
      q15: 'belum_menstruasi',
    }),
    expected: expected({
      data_status: 'contradictory_warning',
      consistency_warnings: ['menstruation_consistency_warning'],
    }),
  },
  {
    number: 18,
    title: 'Q18 tidak tetapi Q19 terisi',
    answers: answers({
      q18: 'tidak',
      q19: { hb: 11, examinationDate: '' },
    }),
    expected: expected({
      data_status: 'contradictory_warning',
      hb_assessment: 'unverified',
      consistency_warnings: ['hb_consistency_warning'],
    }),
  },
  {
    number: 19,
    title: 'antropometri tidak lengkap',
    answers: answers({
      q20: { weightKg: 45, heightCm: null, lilaCm: null },
    }),
    expected: expected(),
  },
  {
    number: 20,
    title: 'antropometri dan pola makan',
    answers: answers({
      q8: 'jarang_tidak_pernah',
      q20: { weightKg: 45, heightCm: 152, lilaCm: null },
    }),
    expected: expected({
      findings: ['lower_reported_animal_protein_frequency'],
      screening_summary: 'findings_reported',
    }),
  },
  {
    number: 21,
    title: 'kombinasi temuan',
    answers: answers({
      q4: 'sering',
      q7: 'sering',
      q15: 'ya',
      q17: 'kadang_kadang',
    }),
    expected: expected({
      findings: [
        'reported_frequent_fatigue',
        'reported_frequent_concentration_difficulty',
        'reported_heavier_or_longer_menstruation',
        'reported_ttd_adherence_gap',
      ],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 22,
    title: 'data wajib kosong',
    answers: createEmptyAnswers(),
    expected: expected({
      data_status: 'insufficient',
      screening_summary: 'insufficient_data',
    }),
  },
  {
    number: 23,
    title: 'satu keluhan lemas',
    answers: answers({ q5: 'sering' }),
    expected: expected({
      findings: ['reported_frequent_low_energy'],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 24,
    title: 'satu keluhan pusing atau sakit kepala',
    answers: answers({ q6: 'sering' }),
    expected: expected({
      findings: ['reported_frequent_dizziness_or_headache'],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 25,
    title: 'hanya sulit konsentrasi',
    answers: answers({ q7: 'sering' }),
    expected: expected({
      findings: ['reported_frequent_concentration_difficulty'],
      screening_summary: 'findings_reported',
    }),
  },
  {
    number: 26,
    title: 'TTD tidak pernah diterima',
    answers: answers({
      q16: 'tidak',
      q17: 'belum_pernah_menerima',
    }),
    expected: expected({
      findings: ['reported_never_received_ttd'],
      screening_summary: 'findings_reported',
    }),
  },
  {
    number: 27,
    title: 'Hb sedang',
    answers: answers({
      q18: 'ya',
      q19: { hb: 9.5, examinationDate: '' },
    }),
    expected: expected({
      hb_assessment: 'below_reference_moderate',
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    }),
  },
  {
    number: 28,
    title: 'usia 11',
    answers: answers({
      q1: 11,
      q18: 'ya',
      q19: { hb: 7.5, examinationDate: '' },
    }),
    expected: outOfScopeExpected(),
  },
  {
    number: 29,
    title: 'usia 16',
    answers: answers({
      q1: 16,
      q18: 'ya',
      q19: { hb: 12.5, examinationDate: '' },
    }),
    expected: outOfScopeExpected(),
  },
  {
    number: 30,
    title: 'Hb tepat 120 g/L',
    answers: answers({
      q18: 'ya',
      q19: { hb: 12, examinationDate: '' },
    }),
    expected: expected({ hb_assessment: 'at_or_above_reference' }),
  },
  {
    number: 32,
    title: 'Hb 120 g/dL',
    answers: answers({
      q18: 'ya',
      q19: { hb: 120, examinationDate: '' },
    }),
    expected: expected({ hb_assessment: 'invalid' }),
  },
]

describe('screening rule engine — 32 skenario dokumentasi', () => {
  for (const scenario of scenarios) {
    it(`Skenario ${scenario.number} — ${scenario.title}`, () => {
      expect(evaluateScreening(scenario.answers)).toEqual(scenario.expected)
    })
  }

  it('Skenario 31 — batas severity Hb', () => {
    const cases = [
      [11.9, 'below_reference_mild', 'discuss_with_health_worker'],
      [11, 'below_reference_mild', 'discuss_with_health_worker'],
      [10.9, 'below_reference_moderate', 'discuss_with_health_worker'],
      [8, 'below_reference_moderate', 'discuss_with_health_worker'],
      [7.9, 'below_reference_severe', 'clinical_assessment_recommended'],
    ] as const

    for (const [hb, hbAssessment, followUp] of cases) {
      const result = evaluateScreening(
        answers({ q18: 'ya', q19: { hb, examinationDate: '' } }),
      )

      expect(result.hb_assessment).toBe(hbAssessment)
      expect(result.follow_up).toBe(followUp)
      expect(result.screening_summary).toBe('findings_reported')
    }
  })
})

describe('screening rule engine — batas tambahan', () => {
  it('menerima usia 12 dan 15 sebagai in-scope', () => {
    expect(evaluateScreening(answers({ q1: 12 })).scope_status).toBe('in_scope')
    expect(evaluateScreening(answers({ q1: 15 })).scope_status).toBe('in_scope')
  })

  it('menjaga out-of-scope tetap administratif saat data lain tidak lengkap', () => {
    const result = evaluateScreening({
      ...createEmptyAnswers(),
      q1: 11,
    })

    expect(result).toEqual(outOfScopeExpected())
  })

  it('menandai usia tidak valid sebagai data tidak lengkap', () => {
    const result = evaluateScreening(answers({ q1: 12.5 }))

    expect(result.scope_status).toBe('in_scope')
    expect(result.data_status).toBe('insufficient')
    expect(result.screening_summary).toBe('insufficient_data')
  })

  it('menginvalidasi nilai Hb non-finit dan non-positif', () => {
    const invalidValues = [
      0,
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]

    for (const hb of invalidValues) {
      const result = evaluateScreening(
        answers({ q18: 'ya', q19: { hb, examinationDate: '' } }),
      )

      expect(result.hb_assessment).toBe('invalid')
      expect(result.follow_up).toBe('general_education')
    }
  })

  it('tidak menerapkan batas atas klinis buatan di bawah penjaga satuan', () => {
    for (const hb of [25.1, 26, 50, 99.9]) {
      const result = evaluateScreening(
        answers({ q18: 'ya', q19: { hb, examinationDate: '' } }),
      )

      expect(result.hb_assessment).toBe('at_or_above_reference')
    }
  })

  it('mengarantina nilai yang tampak diketik dalam g/L sebagai masalah data', () => {
    for (const hb of [100, 120, 125]) {
      const result = evaluateScreening(
        answers({ q18: 'ya', q19: { hb, examinationDate: '' } }),
      )

      expect(result.hb_assessment).toBe('invalid')
      expect(result.screening_summary).toBe('no_specific_findings')
      expect(result.follow_up).toBe('general_education')
    }
  })

  it('tidak mengubah nilai Hb yang dicurigai salah satuan', () => {
    const input = answers({
      q18: 'ya',
      q19: { hb: 120, examinationDate: '' },
    })
    const snapshot = JSON.parse(JSON.stringify(input)) as QuestionnaireAnswers

    evaluateScreening(input)

    expect(input).toEqual(snapshot)
    expect(input.q19.hb).toBe(120)
  })

  it('menginvalidasi Hb non-numerik tanpa melempar error', () => {
    const result = evaluateScreening(
      answers({
        q18: 'ya',
        q19: {
          hb: '11.5' as unknown as number,
          examinationDate: '',
        },
      }),
    )

    expect(result.hb_assessment).toBe('invalid')
    expect(result.follow_up).toBe('general_education')
  })

  it.each([
    {
      label: 'berat',
      hb: 7.5,
      assessment: 'below_reference_severe',
      followUp: 'clinical_assessment_recommended',
    },
    {
      label: 'sedang',
      hb: 9.5,
      assessment: 'below_reference_moderate',
      followUp: 'discuss_with_health_worker',
    },
    {
      label: 'ringan',
      hb: 11.5,
      assessment: 'below_reference_mild',
      followUp: 'discuss_with_health_worker',
    },
  ] as const)(
    'mempertahankan Hb $label saat data kuesioner tidak lengkap',
    ({ hb, assessment, followUp }) => {
      const result = evaluateScreening({
        ...createEmptyAnswers(),
        q1: 13,
        q18: 'ya',
        q19: { hb, examinationDate: '' },
      })

      expect(result.scope_status).toBe('in_scope')
      expect(result.data_status).toBe('insufficient')
      expect(result.screening_summary).toBe('insufficient_data')
      expect(result.findings).toEqual([])
      expect(result.hb_assessment).toBe(assessment)
      expect(result.follow_up).toBe(followUp)
    },
  )

  it('mempertahankan Hb tidak tersedia saat data kuesioner tidak lengkap', () => {
    const result = evaluateScreening({
      ...createEmptyAnswers(),
      q1: 13,
      q18: 'ya',
    })

    expect(result.data_status).toBe('insufficient')
    expect(result.screening_summary).toBe('insufficient_data')
    expect(result.hb_assessment).toBe('not_available')
    expect(result.follow_up).toBe('general_education')
  })

  it('mempertahankan Hb tidak tersedia pada kuesioner lengkap', () => {
    const result = evaluateScreening(answers())

    expect(result.data_status).toBe('ready')
    expect(result.hb_assessment).toBe('not_available')
    expect(result.follow_up).toBe('general_education')
  })

  it('tidak menghitung Q7 dalam klaster Q4-Q6', () => {
    const result = evaluateScreening(
      answers({ q4: 'sering', q5: 'sering', q7: 'sering' }),
    )

    expect(result.findings).toEqual([
      'reported_symptom_cluster',
      'reported_frequent_concentration_difficulty',
    ])
  })

  it('mengabaikan Q15 ketika responden belum menstruasi', () => {
    const result = evaluateScreening(answers({ q2: 'belum', q15: 'ya' }))

    expect(result.findings).toEqual([])
    expect(result.follow_up).toBe('general_education')
  })

  it('menandai Q16 tidak konsisten dengan Q17 rutin tanpa menimpa jawaban', () => {
    const input = answers({ q16: 'tidak', q17: 'selalu_rutin' })
    const snapshot = JSON.parse(JSON.stringify(input)) as QuestionnaireAnswers

    const result = evaluateScreening(input)

    expect(result.findings).toEqual(['reported_never_received_ttd'])
    expect(result.consistency_warnings).toEqual(['ttd_consistency_warning'])
    expect(input).toEqual(snapshot)
  })

  it('mengembalikan field kontrak yang sama dan deterministik', () => {
    const input = answers({ q4: 'sering', q18: 'ya', q19: { hb: 11.5, examinationDate: '' } })
    const first = evaluateScreening(input)
    const second = evaluateScreening(input)

    expect(first).toEqual(second)
    expect(Object.keys(first).sort()).toEqual(
      [
        'consistency_warnings',
        'data_status',
        'findings',
        'follow_up',
        'hb_assessment',
        'pregnancy_status',
        'scope_status',
        'screening_summary',
      ].sort(),
    )
    expect(first).not.toHaveProperty('needs_attention')
    expect(first).not.toHaveProperty('hb_test_recommended')
    expect(first).not.toHaveProperty('urgent_evaluation')
    expect(first).not.toHaveProperty('test_hb')
    expect(first).not.toHaveProperty('urgent')
  })
})
