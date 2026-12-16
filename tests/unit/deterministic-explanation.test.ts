import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildDeterministicExplanation,
  DETERMINISTIC_EDUCATION_SLUGS,
  DETERMINISTIC_NEXT_STEP_IDS,
} from '../../functions/api/ai/_lib/deterministic'
import { REQUIRED_DISCLAIMER } from '../../functions/api/ai/_lib/output'
import type {
  ConsistencyWarning,
  InScopeScreeningResult,
  OutOfScopeScreeningResult,
  ScreeningFinding,
} from '../../src/features/screening/rule-engine'

afterEach(() => {
  vi.unstubAllGlobals()
})

function inScope(
  overrides: Partial<InScopeScreeningResult> = {},
): InScopeScreeningResult {
  return {
    scope_status: 'in_scope',
    data_status: 'ready',
    screening_summary: 'no_specific_findings',
    hb_assessment: 'not_available',
    pregnancy_status: 'not_assessed',
    findings: [],
    consistency_warnings: [],
    follow_up: 'general_education',
    ...overrides,
  }
}

function outOfScope(): OutOfScopeScreeningResult {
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

const ALL_FINDINGS: ScreeningFinding[] = [
  'reported_symptom_cluster',
  'reported_frequent_fatigue',
  'reported_frequent_low_energy',
  'reported_frequent_dizziness_or_headache',
  'reported_frequent_concentration_difficulty',
  'lower_reported_animal_protein_frequency',
  'lower_reported_vegetable_or_fruit_frequency',
  'reported_dietary_risk_pattern',
  'reported_frequent_tea_coffee_near_meals',
  'reported_irregular_menstruation',
  'reported_heavier_or_longer_menstruation',
  'reported_never_received_ttd',
  'reported_ttd_adherence_gap',
]

describe('buildDeterministicExplanation', () => {
  it('menghasilkan output lengkap dengan sumber deterministik', () => {
    const output = buildDeterministicExplanation(inScope())
    expect(Object.keys(output).sort()).toEqual([
      'consistency_notes',
      'disclaimer',
      'education_links',
      'explanation_source',
      'findings_explained',
      'next_steps',
      'summary',
    ])
    expect(output.explanation_source).toBe('deterministic')
    expect(output.disclaimer).toBe(REQUIRED_DISCLAIMER)
  })

  it('menjelaskan Hb di bawah rujukan ringan tanpa diagnosis', () => {
    const output = buildDeterministicExplanation(
      inScope({
        hb_assessment: 'below_reference_mild',
        screening_summary: 'findings_reported',
        follow_up: 'discuss_with_health_worker',
      }),
    )
    expect(output.summary).toContain('di bawah ambang rujukan')
    expect(output.summary.toLowerCase()).not.toContain('kamu anemia')
    expect(output.next_steps).toContain('REC-CARE-003')
  })

  it('menjelaskan Hb di bawah rujukan sedang', () => {
    const output = buildDeterministicExplanation(
      inScope({
        hb_assessment: 'below_reference_moderate',
        screening_summary: 'findings_reported',
        follow_up: 'discuss_with_health_worker',
      }),
    )
    expect(output.summary).toContain('kategori sedang secara deskriptif')
  })

  it('menjelaskan Hb berat dan mengarahkan asesmen klinis', () => {
    const output = buildDeterministicExplanation(
      inScope({
        hb_assessment: 'below_reference_severe',
        screening_summary: 'findings_reported',
        follow_up: 'clinical_assessment_recommended',
      }),
    )
    expect(output.summary).toContain('kategori berat secara deskriptif')
    expect(output.summary).toContain('bukan kegawatdaruratan otomatis')
    expect(output.next_steps).toContain('REC-CARE-004')
  })

  it('tidak menyebut Hb pada/atas rujukan sebagai normal', () => {
    const output = buildDeterministicExplanation(
      inScope({ hb_assessment: 'at_or_above_reference' }),
    )
    expect(output.summary).toContain('pada atau di atas ambang rujukan')
    expect(output.summary).not.toContain('Hb normal')
    expect(output.summary).toContain('bukan kepastian bebas anemia')
  })

  it('menjelaskan Hb tidak tersedia sebagai belum diketahui', () => {
    const output = buildDeterministicExplanation(
      inScope({ hb_assessment: 'not_available' }),
    )
    expect(output.summary).toContain('belum tersedia')
    expect(output.summary).toContain('bukan berarti Hb normal')
    expect(output.next_steps).toContain('REC-HB-001')
  })

  it('menjelaskan Hb invalid tanpa interpretasi', () => {
    const output = buildDeterministicExplanation(
      inScope({ hb_assessment: 'invalid' }),
    )
    expect(output.summary).toContain('tidak dapat dibaca')
    expect(output.summary).toContain('bukan hasil Hb normal')
    expect(output.next_steps).toContain('REC-HB-002')
  })

  it('menjelaskan Hb unverified tanpa menganggap normal', () => {
    const output = buildDeterministicExplanation(
      inScope({ hb_assessment: 'unverified' }),
    )
    expect(output.summary).toContain('belum terkonfirmasi')
    expect(output.summary).toContain('tidak dianggap normal')
    expect(output.next_steps).toContain('REC-HB-002')
  })

  it('menjelaskan kelompok gejala Q4-Q6 dengan benar', () => {
    const findings: ScreeningFinding[] = [
      'reported_frequent_fatigue',
      'reported_frequent_low_energy',
      'reported_frequent_dizziness_or_headache',
      'reported_frequent_concentration_difficulty',
    ]
    const output = buildDeterministicExplanation(
      inScope({
        findings,
        screening_summary: 'findings_reported',
        follow_up: 'discuss_with_health_worker',
      }),
    )
    expect(output.findings_explained.map((f) => f.finding_code)).toEqual(findings)
    expect(output.next_steps).toContain('REC-CARE-001')
    expect(output.education_links).toContain('mengenal-anemia')
  })

  it('menjelaskan keluhan menstruasi tanpa label diagnosis', () => {
    const output = buildDeterministicExplanation(
      inScope({
        findings: ['reported_heavier_or_longer_menstruation'],
        screening_summary: 'findings_reported',
        follow_up: 'discuss_with_health_worker',
      }),
    )
    const explanation = output.findings_explained[0]?.explanation ?? ''
    expect(explanation).toContain('bukan label diagnosis')
    expect(explanation).not.toContain('kamu mengalami heavy menstrual bleeding')
    expect(output.next_steps).toContain('REC-CARE-002')
    expect(output.education_links).toContain('menstruasi-kesehatan-remaja')
  })

  it('menjelaskan faktor pola makan tanpa menyatakan defisiensi', () => {
    const output = buildDeterministicExplanation(
      inScope({
        findings: [
          'lower_reported_animal_protein_frequency',
          'reported_dietary_risk_pattern',
        ],
        screening_summary: 'findings_reported',
        follow_up: 'discuss_with_health_worker',
      }),
    )
    const text = JSON.stringify(output)
    expect(text).toContain('bukan bukti')
    expect(text).not.toContain('kamu kekurangan zat besi')
    expect(output.education_links).toContain('makanan-sumber-zat-besi')
    expect(output.next_steps).toContain('REC-DIET-001')
    expect(output.next_steps).toContain('REC-DIET-002')
  })

  it('menjelaskan riwayat TTD tanpa menyimpulkan status Hb', () => {
    const output = buildDeterministicExplanation(
      inScope({
        findings: [
          'reported_never_received_ttd',
          'reported_ttd_adherence_gap',
        ],
        screening_summary: 'findings_reported',
      }),
    )
    const text = JSON.stringify(output)
    expect(text).toContain('bukan bukti Hb rendah maupun Hb normal')
    expect(output.education_links).toContain('tablet-tambah-darah')
    expect(output.next_steps).toContain('REC-TTD-001')
    expect(output.next_steps).toContain('REC-TTD-002')
  })

  it('menyatakan antropometri tidak dipakai untuk menyimpulkan anemia', () => {
    const output = buildDeterministicExplanation(
      inScope({ findings: [], screening_summary: 'no_specific_findings' }),
    )
    expect(output.summary).toContain('pengukuran tubuh tidak dipakai')
    expect(output.summary.toLowerCase()).not.toContain('bmi')
  })

  it('menjelaskan keterbatasan saat data tidak lengkap', () => {
    const output = buildDeterministicExplanation(
      inScope({
        data_status: 'insufficient',
        screening_summary: 'insufficient_data',
      }),
    )
    expect(output.summary).toContain('belum lengkap')
    expect(output.next_steps).toContain('REC-GEN-002')
  })

  it('menjelaskan consistency warnings tanpa mengubah findings', () => {
    const warnings: ConsistencyWarning[] = [
      'menstruation_consistency_warning',
      'ttd_consistency_warning',
      'hb_consistency_warning',
    ]
    const output = buildDeterministicExplanation(
      inScope({
        findings: ['reported_frequent_fatigue'],
        screening_summary: 'findings_reported',
        consistency_warnings: warnings,
      }),
    )
    expect(output.consistency_notes).toHaveLength(3)
    expect(output.findings_explained.map((f) => f.finding_code)).toEqual([
      'reported_frequent_fatigue',
    ])
  })

  it('menangani hasil tanpa findings', () => {
    const output = buildDeterministicExplanation(
      inScope({ findings: [], screening_summary: 'no_specific_findings' }),
    )
    expect(output.findings_explained).toEqual([])
    expect(output.summary).toContain('Tidak ada temuan spesifik')
  })

  it('menangani hasil out_of_scope sebagai pesan administratif', () => {
    const output = buildDeterministicExplanation(outOfScope())
    expect(output.findings_explained).toEqual([])
    expect(output.education_links).toEqual([])
    expect(output.next_steps).toEqual(['REC-GEN-003'])
    expect(output.summary).toContain('di luar cakupan')
    expect(output.summary).toContain('tidak menampilkan interpretasi')
  })

  it('mempertahankan finding code yang belum dikenal', () => {
    const unknown = 'unknown_future_finding' as ScreeningFinding
    const output = buildDeterministicExplanation(
      inScope({
        findings: [unknown],
        screening_summary: 'findings_reported',
      }),
    )
    expect(output.findings_explained).toHaveLength(1)
    expect(output.findings_explained[0]?.finding_code).toBe(unknown)
    expect(output.findings_explained[0]?.explanation).toContain(
      'belum memiliki template',
    )
  })

  it('mewakili semua findings tepat sekali dan tidak menambah finding baru', () => {
    const output = buildDeterministicExplanation(
      inScope({
        findings: ALL_FINDINGS,
        screening_summary: 'findings_reported',
      }),
    )
    expect(output.findings_explained.map((f) => f.finding_code)).toEqual(
      ALL_FINDINGS,
    )
    expect(new Set(output.findings_explained.map((f) => f.finding_code)).size).toBe(
      ALL_FINDINGS.length,
    )
  })

  it('hanya memakai education link dari allowlist', () => {
    const output = buildDeterministicExplanation(
      inScope({
        findings: ALL_FINDINGS,
        screening_summary: 'findings_reported',
        hb_assessment: 'below_reference_moderate',
        follow_up: 'discuss_with_health_worker',
      }),
    )
    expect(output.education_links.length).toBeGreaterThan(0)
    for (const link of output.education_links) {
      expect(DETERMINISTIC_EDUCATION_SLUGS).toContain(link)
    }
  })

  it('hanya memakai next step dari katalog', () => {
    const output = buildDeterministicExplanation(
      inScope({
        data_status: 'insufficient',
        findings: ALL_FINDINGS,
        screening_summary: 'findings_reported',
        hb_assessment: 'below_reference_severe',
        follow_up: 'clinical_assessment_recommended',
      }),
    )
    for (const step of output.next_steps) {
      expect(DETERMINISTIC_NEXT_STEP_IDS).toContain(step)
    }
  })

  it('tidak menghasilkan diagnosis, skor, atau dosis', () => {
    const output = buildDeterministicExplanation(
      inScope({
        findings: ALL_FINDINGS,
        screening_summary: 'findings_reported',
        hb_assessment: 'below_reference_moderate',
        follow_up: 'discuss_with_health_worker',
      }),
    )
    const text = JSON.stringify(output).toLowerCase()
    for (const forbidden of [
      'kamu anemia',
      'kamu mengalami anemia',
      'skor risiko',
      'tingkat keparahan',
      'dosis',
      'mg ',
      'tablet per hari',
    ]) {
      expect(text).not.toContain(forbidden)
    }
  })

  it('berjalan tanpa network', () => {
    vi.stubGlobal('fetch', () => {
      throw new Error('network tidak boleh dipakai')
    })
    const output = buildDeterministicExplanation(
      inScope({ findings: ALL_FINDINGS, screening_summary: 'findings_reported' }),
    )
    expect(output.explanation_source).toBe('deterministic')
    expect(output.findings_explained).toHaveLength(ALL_FINDINGS.length)
  })

  it('tidak mengubah objek hasil rule engine', () => {
    const result = inScope({
      findings: ['reported_frequent_fatigue'],
      consistency_warnings: ['ttd_consistency_warning'],
      screening_summary: 'findings_reported',
    })
    const snapshot = JSON.parse(JSON.stringify(result))
    buildDeterministicExplanation(result)
    expect(JSON.parse(JSON.stringify(result))).toEqual(snapshot)
  })
})
