// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AuthSession } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ScreeningV2Page } from '../../src/pages/ScreeningV2Page'
import { AuthContext } from '../../src/features/auth/auth-context'
import type { AuthContextValue } from '../../src/features/auth/auth-types'
import {
  SCREENING_V2_GROUPS,
  SCREENING_V2_QUESTIONS,
} from '../../src/features/screening/v2/questionnaire'
import {
  validateV2Answer,
  validateV2All,
} from '../../src/features/screening/v2/validation'
import { draftKey, lastResultKey } from '../../src/features/screening/v2/draft'

const userId = '00000000-0000-4000-8000-00000000000a'
const requestId = '00000000-0000-4000-8000-0000000000ff'

const session = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: userId,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'uji-a@contoh.test',
    app_metadata: {},
    user_metadata: {},
    identities: [],
    created_at: '2026-12-20T00:00:00.000Z',
  },
} as unknown as AuthSession

function authValue(userIdValue = userId): AuthContextValue {
  const sessionValue =
    userIdValue === userId
      ? session
      : ({
          ...session,
          user: { ...session.user, id: userIdValue },
        } as unknown as AuthSession)
  return {
    status: 'authenticated',
    session: sessionValue,
    user: sessionValue.user,
    signIn: async () => ({ ok: true, home: '/dashboard' }),
    signUp: async () => ({ ok: true, requiresEmailConfirmation: false }),
    resendConfirmation: async () => ({ ok: true }),
    signOut: async () => ({ ok: true }),
    requestPasswordReset: async () => ({ ok: true }),
    updatePassword: async () => ({ ok: true }),
  }
}

function validAnswers(): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const question of SCREENING_V2_QUESTIONS) {
    out[question.id] =
      question.type === 'age_years'
        ? 'Belum menstruasi'
        : (question.options[0] as string)
  }
  return out
}

function renderPage() {
  return render(
    <AuthContext.Provider value={authValue()}>
      <MemoryRouter initialEntries={['/screening']}>
        <ScreeningV2Page />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

function seedDraft(stepIndex: number, answers = validAnswers()) {
  localStorage.setItem(
    draftKey(userId),
    JSON.stringify({ answers, stepIndex, clientRequestId: requestId }),
  )
}

function explanationResponse() {
  return {
    explanation_source: 'deterministic',
    summary: 'Narasi hasil uji.',
    factors_narrated: [],
    disclaimer: 'Hasil ini merupakan skrining awal, bukan diagnosis.',
    consent_granted: false,
  }
}

const submitSession = {
  id: 'session-1',
  status: 'submitted',
  questionnaire_code: 'SIRANI',
  questionnaire_version: '2.0',
  ruleset_version: 'siraniv2-rules/1.0',
  submitted_at: '2026-12-20T00:00:00Z',
  created_at: '2026-12-20T00:00:00Z',
}

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('validasi V2', () => {
  it('menolak jawaban kosong dan menerima "Tidak ingin menjawab" pada pertanyaan sensitif', () => {
    const q17 = SCREENING_V2_QUESTIONS.find(
      (q) => q.id === 'q17_heavy_menstrual_practical',
    )!
    expect(validateV2Answer(q17, undefined)).toBeTruthy()
    expect(validateV2Answer(q17, 'Tidak ingin menjawab')).toBeNull()
    expect(validateV2Answer(q17, 'Sering')).toBeNull()
    expect(validateV2Answer(q17, 'Jawaban karangan')).toBeTruthy()
  })

  it('usia: menerima angka >= 0 dan "Belum menstruasi", menolak selain itu', () => {
    const q13 = SCREENING_V2_QUESTIONS.find(
      (q) => q.id === 'q13_menarche_age',
    )!
    expect(validateV2Answer(q13, 13)).toBeNull()
    expect(validateV2Answer(q13, 0)).toBeNull()
    expect(validateV2Answer(q13, 'Belum menstruasi')).toBeNull()
    expect(validateV2Answer(q13, -1)).toBeTruthy()
    expect(validateV2Answer(q13, 12.5)).toBeTruthy()
  })

  it('semua 30 jawaban valid lolos', () => {
    expect(Object.keys(validateV2All(validAnswers()))).toHaveLength(0)
  })
})

describe('ScreeningV2Page', () => {
  it('menampilkan kelompok pertama dan seluruh pertanyaannya', async () => {
    renderPage()
    expect(
      await screen.findByRole('heading', { name: 'Kuesioner Skrining Awal' }),
    ).toBeTruthy()
    expect(screen.getByText('Kelompok 1 dari 7')).toBeTruthy()
    for (const question of SCREENING_V2_QUESTIONS.filter(
      (q) => q.group === SCREENING_V2_GROUPS[0].id,
    )) {
      expect(screen.getByText(new RegExp(question.prompt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeTruthy()
    }
  })

  it('navigasi tujuh kelompok berfungsi', async () => {
    seedDraft(0)
    renderPage()
    await screen.findByText(SCREENING_V2_GROUPS[0].label)
    for (let index = 0; index < SCREENING_V2_GROUPS.length; index += 1) {
      expect(
        screen.getByRole('heading', { name: SCREENING_V2_GROUPS[index].label }),
      ).toBeTruthy()
      if (index < SCREENING_V2_GROUPS.length - 1) {
        fireEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))
      }
    }
    expect(screen.getByRole('button', { name: 'Kirim jawaban' })).toBeTruthy()
  })

  it('memvalidasi kelompok sebelum lanjut', async () => {
    renderPage()
    await screen.findByRole('heading', { name: 'Kuesioner Skrining Awal' })
    fireEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    expect(screen.getByText('Kelompok 1 dari 7')).toBeTruthy()
  })

  it('menyimpan dan memulihkan draft', async () => {
    seedDraft(0, { q01_animal_iron_frequency: '3–4 hari' })
    renderPage()
    await screen.findByRole('heading', { name: 'Kuesioner Skrining Awal' })
    const option = document.getElementById(
      'q01_animal_iron_frequency-opt-2',
    ) as HTMLInputElement
    expect(option.checked).toBe(true)
  })

  it('menyimpan draft saat menjawab', async () => {
    seedDraft(0, {})
    renderPage()
    await screen.findByRole('heading', { name: 'Kuesioner Skrining Awal' })
    const option = document.getElementById(
      'q01_animal_iron_frequency-opt-0',
    ) as HTMLInputElement
    fireEvent.click(option)
    await waitFor(() => {
      const raw = localStorage.getItem(draftKey(userId))
      expect(raw ?? '').toContain('q01_animal_iron_frequency')
    })
  })

  it('submit berhasil menampilkan hasil V2 + narasi AI/fallback', async () => {
    seedDraft(6)
    const fetchMock = vi.fn(async (url: string) =>
      String(url).includes('/explanation')
        ? jsonResponse(explanationResponse())
        : jsonResponse(
            {
              session: submitSession,
              result: {
                contract_version: 'sirani-screening/2.0',
                scope: 'in_scope',
                factors_to_consider: [],
                education: [],
                follow_up: [],
                evidence: [],
                notes: ['Hasil ini bukan diagnosis.'],
              },
              result_status: 'available',
            },
            201,
          ),
    )
    vi.stubGlobal('fetch', fetchMock)
    renderPage()
    await screen.findByRole('heading', { name: SCREENING_V2_GROUPS[6].label })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim jawaban' }))

    expect(
      await screen.findByRole('heading', { name: 'Penjelasan hasil skrining' }),
    ).toBeTruthy()
    expect(
      await screen.findByRole('heading', {
        name: 'Narasi penjelasan hasil skrining',
      }),
    ).toBeTruthy()
    expect(screen.getByText('Narasi hasil uji.')).toBeTruthy()
    expect(screen.getByText(/Narasi AI belum aktif karena persetujuan/i)).toBeTruthy()

    const submitCalls = fetchMock.mock.calls.filter(
      ([url]) => String(url) === '/api/screenings/v2',
    )
    expect(submitCalls).toHaveLength(1)
    const [, init] = submitCalls[0] as unknown as [string, RequestInit]
    const body = JSON.parse(String(init.body))
    expect(body.client_request_id).toBe(requestId)
    expect(body.answers.rows).toHaveLength(30)

    const explanationCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes('/explanation'),
    )
    expect(explanationCalls).toHaveLength(1)
    expect(String(explanationCalls[0][0])).toContain('/session-1/explanation')
  })

  it('submit gagal dapat dicoba ulang dengan client_request_id sama', async () => {
    seedDraft(6)
    let submitCount = 0
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('/explanation')) {
        return jsonResponse(explanationResponse())
      }
      submitCount += 1
      if (submitCount === 1) {
        return jsonResponse({ error: 'gagal server' }, 500)
      }
      return jsonResponse(
        {
          session: submitSession,
          result: null,
          result_status: 'not_recorded',
        },
        201,
      )
    })
    vi.stubGlobal('fetch', fetchMock)
    renderPage()
    await screen.findByRole('heading', { name: SCREENING_V2_GROUPS[6].label })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim jawaban' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Kirim jawaban' }))
    await waitFor(() => expect(submitCount).toBe(2))
    const submitCalls = fetchMock.mock.calls.filter(
      ([url]) => String(url) === '/api/screenings/v2',
    )
    const bodies = submitCalls.map((call) =>
      JSON.parse(String((call as unknown as [string, RequestInit])[1].body)),
    )
    expect(bodies[0].client_request_id).toBe(bodies[1].client_request_id)
    expect(submitCalls).toHaveLength(2)
  })

  it('memulihkan hasil tersimpan setelah halaman di-refresh', async () => {
    localStorage.setItem(lastResultKey(userId), 'session-1')
    const fetchMock = vi.fn(async (url: string) =>
      String(url).includes('/explanation')
        ? jsonResponse(explanationResponse())
        : jsonResponse({
            session: submitSession,
            answers: [],
            result: {
              contract_version: 'sirani-screening/2.0',
              scope: 'in_scope',
              factors_to_consider: [],
              education: [],
              follow_up: [],
              evidence: [],
              notes: ['Hasil ini bukan diagnosis.'],
            },
            result_status: 'available',
          }),
    )
    vi.stubGlobal('fetch', fetchMock)
    renderPage()
    expect(
      await screen.findByRole('heading', { name: 'Peninjauan selesai' }),
    ).toBeTruthy()
    expect(
      await screen.findByRole('heading', {
        name: 'Narasi penjelasan hasil skrining',
      }),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Kirim jawaban' })).toBeNull()
  })

  it('mengisolasi draft dan hasil antar-akun pada perangkat yang sama', async () => {
    const userB = '00000000-0000-4000-8000-00000000000b'
    localStorage.setItem(lastResultKey(userId), 'session-a')
    localStorage.setItem(
      draftKey(userB),
      JSON.stringify({
        answers: { q01_animal_iron_frequency: '3–4 hari' },
        stepIndex: 0,
        clientRequestId: requestId,
      }),
    )
    const fetchMock = vi.fn(async (url: string) =>
      String(url).includes('/explanation')
        ? jsonResponse(explanationResponse())
        : jsonResponse({
            session: submitSession,
            answers: [],
            result: {
              contract_version: 'sirani-screening/2.0',
              scope: 'in_scope',
              factors_to_consider: [],
              education: [],
              follow_up: [],
              evidence: [],
              notes: ['Hasil ini bukan diagnosis.'],
            },
            result_status: 'available',
          }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const view = render(
      <AuthContext.Provider value={authValue(userId)}>
        <MemoryRouter initialEntries={['/screening']}>
          <ScreeningV2Page />
        </MemoryRouter>
      </AuthContext.Provider>,
    )
    expect(
      await screen.findByRole('heading', { name: 'Peninjauan selesai' }),
    ).toBeTruthy()

    view.rerender(
      <AuthContext.Provider value={authValue(userB)}>
        <MemoryRouter initialEntries={['/screening']}>
          <ScreeningV2Page />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Kuesioner Skrining Awal' }),
    ).toBeTruthy()
    expect(screen.queryByText('Peninjauan selesai')).toBeNull()
    const option = document.getElementById(
      'q01_animal_iron_frequency-opt-2',
    ) as HTMLInputElement
    expect(option.checked).toBe(true)
    const bDraft = JSON.parse(localStorage.getItem(draftKey(userB)) ?? '{}')
    expect(bDraft.answers.q01_animal_iron_frequency).toBe('3–4 hari')
    expect(Object.keys(bDraft.answers)).toHaveLength(1)
  })
})