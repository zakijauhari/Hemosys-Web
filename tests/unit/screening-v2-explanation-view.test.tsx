// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ScreeningV2ExplanationView } from '../../src/features/screening/v2/ScreeningV2ExplanationView'

const screeningId = '00000000-0000-4000-8000-0000000000aa'

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ScreeningV2ExplanationView', () => {
  it('menampilkan pesan bila consent AI belum diberikan (deterministik)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          explanation_source: 'deterministic',
          summary: 'Ringkasan otomatis.',
          factors_narrated: [],
          disclaimer: 'Hasil ini merupakan skrining awal, bukan diagnosis.',
          consent_granted: false,
        }),
      ),
    )
    render(
      <ScreeningV2ExplanationView token="token" screeningId={screeningId} />,
    )
    expect(
      await screen.findByText(/Narasi AI belum aktif karena persetujuan/i),
    ).toBeTruthy()
    expect(screen.getByText('Penjelasan otomatis')).toBeTruthy()
    expect(screen.getByText('Ringkasan otomatis.')).toBeTruthy()
  })

  it('menampilkan narasi AI untuk faktor', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          explanation_source: 'ai',
          summary: 'Narasi AI.',
          factors_narrated: [
            {
              factor_id: 'tea_coffee_near_meals',
              explanation: 'Minum teh dekat makan perlu diperhatikan.',
            },
          ],
          disclaimer: 'Hasil ini merupakan skrining awal, bukan diagnosis.',
          consent_granted: true,
        }),
      ),
    )
    render(
      <ScreeningV2ExplanationView token="token" screeningId={screeningId} />,
    )
    expect(await screen.findByText('Narasi AI.')).toBeTruthy()
    expect(screen.getByText('Dijelaskan oleh AI')).toBeTruthy()
    expect(
      screen.getByText('Minum teh dekat makan perlu diperhatikan.'),
    ).toBeTruthy()
    expect(screen.getByText('Sering minum teh/kopi berdekatan dengan makan')).toBeTruthy()
  })

  it('menampilkan error dan tombol muat ulang', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'gagal' }, 500))
      .mockResolvedValueOnce(
        jsonResponse({
          explanation_source: 'deterministic',
          summary: 'Ringkasan setelah muat ulang.',
          factors_narrated: [],
          disclaimer: 'Hasil ini merupakan skrining awal, bukan diagnosis.',
          consent_granted: true,
        }),
      )
    vi.stubGlobal('fetch', fetchMock)
    render(
      <ScreeningV2ExplanationView token="token" screeningId={screeningId} />,
    )
    expect(await screen.findByRole('alert')).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', { name: /Coba muat ulang penjelasan/i }),
    )
    expect(
      await screen.findByText('Ringkasan setelah muat ulang.'),
    ).toBeTruthy()
  })
})