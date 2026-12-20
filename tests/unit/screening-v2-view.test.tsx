// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ScreeningV2ResultView } from '../../src/features/screening/v2/ScreeningV2ResultView'
import { evaluateScreeningV2 } from '../../src/features/screening/v2/rule-engine'
import { SCREENING_V2_CONTRACT_VERSION } from '../../src/features/screening/v2/result-contract'

afterEach(cleanup)

// FIXTURE UJI: struktur buatan untuk menguji tampilan, BUKAN hasil klinis.
function fixtureWithFactor() {
  return {
    contract_version: SCREENING_V2_CONTRACT_VERSION,
    scope: 'in_scope' as const,
    factors_to_consider: [
      {
        factor_id: 'FIXTURE_factor_uji',
        label: 'FIXTURE kategori uji',
        indicator_group: 'nutrition' as const,
        source_question_ids: ['q01_animal_iron_frequency'],
        evidence: [
          {
            question_id: 'q01_animal_iron_frequency',
            question_number: 1,
            answer: 'FIXTURE jawaban',
          },
        ],
        education: ['FIXTURE edukasi'],
        follow_up: ['FIXTURE anjuran'],
        notes: ['FIXTURE catatan faktor'],
      },
    ],
    education: ['FIXTURE edukasi'],
    follow_up: ['FIXTURE anjuran'],
    evidence: [],
    notes: ['Hasil ini bukan diagnosis dan tidak memastikan Anda anemia atau bebas anemia.'],
  }
}

describe('ScreeningV2ResultView', () => {
  it('menampilkan urutan bagian dan keadaan netral tanpa faktor', () => {
    const result = evaluateScreeningV2({})
    render(<ScreeningV2ResultView result={result} />)
    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent)
    expect(headings).toEqual([
      'Penjelasan hasil skrining',
      'Faktor yang perlu diperhatikan',
      'Edukasi',
      'Anjuran konsultasi/pemeriksaan',
      'Catatan penting',
    ])
    expect(screen.getAllByText(/belum ada faktor tertentu/i).length).toBeGreaterThan(0)
    expect(document.body.textContent).not.toMatch(/skor|kategori risiko/i)
  })

  it('merender faktor, edukasi, dan anjuran dari hasil (fixture uji)', () => {
    render(<ScreeningV2ResultView result={fixtureWithFactor()} />)
    expect(screen.getByText('FIXTURE kategori uji')).toBeTruthy()
    expect(
      screen.getByText(
        'Terdapat 1 faktor yang perlu diperhatikan berdasarkan jawaban yang diberikan.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText(/belum ada faktor tertentu/i)).toBeNull()
    expect(screen.getAllByText('FIXTURE edukasi').length).toBeGreaterThan(0)
    expect(screen.getAllByText('FIXTURE anjuran').length).toBeGreaterThan(0)
    expect(screen.getByText(/bukan diagnosis/i)).toBeTruthy()
  })

  it('memakai narasi sebagai penjelasan utama bila diberikan', () => {
    render(
      <ScreeningV2ResultView
        result={evaluateScreeningV2({})}
        narrative="Narasi penjelasan hasil."
      />,
    )
    expect(screen.getByText('Narasi penjelasan hasil.')).toBeTruthy()
  })
})