// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { AuthSession } from '@supabase/supabase-js'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../../src/features/auth/auth-context'
import type { AuthContextValue } from '../../src/features/auth/auth-types'
import { ScreeningDetailPage } from '../../src/pages/ScreeningDetailPage'
import { ScreeningHistoryPage } from '../../src/pages/ScreeningHistoryPage'

const demoSession = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: '00000000-0000-4000-8000-00000000000a',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'uji-a@contoh.test',
    app_metadata: {},
    user_metadata: { display_name: 'Pengguna Uji' },
    identities: [],
    created_at: '2026-12-14T00:00:00.000Z',
  },
} as unknown as AuthSession

const authValue: AuthContextValue = {
  status: 'authenticated',
  session: demoSession,
  user: demoSession.user,
  signIn: async () => ({ ok: true, home: '/dashboard' }),
  signUp: async () => ({ ok: true, requiresEmailConfirmation: false }),
  resendConfirmation: async () => ({ ok: true }),
  signOut: async () => ({ ok: true }),
  requestPasswordReset: async () => ({ ok: true }),
  updatePassword: async () => ({ ok: true }),
}

function renderAt(path: string) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/screening/history" element={<ScreeningHistoryPage />} />
          <Route path="/screening/history/:id" element={<ScreeningDetailPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

const sessionV2 = {
  id: '00000000-0000-4000-8000-0000000000ad',
  status: 'submitted',
  questionnaire_code: 'SIRANI',
  questionnaire_version: '2.0',
  ruleset_version: 'siraniv2-rules/1.0',
  submitted_at: '2026-12-20T05:00:00.000Z',
  created_at: '2026-12-20T05:00:00.000Z',
}

const resultV2 = {
  contract_version: 'sirani-screening/2.0',
  scope: 'in_scope',
  factors_to_consider: [
    {
      factor_id: 'low_iron_intake_variety',
      label: 'Asupan zat besi kurang/pola makan tidak beragam',
      indicator_group: 'nutrition',
      source_question_ids: ['q01_animal_iron_frequency'],
      evidence: [
        {
          question_id: 'q01_animal_iron_frequency',
          question_number: 1,
          answer: 'Tidak pernah',
        },
      ],
      education: ['FIXTURE edukasi zat besi'],
      follow_up: [],
      notes: [],
    },
  ],
  education: ['FIXTURE edukasi zat besi'],
  follow_up: ['FIXTURE anjuran'],
  evidence: [],
  notes: ['Hasil ini bukan diagnosis.'],
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('riwayat skrining V2', () => {
  it('menampilkan empty state saat belum ada catatan', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          items: [],
          pagination: { page: 1, page_size: 10, total: 0 },
        }),
      ),
    )
    renderAt('/screening/history')
    expect(await screen.findByText('Belum ada riwayat skrining')).toBeTruthy()
  })

  it('menampilkan daftar dari backend dan link ke detail', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          items: [
            {
              id: sessionV2.id,
              status: 'submitted',
              questionnaire_code: 'SIRANI',
              questionnaire_version: '2.0',
              ruleset_version: 'siraniv2-rules/1.0',
              submitted_at: '2026-12-20T05:00:00.000Z',
              created_at: '2026-12-20T05:00:00.000Z',
              has_result: true,
            },
          ],
          pagination: { page: 1, page_size: 10, total: 1 },
        }),
      ),
    )
    renderAt('/screening/history')
    expect(await screen.findByText(/Skrining 20 Des/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Buka detail/ })).toHaveProperty(
      'href',
      expect.stringContaining(`/screening/history/${sessionV2.id}`),
    )
    expect(screen.getByText('Hasil tersedia')).toBeTruthy()
  })

  it('menampilkan status hasil dari has_result', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          items: [
            { ...sessionV2, id: 'a', has_result: true },
            { ...sessionV2, id: 'b', has_result: false },
          ],
          pagination: { page: 1, page_size: 10, total: 2 },
        }),
      ),
    )
    renderAt('/screening/history')
    expect(await screen.findByText('Hasil tersedia')).toBeTruthy()
    expect(screen.getByText('Belum ada hasil')).toBeTruthy()
  })

  it('pagination mengubah halaman dan memicu fetch ulang', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          items: [{ ...sessionV2, has_result: true }],
          pagination: { page: 1, page_size: 10, total: 11 },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [{ ...sessionV2, id: 'c', has_result: true }],
          pagination: { page: 2, page_size: 10, total: 11 },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)
    renderAt('/screening/history')
    expect(await screen.findByText('Halaman 1 dari 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))
    expect(await screen.findByText('Halaman 2 dari 2')).toBeTruthy()
    expect(String(fetchMock.mock.calls[1][0])).toContain('page=2')
  })

  it('menampilkan error state dengan tombol muat ulang', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ error: 'Gagal membaca riwayat skrining' }, 500),
      ),
    )
    renderAt('/screening/history')
    expect(await screen.findByText(/Gagal membaca riwayat skrining/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Coba muat ulang' })).toBeTruthy()
  })
})

describe('detail skrining V2', () => {
  it('menampilkan hasil V2 tersimpan', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: sessionV2,
          answers: [],
          result_status: 'available',
          result: resultV2,
        }),
      ),
    )
    renderAt(`/screening/history/${sessionV2.id}`)
    expect(
      await screen.findByRole('heading', { name: 'Penjelasan hasil skrining' }),
    ).toBeTruthy()
    expect(
      screen.getAllByText('Asupan zat besi kurang/pola makan tidak beragam')
        .length,
    ).toBeGreaterThan(0)
    expect(screen.getByText('FIXTURE edukasi zat besi')).toBeTruthy()
    expect(screen.getByText('FIXTURE anjuran')).toBeTruthy()
    expect(screen.getByText('Catatan penting')).toBeTruthy()
  })

  it('menampilkan 30 pertanyaan per kelompok beserta jawaban', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: sessionV2,
          result_status: 'available',
          result: resultV2,
          answers: [
            {
              question_number: 1,
              question_id: 'q01_animal_iron_frequency',
              sub_field: '',
              answer_code: null,
              answer_text: 'Tidak pernah',
              numeric_value: null,
              unit: null,
            },
            {
              question_number: 13,
              question_id: 'q13_menarche_age',
              sub_field: '',
              answer_code: null,
              answer_text: null,
              numeric_value: 13,
              unit: 'tahun',
            },
            {
              question_number: 17,
              question_id: 'q17_heavy_menstrual_practical',
              sub_field: '',
              answer_code: null,
              answer_text: 'Tidak ingin menjawab',
              numeric_value: null,
              unit: null,
            },
          ],
        }),
      ),
    )
    renderAt(`/screening/history/${sessionV2.id}`)
    expect(await screen.findByText('Pola makan dan asupan gizi')).toBeTruthy()
    expect(screen.getByText('Riwayat menstruasi')).toBeTruthy()
    expect(
      screen.getByText(/Dalam 7 hari terakhir, seberapa sering Anda mengonsumsi lauk/),
    ).toBeTruthy()
    expect(screen.getByText('13 tahun')).toBeTruthy()
    expect(screen.getByText('Tidak ingin menjawab')).toBeTruthy()
    expect(screen.getAllByText('Tidak diisi').length).toBeGreaterThan(0)
  })

  it('menampilkan hasil tidak tersedia secara informatif (not_recorded)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: sessionV2,
          answers: [],
          result_status: 'not_recorded',
          result: null,
        }),
      ),
    )
    renderAt(`/screening/history/${sessionV2.id}`)
    expect(
      await screen.findByText('Hasil belum tercatat untuk sesi ini.'),
    ).toBeTruthy()
  })

  it('menampilkan hasil tidak tersedia (unavailable) tanpa detail internal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: sessionV2,
          answers: [],
          result_status: 'unavailable',
          result: null,
        }),
      ),
    )
    renderAt(`/screening/history/${sessionV2.id}`)
    expect(
      await screen.findByText(
        'Hasil untuk sesi ini tidak tersedia atau tidak didukung.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText(/validator/)).toBeNull()
  })

  it('detail yang tidak ditemukan menampilkan error dengan tombol muat ulang', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ error: 'Sesi skrining tidak ditemukan' }, 404),
      ),
    )
    renderAt(`/screening/history/${sessionV2.id}`)
    expect(
      await screen.findByText('Sesi skrining tidak ditemukan'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Coba muat ulang' })).toBeTruthy()
  })
})