import { describe, expect, it } from 'vitest'
import { buildAiV2Input } from '../../functions/api/ai/_lib/v2'
import { SCREENING_V2_CONTRACT_VERSION } from '../../src/features/screening/v2/result-contract'

// FIXTURE UJI, bukan hasil klinis.
const fixture = {
  contract_version: SCREENING_V2_CONTRACT_VERSION,
  scope: 'in_scope' as const,
  factors_to_consider: [
    {
      factor_id: 'FIXTURE_factor',
      label: 'FIXTURE kategori',
      indicator_group: 'nutrition' as const,
      source_question_ids: ['q01_animal_iron_frequency'],
      evidence: [
        {
          question_id: 'q01_animal_iron_frequency',
          question_number: 1,
          answer: 'FIXTURE jawaban mentah',
        },
      ],
      education: ['FIXTURE edukasi faktor'],
      follow_up: ['FIXTURE anjuran faktor'],
      notes: ['FIXTURE catatan faktor'],
    },
  ],
  education: ['FIXTURE edukasi'],
  follow_up: ['FIXTURE anjuran'],
  evidence: [
    {
      question_id: 'q01_animal_iron_frequency',
      question_number: 1,
      answer: 'FIXTURE jawaban mentah',
    },
  ],
  notes: ['Hasil ini bukan diagnosis.'],
}

describe('buildAiV2Input', () => {
  it('memetakan faktor, edukasi, anjuran, catatan', () => {
    const input = buildAiV2Input(fixture)
    expect(input.factors).toEqual([
      {
        factor_id: 'FIXTURE_factor',
        label: 'FIXTURE kategori',
        evidence: [{ question_number: 1, answer: 'FIXTURE jawaban mentah' }],
        education: ['FIXTURE edukasi faktor'],
        follow_up: ['FIXTURE anjuran faktor'],
        notes: ['FIXTURE catatan faktor'],
      },
    ])
    expect(input.education).toEqual(['FIXTURE edukasi'])
    expect(input.follow_up).toEqual(['FIXTURE anjuran'])
    expect(input.notes).toEqual(['Hasil ini bukan diagnosis.'])
  })

  it('tidak mengirim identitas pengguna', () => {
    const serialized = JSON.stringify(buildAiV2Input(fixture))
    expect(serialized).not.toMatch(/email|user_id|display_name|password/i)
  })
})