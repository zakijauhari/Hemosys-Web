// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ScreeningExplanationView } from '../../src/features/screening/ScreeningExplanationView'

const screeningId = '00000000-0000-4000-8000-0000000000aa'

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

function deterministicBody() {
  return {
    explanation_source: 'deterministic',
    summary: 'Ringkasan otomatis dari hasil skrining.',
    findings_explained: [
      {
        finding_code: 'reported_frequent_fatigue',
        explanation: 'Kamu melaporkan sering lelah. Ini tidak memastikan diagnosis.',
      },
    ],
    education_links: ['mengenal-anemia'],
    next_steps: ['REC-CARE-001'],
    consistency_notes: ['Jawaban TTD perlu diklarifikasi.'],
    disclaimer: 'Hasil ini merupakan skrining awal, bukan diagnosis.',
  }
}

function aiBody() {
  return {
    ...deterministicBody(),
    explanation_source: 'ai',
    summary: 'Ringkasan dari bantuan AI.',
  }
}

function renderView() {
  return render(
    <MemoryRouter>
      <ScreeningExplanationView token="token" screeningId={screeningId} />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ScreeningExplanationView', () => {
  it('menampilkan loading state tanpa menghilangkan konteks hasil', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => undefined)),
    )
    renderView()
    expect(screen.getByRole('status').textContent).toContain(
      'Menyiapkan penjelasan',
    )
    expect(screen.getByRole('status').textContent).toContain(
      'Hasil skrining tetap tersedia',
    )
  })

  it('menyajikan narasi sebagai penjelasan utama tanpa label sumber', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse(deterministicBody())),
    )
    renderView()
    expect(
      await screen.findByText('Ringkasan otomatis dari hasil skrining.'),
    ).toBeTruthy()
    expect(
      screen.getByText(/Kamu melaporkan sering lelah/),
    ).toBeTruthy()
    expect(
      screen.getByRole('link', { name: /Mengenal Anemia/ }),
    ).toHaveProperty('href', expect.stringContaining('/education/mengenal-anemia'))
    expect(screen.getByText(/Bicarakan keluhan/)).toBeTruthy()
    expect(screen.getByText(/Jawaban TTD perlu diklarifikasi/)).toBeTruthy()
    expect(screen.getByText(/bukan diagnosis/)).toBeTruthy()
    expect(screen.queryByText('REC-CARE-001')).toBeNull()
    expect(screen.queryByText('Penjelasan otomatis')).toBeNull()
    expect(screen.queryByText('Dibuat dengan bantuan AI')).toBeNull()
    expect(screen.queryByText(/tanpa AI/i)).toBeNull()
  })

  it('tidak membedakan narasi untuk sumber ai', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(aiBody())))
    renderView()
    expect(
      await screen.findByText('Ringkasan dari bantuan AI.'),
    ).toBeTruthy()
    expect(screen.queryByText('Dibuat dengan bantuan AI')).toBeNull()
    expect(screen.queryByText('Penjelasan otomatis')).toBeNull()
  })

  it('menampilkan error aman dan retry untuk kegagalan server', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'gagal' }, 500))
      .mockResolvedValueOnce(jsonResponse(deterministicBody()))
    vi.stubGlobal('fetch', fetchMock)

    renderView()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText(/Hasil skrining tetap dapat dilihat/)).toBeTruthy()

    fireEvent.click(
      screen.getByRole('button', { name: /Coba muat ulang penjelasan/ }),
    )
    expect(
      await screen.findByText('Ringkasan otomatis dari hasil skrining.'),
    ).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('tidak menampilkan retry untuk sesi tanpa penjelasan', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ error: 'belum ada' }, 409)),
    )
    renderView()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText(/Penjelasan belum tersedia/)).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: /Coba muat ulang penjelasan/ }),
    ).toBeNull()
  })

  it('memakai struktur aksesibel untuk penjelasan', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse(deterministicBody())),
    )
    renderView()
    await screen.findByText('Penjelasan hasil skrining')
    expect(
      screen.getByRole('heading', { name: 'Penjelasan hasil skrining' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'Penjelasan temuan' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'Langkah berikutnya' }),
    ).toBeTruthy()
  })
})