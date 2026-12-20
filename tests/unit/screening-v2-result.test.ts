import { describe, expect, it } from 'vitest'
import {
  FACTOR_RULES,
  evaluateScreeningV2,
  hasUsableAnswer,
  isNoAnswer,
  pendingClarificationTriggers,
  supportedTriggers,
} from '../../src/features/screening/v2/rule-engine'
import {
  SCREENING_V2_CONTRACT_VERSION,
  validateScreeningV2Result,
} from '../../src/features/screening/v2/result-contract'

describe('Rule Engine v2 — 8 kategori matriks PDF', () => {
  it('memiliki tepat 8 kategori dengan label sesuai matriks', () => {
    expect(FACTOR_RULES.map((c) => c.label)).toEqual([
      'Asupan zat besi kurang/pola makan tidak beragam',
      'Sering minum teh/kopi berdekatan dengan makan',
      'Tidak rutin konsumsi TTD',
      'Menstruasi lebih dari 7 hari, sangat banyak, atau mengganggu aktivitas',
      'Diet ketat/pembatasan makan berkepanjangan',
      'Riwayat penyakit menahun, perdarahan, anemia/kelainan darah, atau riwayat talasemia keluarga',
      'Keluhan sering lelah, lemas, pusing, sakit kepala, berdebar, atau sesak saat aktivitas',
      'Tampak pucat',
    ])
  })

  it('setiap kategori punya trigger supported; beberapa pemetaan pending clarification', () => {
    for (const category of FACTOR_RULES) {
      expect(supportedTriggers(category).length).toBeGreaterThan(0)
    }
    expect(pendingClarificationTriggers().length).toBeGreaterThan(0)
  })

  it('edukasi/anjuran mengikuti teks matriks PDF', () => {
    const tea = FACTOR_RULES.find((c) => c.factor_id === 'tea_coffee_near_meals')!
    expect(tea.education[0]).toMatch(/tidak mengonsumsi teh\/kopi/)
    const menstruation = FACTOR_RULES.find((c) => c.factor_id === 'menstruation_concerning')!
    expect(menstruation.follow_up[0]).toMatch(/konsultasi ke puskesmas\/bidan\/dokter/)
    expect(menstruation.follow_up[0]).toMatch(/jangan menyimpulkan anemia hanya dari menstruasi/)
  })
})

describe('Rule Engine v2 — evaluasi & evidence', () => {
  it('mengaktifkan kategori hanya dari trigger yang didukung', () => {
    const result = evaluateScreeningV2({
      q06_tea_coffee_near_meals: 'Sering',
      q15_menstruation_duration: 'Lebih dari 7 hari',
    })
    const ids = result.factors_to_consider.map((f) => f.factor_id)
    expect(ids).toContain('tea_coffee_near_meals')
    expect(ids).toContain('menstruation_concerning')
  })

  it('evidence dapat ditelusuri ke pertanyaan & jawaban', () => {
    const result = evaluateScreeningV2({
      q15_menstruation_duration: 'Lebih dari 7 hari',
    })
    const factor = result.factors_to_consider.find(
      (f) => f.factor_id === 'menstruation_concerning',
    )!
    expect(factor.evidence).toEqual([
      {
        question_id: 'q15_menstruation_duration',
        question_number: 15,
        answer: 'Lebih dari 7 hari',
      },
    ])
    expect(factor.source_question_ids).toEqual(['q15_menstruation_duration'])
    expect(result.evidence).toContainEqual(factor.evidence[0])
  })

  it('menggabungkan edukasi dan anjuran dari beberapa kategori (dedupe)', () => {
    const result = evaluateScreeningV2({
      q06_tea_coffee_near_meals: 'Sering',
      q30_observed_pallor: 'Ya',
    })
    expect(result.education.length).toBe(1)
    expect(result.follow_up.length).toBe(1)
  })

  it('pemetaan pending_clarification tidak diaktifkan', () => {
    expect(
      evaluateScreeningV2({ q28_sleepy_concentration: 'Sering' }).factors_to_consider,
    ).toEqual([])
    expect(
      evaluateScreeningV2({ q06_tea_coffee_near_meals: 'Kadang-kadang' }).factors_to_consider,
    ).toEqual([])
    expect(
      evaluateScreeningV2({ q16_menstrual_flow_amount: 'Banyak' }).factors_to_consider,
    ).toEqual([])
    expect(
      evaluateScreeningV2({ q01_animal_iron_frequency: '1–2 hari' }).factors_to_consider,
    ).toEqual([])
  })

  it('jawaban kosong dan "Tidak ingin menjawab" tidak dianggap negatif', () => {
    expect(isNoAnswer('Tidak ingin menjawab')).toBe(true)
    expect(hasUsableAnswer(undefined)).toBe(false)
    expect(hasUsableAnswer('')).toBe(false)
    expect(hasUsableAnswer('Tidak ingin menjawab')).toBe(false)

    const empty = evaluateScreeningV2({})
    expect(empty.factors_to_consider).toEqual([])
    expect(empty.evidence).toEqual([])
    expect(empty.notes.join(' ')).toMatch(/belum ada faktor tertentu/i)

    const noAnswer = evaluateScreeningV2({
      q17_heavy_menstrual_practical: 'Tidak ingin menjawab',
      q20_nonfood_chewing: 'Tidak ingin menjawab',
      q25_nongynecologic_bleeding: 'Tidak ingin menjawab',
    })
    expect(noAnswer.factors_to_consider).toEqual([])
    expect(noAnswer.evidence).toEqual([])
  })

  it('tidak memiliki skor/kategori risiko/diagnosis', () => {
    const result = evaluateScreeningV2({ q30_observed_pallor: 'Ya' }) as unknown as Record<
      string,
      unknown
    >
    for (const forbidden of ['risk', 'score', 'category', 'risk_level', 'diagnosis']) {
      expect(result[forbidden]).toBeUndefined()
    }
    expect(result.notes.join(' ')).toMatch(/bukan diagnosis/i)
  })

  it('hasil selalu valid menurut kontrak v2', () => {
    const result = evaluateScreeningV2({
      q07_received_ttd: 'Tidak',
      q22_chronic_infection: 'Ya',
    })
    expect(validateScreeningV2Result(result).ok).toBe(true)
  })
})

describe('Kontrak hasil v2 — validasi', () => {
  const fixture = () => ({
    contract_version: SCREENING_V2_CONTRACT_VERSION,
    scope: 'in_scope' as const,
    factors_to_consider: [
      {
        factor_id: 'fixture_factor',
        label: 'FIXTURE kategori',
        indicator_group: 'nutrition' as const,
        source_question_ids: ['q01_animal_iron_frequency'],
        evidence: [
          {
            question_id: 'q01_animal_iron_frequency',
            question_number: 1,
            answer: 'Tidak pernah',
          },
        ],
        education: [],
        follow_up: [],
        notes: [],
      },
    ],
    education: [],
    follow_up: [],
    evidence: [],
    notes: ['catatan'],
  })

  it('menerima hasil valid', () => {
    expect(validateScreeningV2Result(fixture()).ok).toBe(true)
  })

  it('menolak contract_version tidak didukung', () => {
    expect(
      validateScreeningV2Result({ ...fixture(), contract_version: 'lama/1.0' }).ok,
    ).toBe(false)
  })

  it('menolak label kosong dan factor_id duplikat', () => {
    const bad = fixture()
    bad.factors_to_consider[0].label = ''
    expect(validateScreeningV2Result(bad).ok).toBe(false)

    const dup = fixture()
    dup.factors_to_consider.push({ ...dup.factors_to_consider[0] })
    expect(validateScreeningV2Result(dup).ok).toBe(false)
  })

  it('menolak evidence dengan question_id asing atau jawaban kosong', () => {
    const unknown = fixture()
    unknown.evidence = [
      { question_id: 'q_lama', question_number: 1, answer: 'Ya' },
    ]
    expect(validateScreeningV2Result(unknown).ok).toBe(false)

    const empty = fixture()
    empty.evidence = [
      { question_id: 'q01_animal_iron_frequency', question_number: 1, answer: '' },
    ]
    expect(validateScreeningV2Result(empty).ok).toBe(false)
  })
})