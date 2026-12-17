// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { AuthSession } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ScreeningPage } from '../../src/pages/ScreeningPage'
import { AuthContext } from '../../src/features/auth/auth-context'
import type { AuthContextValue } from '../../src/features/auth/auth-types'
import { REQUIRED_MESSAGE } from '../../src/features/screening/validation'

const demoUser = {
  id: '00000000-0000-4000-8000-00000000000a',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'uji-a@contoh.test',
  app_metadata: {},
  user_metadata: { display_name: 'Pengguna Uji' },
  identities: [],
  created_at: '2026-12-14T00:00:00.000Z',
} as const

const demoSession = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: demoUser,
} as unknown as AuthSession

function authValue(session: AuthSession | null): AuthContextValue {
  return {
    status: session ? 'authenticated' : 'unauthenticated',
    session,
    user: session?.user ?? null,
    signIn: async () => ({ ok: true }),
    signUp: async () => ({ ok: true, requiresEmailConfirmation: false }),
    signOut: async () => ({ ok: true }),
    resendConfirmation: async () => ({ ok: true }),
  }
}

function renderPage(session: AuthSession | null = null) {
  return render(
    <AuthContext.Provider value={authValue(session)}>
      <MemoryRouter initialEntries={['/screening']}>
        <ScreeningPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function questionGroup(fragment: string) {
  return screen.getByRole('group', {
    name: new RegExp(fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
  })
}

function choose(fragment: string, option: string) {
  fireEvent.click(within(questionGroup(fragment)).getByLabelText(option))
}

function fillSectionA() {
  fireEvent.change(screen.getByLabelText('Usia (tahun)'), {
    target: { value: '14' },
  })
  choose('Apakah kamu sudah mengalami menstruasi?', 'Ya')
  fireEvent.change(screen.getByLabelText('Usia pertama menstruasi (tahun)'), {
    target: { value: '12' },
  })
}

function fillSectionB() {
  ;[
    'Merasa cepat lelah saat melakukan kegiatan sehari-hari.',
    'Merasa lemas atau kurang bertenaga.',
    'Sering merasa pusing atau sakit kepala.',
    'Sulit berkonsentrasi saat belajar atau beraktivitas.',
  ].forEach((fragment) => choose(fragment, 'Tidak pernah'))
}

function fillSectionC() {
  ;[
    'Seberapa sering kamu mengonsumsi lauk sumber protein hewani',
    'Seberapa sering kamu mengonsumsi sayuran',
    'Seberapa sering kamu mengonsumsi buah',
  ].forEach((fragment) => choose(fragment, 'Setiap hari'))
  choose('Apakah kamu sering melewatkan waktu makan utama', 'Tidak pernah')
  choose('Apakah kamu pernah membatasi makan secara berlebihan', 'Tidak')
  choose('Seberapa sering kamu minum teh atau kopi', 'Tidak pernah')
}

function fillSectionD() {
  choose('Apakah menstruasimu biasanya datang secara teratur', 'Ya')
  choose('Apakah darah menstruasimu biasanya terasa lebih banyak', 'Tidak')
  choose('Apakah kamu pernah menerima Tablet Tambah Darah (TTD) dari sekolah', 'Ya')
  choose('Jika pernah menerima TTD, seberapa sering kamu meminumnya', 'Selalu/rutin')
}

function fillSectionE() {
  choose('Apakah kamu pernah menjalani pemeriksaan hemoglobin', 'Tidak')
}

function goNext(buttonName = 'Lanjut') {
  fireEvent.click(screen.getByRole('button', { name: buttonName }))
}

function fillRequiredAnswers() {
  fillSectionA()
  goNext()
  fillSectionB()
  goNext()
  fillSectionC()
  goNext()
  fillSectionD()
  goNext()
  fillSectionE()
  goNext('Tinjau jawaban')
}

const availableResult = {
  scope_status: 'in_scope',
  data_status: 'ready',
  screening_summary: 'findings_reported',
  hb_assessment: 'at_or_above_reference',
  pregnancy_status: 'not_assessed',
  findings: ['reported_frequent_fatigue'],
  consistency_warnings: [],
  follow_up: 'discuss_with_health_worker',
}

function successResponse(overrides: Record<string, unknown> = {}) {
  return {
    ok: true,
    status: overrides.duplicate ? 200 : 201,
    json: async () => ({
      session: {
        id: 'sess-001',
        status: 'submitted',
        questionnaire_code: 'SIRANI',
        questionnaire_version: '1.1',
        ruleset_version: 'hemosys-ruleset/1.0.0',
        submitted_at: '2026-12-14T00:00:00.000Z',
        created_at: '2026-12-14T00:00:00.000Z',
      },
      result: null,
      result_status: 'not_recorded',
      ...overrides,
    }),
  } as unknown as Response
}

function explanationResponse(): Response {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      explanation_source: 'deterministic',
      summary: 'Ringkasan penjelasan otomatis.',
      findings_explained: [
        {
          finding_code: 'reported_frequent_fatigue',
          explanation: 'Kamu melaporkan sering lelah.',
        },
      ],
      education_links: ['mengenal-anemia'],
      next_steps: ['REC-CARE-001'],
      consistency_notes: [],
      disclaimer: 'Hasil ini merupakan skrining awal, bukan diagnosis.',
    }),
  } as unknown as Response
}

function fetchWithExplanation(resultResponse: Response) {
  return vi.fn().mockImplementation((url: string) => {
    if (String(url).includes('/explanation')) {
      return Promise.resolve(explanationResponse())
    }
    return Promise.resolve(resultResponse)
  })
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('halaman kuesioner', () => {
  it('mempertahankan jawaban ketika pengguna kembali ke bagian sebelumnya', () => {
    renderPage()

    expect(screen.getByText('Langkah 1 dari 6')).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'Data Responden' }),
    ).toBeTruthy()

    fillSectionA()
    goNext()

    expect(screen.getByRole('heading', { name: 'Keluhan yang Dirasakan' })).toBeTruthy()
    expect(screen.getByText('Langkah 2 dari 6')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Sebelumnya' }))

    expect(screen.getByLabelText('Usia (tahun)')).toHaveProperty(
      'value',
      '14',
    )
    expect(
      within(
        questionGroup('Apakah kamu sudah mengalami menstruasi?'),
      ).getByLabelText('Ya'),
    ).toHaveProperty('checked', true)
    expect(
      screen.getByLabelText('Usia pertama menstruasi (tahun)'),
    ).toHaveProperty('value', '12')
  })

  it('memblokir langkah berikutnya dan memfokuskan pertanyaan pertama yang kosong', () => {
    renderPage()

    goNext()

    expect(screen.getByRole('heading', { name: 'Data Responden' })).toBeTruthy()
    expect(screen.getAllByText(REQUIRED_MESSAGE)).toHaveLength(3)
    expect(document.activeElement).toBe(
      document.getElementById('question-1'),
    )
  })

  it('memvalidasi bagian yang dilewati melalui navigasi langkah', () => {
    renderPage()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Bagian C: Kebiasaan Makan dan Minum',
      }),
    )

    expect(screen.getByRole('heading', { name: 'Data Responden' })).toBeTruthy()
    expect(screen.getByText('Langkah 1 dari 6')).toBeTruthy()
    expect(screen.getAllByText(REQUIRED_MESSAGE)).toHaveLength(3)
  })

  it('tidak mengubah Q3 saat Q2 diubah dan menampilkan peringatan', () => {
    renderPage()

    fireEvent.change(screen.getByLabelText('Usia (tahun)'), {
      target: { value: '14' },
    })
    choose('Apakah kamu sudah mengalami menstruasi?', 'Ya')
    fireEvent.change(screen.getByLabelText('Usia pertama menstruasi (tahun)'), {
      target: { value: '12' },
    })
    choose('Apakah kamu sudah mengalami menstruasi?', 'Belum')

    expect(
      screen.getByLabelText('Usia pertama menstruasi (tahun)'),
    ).toHaveProperty('value', '12')
    expect(screen.getByText(/Q2 menjawab "Belum"/)).toBeTruthy()
    expect(screen.getByText(/tidak ada jawaban yang diubah otomatis/)).toBeTruthy()
  })

  it('menampilkan jawaban, mengirim ke backend, dan menampilkan konfirmasi', async () => {
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem')
    const fetchMock = vi.fn().mockResolvedValue(successResponse())
    vi.stubGlobal('fetch', fetchMock)
    renderPage(demoSession)

    fillRequiredAnswers()

    expect(
      screen.getByRole('heading', { name: 'Tinjau Jawaban' }),
    ).toBeTruthy()
    expect(screen.getByText('Langkah 6 dari 6')).toBeTruthy()
    expect(screen.getAllByText('Tidak diisi')).toHaveLength(2)

    fireEvent.click(
      screen.getByRole('button', { name: 'Selesaikan peninjauan' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Peninjauan selesai' }),
    ).toBeTruthy()
    expect(
      await screen.findByText(/Skrining berhasil disimpan/),
    ).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    const body = JSON.parse(String(init.body)) as {
      client_request_id: string
      answers: Record<string, unknown>
    }
    expect(body.client_request_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )
    expect(body.answers.q1).toBe(14)
    expect(body.answers.q18).toBe('tidak')
    expect(storageSpy).not.toHaveBeenCalled()
  })

  it('menampilkan hasil yang dikembalikan server setelah berhasil', async () => {
    const fetchMock = fetchWithExplanation(
      successResponse({ result_status: 'available', result: availableResult }),
    )
    vi.stubGlobal('fetch', fetchMock)
    renderPage(demoSession)

    fillRequiredAnswers()
    fireEvent.click(
      screen.getByRole('button', { name: 'Selesaikan peninjauan' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Ringkasan skrining' }),
    ).toBeTruthy()
    expect(screen.getByText(/sering merasa cepat lelah/)).toBeTruthy()
    expect(screen.getByText(/Diskusikan keluhan atau hasil ini/)).toBeTruthy()
    expect(
      screen.getByText(/Jawaban berhasil disimpan dan hasil skrining/),
    ).toBeTruthy()
  })

  it('menampilkan hasil tersimpan saat respons duplicate', async () => {
    const fetchMock = fetchWithExplanation(
      successResponse({
        duplicate: true,
        result_status: 'available',
        result: availableResult,
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    renderPage(demoSession)

    fillRequiredAnswers()
    fireEvent.click(
      screen.getByRole('button', { name: 'Selesaikan peninjauan' }),
    )

    expect(
      await screen.findByText(/hasil yang tersimpan sebelumnya/),
    ).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'Ringkasan skrining' }),
    ).toBeTruthy()
  })

  it('menampilkan status not_recorded tanpa menghitung ulang', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(successResponse({ result_status: 'not_recorded' }))
    vi.stubGlobal('fetch', fetchMock)
    renderPage(demoSession)

    fillRequiredAnswers()
    fireEvent.click(
      screen.getByRole('button', { name: 'Selesaikan peninjauan' }),
    )

    expect(await screen.findByText('Hasil tidak tersedia')).toBeTruthy()
    expect(
      screen.getByText(/tidak memiliki hasil skrining tersimpan/),
    ).toBeTruthy()
    expect(screen.queryByText('Ringkasan skrining')).toBeNull()
  })

  it('menampilkan status unavailable dengan aman', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(successResponse({ result_status: 'unavailable' }))
    vi.stubGlobal('fetch', fetchMock)
    renderPage(demoSession)

    fillRequiredAnswers()
    fireEvent.click(
      screen.getByRole('button', { name: 'Selesaikan peninjauan' }),
    )

    expect(await screen.findByText('Hasil tidak tersedia')).toBeTruthy()
    expect(
      screen.getByText(/tidak dapat ditampilkan saat ini/),
    ).toBeTruthy()
    expect(screen.queryByText('Ringkasan skrining')).toBeNull()
  })

  it('mencegah pengiriman ganda saat penyimpanan berlangsung', async () => {
    let resolveFetch: (value: Response) => void = () => undefined
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    renderPage(demoSession)

    fillRequiredAnswers()
    fireEvent.click(
      screen.getByRole('button', { name: 'Selesaikan peninjauan' }),
    )

    const savingButton = screen.getByRole('button', { name: 'Menyimpan...' })
    expect(savingButton).toHaveProperty('disabled', true)

    fireEvent.click(savingButton)

    expect(fetchMock).toHaveBeenCalledTimes(1)

    resolveFetch(successResponse())

    expect(
      await screen.findByRole('heading', { name: 'Peninjauan selesai' }),
    ).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('menjaga jawaban dan menawarkan pencobaan ulang saat pengiriman gagal', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(successResponse())
    vi.stubGlobal('fetch', fetchMock)
    renderPage(demoSession)

    fillRequiredAnswers()
    fireEvent.click(
      screen.getByRole('button', { name: 'Selesaikan peninjauan' }),
    )

    expect(await screen.findByText('Jawaban belum tersimpan')).toBeTruthy()
    expect(screen.getByText(/Tidak dapat menghubungi server/)).toBeTruthy()
    expect(screen.getByText('12 tahun')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Coba kirim lagi' }))

    expect(
      await screen.findByRole('heading', { name: 'Peninjauan selesai' }),
    ).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const firstBody = JSON.parse(
      String((fetchMock.mock.calls[0][1] as RequestInit).body),
    ) as { client_request_id: string }
    const secondBody = JSON.parse(
      String((fetchMock.mock.calls[1][1] as RequestInit).body),
    ) as { client_request_id: string }
    expect(secondBody.client_request_id).toBe(firstBody.client_request_id)
  })

  it('menampilkan isian parsial Q19 dan Q20 di halaman tinjauan', () => {
    renderPage()
    fillRequiredAnswers()

    fireEvent.click(screen.getByRole('button', { name: 'Ubah jawaban 19' }))
    fireEvent.change(screen.getByLabelText('Hasil Hb (g/dL)'), {
      target: { value: '11.5' },
    })
    fireEvent.change(screen.getByLabelText('Berat badan (kg)'), {
      target: { value: '45.5' },
    })
    goNext('Tinjau jawaban')

    expect(
      screen.getByText(
        'Hasil Hb: 11,5 g/dL; Tanggal pemeriksaan: Tidak diisi',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Berat badan: 45,5 kg; Tinggi badan: Tidak diisi; LILA: Tidak diisi',
      ),
    ).toBeTruthy()
  })

  it('tombol Ubah membawa pengguna ke bagian yang benar', () => {
    renderPage()
    fillRequiredAnswers()

    fireEvent.click(screen.getByRole('button', { name: 'Ubah jawaban 15' }))

    expect(
      screen.getByRole('heading', {
        name: 'Menstruasi dan Tablet Tambah Darah',
      }),
    ).toBeTruthy()
    expect(screen.getByText('Langkah 4 dari 6')).toBeTruthy()
    expect(
      within(
        questionGroup('Apakah darah menstruasimu biasanya terasa lebih banyak'),
      ).getByLabelText('Tidak'),
    ).toHaveProperty('checked', true)
  })

  it('menerima Q3 "Belum menstruasi" sebagai jawaban wajib', () => {
    renderPage()

    fireEvent.change(screen.getByLabelText('Usia (tahun)'), {
      target: { value: '14' },
    })
    choose('Apakah kamu sudah mengalami menstruasi?', 'Belum')
    choose('Kapan pertama kali kamu mengalami menstruasi?', 'Belum menstruasi')
    goNext()

    expect(screen.getByRole('heading', { name: 'Keluhan yang Dirasakan' })).toBeTruthy()
  })
})