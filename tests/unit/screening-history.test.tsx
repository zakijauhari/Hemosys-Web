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
  signIn: async () => ({ ok: true }),
  signUp: async () => ({ ok: true, requiresEmailConfirmation: false }),
  signOut: async () => ({ ok: true }),
  resendConfirmation: async () => ({ ok: true }),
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

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('riwayat skrining', () => {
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
              id: '00000000-0000-4000-8000-0000000000aa',
              status: 'submitted',
              questionnaire_code: 'SIRANI',
              questionnaire_version: '1.0',
              ruleset_version: '0.0-pending',
              submitted_at: '2026-12-14T05:00:00.000Z',
              created_at: '2026-12-14T05:00:00.000Z',
            },
          ],
          pagination: { page: 1, page_size: 10, total: 1 },
        }),
      ),
    )

    renderAt('/screening/history')

    expect(await screen.findByText(/Skrining 14 Des/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Buka detail/ })).toHaveProperty(
      'href',
      expect.stringContaining(
        '/screening/history/00000000-0000-4000-8000-0000000000aa',
      ),
    )
  })

  it('menggunakan has_result untuk membedakan sesi berhasil dan sesi lama', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [
          {
            id: '00000000-0000-4000-8000-0000000000aa',
            status: 'submitted',
            questionnaire_code: 'SIRANI',
            questionnaire_version: '1.1',
            ruleset_version: 'hemosys-ruleset/1.0.0',
            submitted_at: '2026-12-14T05:00:00.000Z',
            created_at: '2026-12-14T05:00:00.000Z',
            has_result: true,
          },
          {
            id: '00000000-0000-4000-8000-0000000000ab',
            status: 'submitted',
            questionnaire_code: 'SIRANI',
            questionnaire_version: '1.0',
            ruleset_version: '0.0-pending',
            submitted_at: '2026-12-13T05:00:00.000Z',
            created_at: '2026-12-13T05:00:00.000Z',
            has_result: false,
          },
        ],
        pagination: { page: 1, page_size: 10, total: 2 },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/screening/history')

    expect(await screen.findByText('Hasil tersedia')).toBeTruthy()
    expect(screen.getByText('Belum ada hasil')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/screenings?')
  })

  it('menampilkan hasil tersimpan pada detail yang tersedia', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: {
            id: '00000000-0000-4000-8000-0000000000ad',
            status: 'submitted',
            questionnaire_code: 'SIRANI',
            questionnaire_version: '1.1',
            ruleset_version: 'hemosys-ruleset/1.0.0',
            submitted_at: '2026-12-14T05:00:00.000Z',
            created_at: '2026-12-14T05:00:00.000Z',
          },
          answers: [],
          result_status: 'available',
          result: {
            scope_status: 'in_scope',
            data_status: 'ready',
            screening_summary: 'findings_reported',
            hb_assessment: 'not_available',
            pregnancy_status: 'not_assessed',
            findings: ['reported_frequent_fatigue'],
            consistency_warnings: [],
            follow_up: 'general_education',
          },
        }),
      ),
    )

    renderAt('/screening/history/00000000-0000-4000-8000-0000000000ad')

    expect(
      await screen.findByRole('heading', { name: 'Ringkasan skrining' }),
    ).toBeTruthy()
    expect(screen.getByText(/sering merasa cepat lelah/)).toBeTruthy()
    expect(screen.getByText('Ringkasan')).toBeTruthy()
  })

  it('menampilkan not_recorded untuk sesi lama di detail', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: {
            id: '00000000-0000-4000-8000-0000000000ae',
            status: 'submitted',
            questionnaire_code: 'SIRANI',
            questionnaire_version: '1.0',
            ruleset_version: '0.0-pending',
            submitted_at: '2026-12-14T05:00:00.000Z',
            created_at: '2026-12-14T05:00:00.000Z',
          },
          answers: [],
          result_status: 'not_recorded',
          result: null,
        }),
      ),
    )

    renderAt('/screening/history/00000000-0000-4000-8000-0000000000ae')

    expect(await screen.findByText('Hasil tidak tersedia')).toBeTruthy()
    expect(
      screen.getByText(/tidak memiliki hasil skrining tersimpan/),
    ).toBeTruthy()
  })

  it('menampilkan unavailable tanpa membocorkan detail internal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: {
            id: '00000000-0000-4000-8000-0000000000af',
            status: 'submitted',
            questionnaire_code: 'SIRANI',
            questionnaire_version: '1.1',
            ruleset_version: 'hemosys-ruleset/1.0.0',
            submitted_at: '2026-12-14T05:00:00.000Z',
            created_at: '2026-12-14T05:00:00.000Z',
          },
          answers: [],
          result_status: 'unavailable',
          result: null,
        }),
      ),
    )

    renderAt('/screening/history/00000000-0000-4000-8000-0000000000af')

    expect(await screen.findByText('Hasil tidak tersedia')).toBeTruthy()
    expect(screen.getByText(/tidak dapat ditampilkan saat ini/)).toBeTruthy()
    expect(screen.queryByText(/validator/)).toBeNull()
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

  it('menampilkan jawaban dari baris database tanpa interpretasi', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: {
            id: '00000000-0000-4000-8000-0000000000aa',
            status: 'submitted',
            questionnaire_code: 'SIRANI',
            questionnaire_version: '1.1',
            ruleset_version: '0.0-pending',
            submitted_at: '2026-12-14T05:00:00.000Z',
            created_at: '2026-12-14T05:00:00.000Z',
          },
          answers: [
            {
              question_number: 1,
              sub_field: '',
              answer_code: null,
              answer_text: null,
              numeric_value: 14,
              unit: 'tahun',
            },
            {
              question_number: 2,
              sub_field: '',
              answer_code: 'ya',
              answer_text: 'Ya',
              numeric_value: null,
              unit: null,
            },
            {
              question_number: 19,
              sub_field: 'hb_value_g_dl',
              answer_code: null,
              answer_text: null,
              numeric_value: 11.5,
              unit: 'g/dL',
            },
          ],
        }),
      ),
    )

    renderAt('/screening/history/00000000-0000-4000-8000-0000000000aa')

    expect(await screen.findByText('14 tahun')).toBeTruthy()
    expect(screen.getByText('Ya')).toBeTruthy()
    expect(
      screen.getByText('Hasil Hb: 11,5 g/dL; Tanggal pemeriksaan: Tidak diisi'),
    ).toBeTruthy()
    expect(screen.getByText(/bukan hasil diagnosis/)).toBeTruthy()
  })

  it('menampilkan jawaban sesi lama sebagai data mentah tanpa dipetakan ke pertanyaan baru', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          session: {
            id: '00000000-0000-4000-8000-0000000000ab',
            status: 'submitted',
            questionnaire_code: 'SIRANI',
            questionnaire_version: '1.0',
            ruleset_version: '0.0-pending',
            submitted_at: '2026-12-14T05:00:00.000Z',
            created_at: '2026-12-14T05:00:00.000Z',
          },
          answers: [
            {
              question_number: 8,
              sub_field: '',
              answer_code: 'setiap_hari',
              answer_text: 'Setiap hari',
              numeric_value: null,
              unit: null,
            },
            {
              question_number: 19,
              sub_field: 'hb_value_g_dl',
              answer_code: null,
              answer_text: null,
              numeric_value: 11.5,
              unit: 'g/dL',
            },
          ],
        }),
      ),
    )

    renderAt('/screening/history/00000000-0000-4000-8000-0000000000ab')

    expect(await screen.findByText('Jawaban versi lama')).toBeTruthy()
    expect(screen.getByText(/tanpa dipetakan ke pertanyaan versi saat ini/)).toBeTruthy()
    expect(screen.getByText('Pertanyaan 8')).toBeTruthy()
    expect(screen.getByText('Setiap hari')).toBeTruthy()
    expect(screen.getByText('Pertanyaan 19 (hb_value_g_dl)')).toBeTruthy()
    expect(screen.getByText('11.5 g/dL')).toBeTruthy()
    expect(
      screen.queryByText(/lauk sumber protein hewani/),
    ).toBeNull()
  })

  it('detail yang tidak ditemukan menampilkan error tanpa membocorkan isi', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ error: 'Sesi skrining tidak ditemukan' }, 404),
      ),
    )

    renderAt('/screening/history/00000000-0000-4000-8000-0000000000aa')

    expect(
      await screen.findByText('Sesi skrining tidak ditemukan'),
    ).toBeTruthy()
    expect(screen.queryByText(/Bagian A/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Coba muat ulang' })).toBeTruthy()
  })

  it('pagination mengubah halaman dan memicu fetch ulang', async () => {    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: '00000000-0000-4000-8000-0000000000bb',
              status: 'submitted',
              questionnaire_code: 'SIRANI',
              questionnaire_version: '1.0',
              ruleset_version: '0.0-pending',
              submitted_at: '2026-12-14T05:00:00.000Z',
              created_at: '2026-12-14T05:00:00.000Z',
            },
          ],
          pagination: { page: 1, page_size: 10, total: 11 },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: '00000000-0000-4000-8000-0000000000cc',
              status: 'submitted',
              questionnaire_code: 'SIRANI',
              questionnaire_version: '1.0',
              ruleset_version: '0.0-pending',
              submitted_at: '2026-12-15T05:00:00.000Z',
              created_at: '2026-12-15T05:00:00.000Z',
            },
          ],
          pagination: { page: 2, page_size: 10, total: 11 },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/screening/history')
    expect(await screen.findByText('Halaman 1 dari 2')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))

    expect(await screen.findByText('Halaman 2 dari 2')).toBeTruthy()
    expect(fetchMock.mock.calls[1][0]).toContain('page=2')
  })
})