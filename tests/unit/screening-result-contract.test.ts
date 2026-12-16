import { describe, expect, it } from 'vitest'
import { createEmptyAnswers, type QuestionnaireAnswers } from '../../src/features/screening/questionnaire'
import { evaluateScreening } from '../../src/features/screening/rule-engine'
import {
  isSupportedResultContractVersion,
  validateScreeningResult,
} from '../../src/features/screening/result-contract'
import { RESULT_CONTRACT_VERSION } from '../../src/features/screening/version'

type JsonObject = Record<string, unknown>

const REQUIRED_FIELDS = [
  'scope_status',
  'data_status',
  'screening_summary',
  'hb_assessment',
  'pregnancy_status',
  'findings',
  'consistency_warnings',
  'follow_up',
] as const

function inScopeResult(overrides: JsonObject = {}): JsonObject {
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

function outOfScopeResult(overrides: JsonObject = {}): JsonObject {
  return {
    scope_status: 'out_of_scope',
    data_status: 'not_assessed',
    screening_summary: 'not_applicable',
    hb_assessment: 'not_assessed',
    pregnancy_status: 'not_assessed',
    findings: [],
    consistency_warnings: [],
    follow_up: 'not_applicable',
    ...overrides,
  }
}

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

describe('validateScreeningResult', () => {
  it('menerima hasil in-scope valid', () => {
    const payload = inScopeResult({
      findings: ['reported_frequent_fatigue'],
      consistency_warnings: ['ttd_consistency_warning'],
      screening_summary: 'findings_reported',
      follow_up: 'discuss_with_health_worker',
    })

    const validation = validateScreeningResult(payload, RESULT_CONTRACT_VERSION)

    expect(validation).toEqual({ status: 'valid', result: payload })
  })

  it('menerima hasil out-of-scope valid', () => {
    const payload = outOfScopeResult()

    const validation = validateScreeningResult(payload, RESULT_CONTRACT_VERSION)

    expect(validation).toEqual({ status: 'valid', result: payload })
  })

  it('menolak setiap field wajib yang hilang', () => {
    for (const field of REQUIRED_FIELDS) {
      const payload = inScopeResult()
      delete payload[field]

      expect(validateScreeningResult(payload, RESULT_CONTRACT_VERSION).status).toBe(
        'invalid',
      )
    }
  })

  it('menolak nilai enum yang tidak dikenal', () => {
    const cases: Array<[string, unknown]> = [
      ['scope_status', 'other'],
      ['data_status', 'not_assessed'],
      ['screening_summary', 'done'],
      ['hb_assessment', 'normal'],
      ['pregnancy_status', 'not_pregnant'],
      ['follow_up', 'urgent'],
    ]

    for (const [field, value] of cases) {
      const payload = inScopeResult({ [field]: value })

      expect(validateScreeningResult(payload, RESULT_CONTRACT_VERSION).status).toBe(
        'invalid',
      )
    }
  })

  it('menolak elemen findings yang tidak ada di daftar kode', () => {
    const payload = inScopeResult({
      findings: ['reported_frequent_fatigue', 'not_a_finding'],
    })

    expect(validateScreeningResult(payload, RESULT_CONTRACT_VERSION).status).toBe(
      'invalid',
    )
  })

  it('menolak elemen consistency_warnings yang tidak ada di daftar kode', () => {
    const payload = inScopeResult({
      consistency_warnings: ['ttd_consistency_warning', 'other_warning'],
    })

    expect(validateScreeningResult(payload, RESULT_CONTRACT_VERSION).status).toBe(
      'invalid',
    )
  })

  it('menolak findings/warnings yang bukan array kode string', () => {
    const cases: JsonObject[] = [
      inScopeResult({ findings: 'reported_frequent_fatigue' }),
      inScopeResult({ findings: {} }),
      inScopeResult({ findings: [1] }),
      inScopeResult({ consistency_warnings: 'ttd_consistency_warning' }),
      inScopeResult({ consistency_warnings: [null] }),
    ]

    for (const payload of cases) {
      expect(validateScreeningResult(payload, RESULT_CONTRACT_VERSION).status).toBe(
        'invalid',
      )
    }
  })

  it('menolak kombinasi scope dan data-status yang tidak konsisten', () => {
    const cases: JsonObject[] = [
      outOfScopeResult({ data_status: 'ready' }),
      outOfScopeResult({ hb_assessment: 'not_available' }),
      outOfScopeResult({ follow_up: 'general_education' }),
      outOfScopeResult({ findings: ['reported_frequent_fatigue'] }),
      outOfScopeResult({ consistency_warnings: ['ttd_consistency_warning'] }),
      inScopeResult({ data_status: 'not_assessed' }),
      inScopeResult({ screening_summary: 'not_applicable' }),
      inScopeResult({ hb_assessment: 'not_assessed' }),
      inScopeResult({ follow_up: 'not_applicable' }),
      inScopeResult({ pregnancy_status: 'not_pregnant' }),
    ]

    for (const payload of cases) {
      expect(validateScreeningResult(payload, RESULT_CONTRACT_VERSION).status).toBe(
        'invalid',
      )
    }
  })

  it('menandai versi kontrak mayor yang tidak didukung', () => {
    const cases = [
      'hemosys-result/2.0',
      'hemosys-result/0.9',
      'hemosys-result/1',
      'other-result/1.0',
      null,
      undefined,
    ]

    for (const version of cases) {
      expect(validateScreeningResult(inScopeResult(), version).status).toBe(
        'unsupported_version',
      )
    }
  })

  it('mengabaikan field tambahan pada versi minor yang didukung', () => {
    const extra = inScopeResult({ future_field: true })
    const futureMinor = inScopeResult({ another_extra: 'x' })

    expect(validateScreeningResult(extra, RESULT_CONTRACT_VERSION).status).toBe(
      'valid',
    )
    expect(validateScreeningResult(futureMinor, 'hemosys-result/1.7').status).toBe(
      'valid',
    )
  })

  it('menolak null, primitif, dan array sebagai hasil', () => {
    for (const value of [null, 'string', 123, true, []]) {
      expect(validateScreeningResult(value, RESULT_CONTRACT_VERSION).status).toBe(
        'invalid',
      )
    }
  })

  it('menerima hasil dari evaluateScreening', () => {
    const inScope = evaluateScreening(completeAnswers())
    const outOfScope = evaluateScreening({ ...createEmptyAnswers(), q1: 11 })

    expect(validateScreeningResult(inScope, RESULT_CONTRACT_VERSION).status).toBe(
      'valid',
    )
    expect(
      validateScreeningResult(outOfScope, RESULT_CONTRACT_VERSION).status,
    ).toBe('valid')
    expect(Object.keys(inScope)).not.toContain('engine_version')
    expect(Object.keys(inScope)).not.toContain('ruleset_version')
    expect(Object.keys(inScope)).not.toContain('contract_version')
  })

  it('tidak membocorkan konten mentah lewat hasil validasi', () => {
    const secret = 'kehamilan-rahasia-9.9'
    const payload = inScopeResult({ findings: [secret] })

    const validation = validateScreeningResult(payload, RESULT_CONTRACT_VERSION)

    expect(validation).toEqual({ status: 'invalid' })
    expect(JSON.stringify(validation)).not.toContain(secret)
  })
})

describe('isSupportedResultContractVersion', () => {
  it('menerima versi mayor 1 dan menolak versi lain', () => {
    expect(isSupportedResultContractVersion('hemosys-result/1.0')).toBe(true)
    expect(isSupportedResultContractVersion('hemosys-result/1.7')).toBe(true)
    expect(isSupportedResultContractVersion('hemosys-result/2.0')).toBe(false)
    expect(isSupportedResultContractVersion('hemosys-result/1')).toBe(false)
    expect(isSupportedResultContractVersion(null)).toBe(false)
  })
})
