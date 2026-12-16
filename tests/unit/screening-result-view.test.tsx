// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  ScreeningResultStatusNotice,
  ScreeningResultView,
} from '../../src/features/screening/ScreeningResultView'

const inScopeResult = {
  scope_status: 'in_scope',
  data_status: 'contradictory_warning',
  screening_summary: 'findings_reported',
  hb_assessment: 'below_reference_mild',
  pregnancy_status: 'not_assessed',
  findings: ['reported_frequent_fatigue', 'reported_irregular_menstruation'],
  consistency_warnings: ['ttd_consistency_warning'],
  follow_up: 'discuss_with_health_worker',
}

afterEach(() => {
  cleanup()
})

describe('ScreeningResultView', () => {
  it('menampilkan seluruh bagian hasil in-scope yang berlaku', () => {
    render(<ScreeningResultView result={inScopeResult as never} />)

    expect(screen.getByRole('heading', { name: 'Ringkasan skrining' })).toBeTruthy()
    expect(screen.getByText('Ringkasan')).toBeTruthy()
    expect(screen.getByText('Hasil Hemoglobin (Hb)')).toBeTruthy()
    expect(screen.getByText('Temuan yang dilaporkan')).toBeTruthy()
    expect(screen.getByText('Catatan konsistensi jawaban')).toBeTruthy()
    expect(screen.getByText('Tindak lanjut')).toBeTruthy()
    expect(screen.getByText(/sering merasa cepat lelah/)).toBeTruthy()
    expect(screen.getByText(/siklus menstruasi yang tidak teratur/)).toBeTruthy()
    expect(screen.getByText(/TTD \(Q16\/Q17\) perlu diklarifikasi/)).toBeTruthy()
    expect(screen.getByText(/Diskusikan keluhan atau hasil ini/)).toBeTruthy()
    expect(screen.getByText(/Status kehamilan tidak dinilai/)).toBeTruthy()
  })

  it('menampilkan hasil out-of-scope sebagai pesan administratif saja', () => {
    render(
      <ScreeningResultView
        result={{
          scope_status: 'out_of_scope',
          data_status: 'not_assessed',
          screening_summary: 'not_applicable',
          hb_assessment: 'not_assessed',
          pregnancy_status: 'not_assessed',
          findings: [],
          consistency_warnings: [],
          follow_up: 'not_applicable',
        }}
      />,
    )

    expect(screen.getByText('Skrining ini tidak dapat dinilai')).toBeTruthy()
    expect(screen.getByText(/pesan administratif/)).toBeTruthy()
    expect(screen.queryByText('Hasil Hemoglobin (Hb)')).toBeNull()
    expect(screen.queryByText('Tindak lanjut')).toBeNull()
    expect(screen.queryByText('Ringkasan skrining')).toBeNull()
  })

  it('memetakan kode finding ke label pengguna yang aman', () => {
    render(
      <ScreeningResultView
        result={{
          ...inScopeResult,
          findings: ['reported_frequent_low_energy'],
          consistency_warnings: [],
        } as never}
      />,
    )

    expect(screen.getByText(/sering merasa lemas atau kurang bertenaga/)).toBeTruthy()
  })

  it('tidak mengarang makna klinis untuk kode finding yang tidak dikenal', () => {
    render(
      <ScreeningResultView
        result={{
          ...inScopeResult,
          findings: ['kode_tidak_dikenal'],
          consistency_warnings: [],
        } as never}
      />,
    )

    expect(
      screen.getByText(/belum memiliki penjelasan tampilan pada versi ini/),
    ).toBeTruthy()
    expect(screen.queryByText('kode_tidak_dikenal')).toBeNull()
    expect(screen.queryByText(/kamu pasti anemia/)).toBeNull()
  })

  it('menampilkan peringatan konsistensi secara aman', () => {
    render(
      <ScreeningResultView
        result={{
          ...inScopeResult,
          findings: [],
          consistency_warnings: ['menstruation_consistency_warning'],
        } as never}
      />,
    )

    expect(
      screen.getByText(/Jawaban tentang menstruasi \(Q2\/Q3\) perlu diklarifikasi/),
    ).toBeTruthy()
  })

  it('tidak memakai wording diagnosis', () => {
    render(<ScreeningResultView result={inScopeResult as never} />)

    expect(screen.getByText(/bukan diagnosis medis/)).toBeTruthy()
    expect(screen.queryByText(/kamu pasti anemia/)).toBeNull()
    expect(screen.queryByText(/kamu menderita anemia/)).toBeNull()
    expect(screen.queryByText(/pasti anemia/)).toBeNull()
  })

  it('menampilkan not_recorded dan unavailable sebagai status aman', () => {
    const { rerender } = render(
      <ScreeningResultStatusNotice status="not_recorded" />,
    )
    expect(screen.getByText(/tidak memiliki hasil skrining tersimpan/)).toBeTruthy()

    rerender(<ScreeningResultStatusNotice status="unavailable" />)
    expect(screen.getByText(/tidak dapat ditampilkan saat ini/)).toBeTruthy()
  })
})
