// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AuthSession } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../../src/features/auth/auth-context'
import type { AuthContextValue } from '../../src/features/auth/auth-types'
import { jakartaToday } from '../../src/features/ttd/dates'
import { TtdChecklistPage } from '../../src/pages/TtdChecklistPage'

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

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

function todayIso() {
  return jakartaToday()
}

function todayDay() {
  return new Date(`${jakartaToday()}T00:00:00Z`).getUTCDay()
}

function renderPage() {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <TtdChecklistPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('TtdChecklistPage', () => {
  it('menampilkan empty state dan form saat jadwal belum diatur', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ schedule: null, logs: [] })),
    )
    renderPage()

    expect(await screen.findByText('Jadwal belum diatur')).toBeTruthy()
    expect(screen.getByText('Atur jadwal konsumsi TTD')).toBeTruthy()
    expect(screen.getByLabelText('Tanggal mulai')).toBeTruthy()
    expect(screen.getByLabelText('Hari konsumsi')).toBeTruthy()
  })

  it('menyimpan jadwal melalui backend', async () => {
    const schedule = {
      id: 'sched-1',
      start_date: todayIso(),
      preferred_day: todayDay(),
      preferred_time: '19:00',
      instructions: 'Minum setelah makan.',
      active: true,
      created_at: '2026-12-16T00:00:00.000Z',
      updated_at: '2026-12-16T00:00:00.000Z',
    }
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        return Promise.resolve(jsonResponse({ schedule }, 201))
      }
      return Promise.resolve(jsonResponse({ schedule: null, logs: [] }))
    })
    vi.stubGlobal('fetch', fetchMock)
    renderPage()

    await screen.findByText('Jadwal belum diatur')
    fireEvent.click(screen.getByRole('button', { name: 'Simpan jadwal' }))

    expect(await screen.findByText('Jadwal konsumsi TTD')).toBeTruthy()
    expect(screen.getByText('Minum setelah makan.')).toBeTruthy()
  })

  it('menandai dan membatalkan checklist melalui backend', async () => {
    const schedule = {
      id: 'sched-1',
      start_date: todayIso(),
      preferred_day: todayDay(),
      preferred_time: null,
      instructions: null,
      active: true,
      created_at: '2026-12-16T00:00:00.000Z',
      updated_at: '2026-12-16T00:00:00.000Z',
    }
    const log = {
      id: 'log-1',
      schedule_id: 'sched-1',
      logged_date: todayIso(),
      status: 'taken',
      note: null,
      created_at: '2026-12-16T00:00:00.000Z',
    }
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        return Promise.resolve(jsonResponse({ log }, 201))
      }
      if (init?.method === 'DELETE') {
        return Promise.resolve(jsonResponse({ ok: true }))
      }
      return Promise.resolve(jsonResponse({ schedule, logs: [] }))
    })
    vi.stubGlobal('fetch', fetchMock)
    renderPage()

    const markButton = await screen.findByRole('button', {
      name: /belum dicatat/,
    })
    fireEvent.click(markButton)

    await waitFor(() => {
      expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe(
        '100',
      )
    })

    const takenButton = screen.getByRole('button', { name: /sudah diminum/ })
    fireEvent.click(takenButton)

    await waitFor(() => {
      expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe(
        '0',
      )
    })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/ttd/logs?date='),
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('menampilkan error aman saat pemuatan gagal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ error: 'gagal' }, 500)),
    )
    renderPage()

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Coba muat ulang' })).toBeTruthy()
  })

  it('menormalkan waktu HH:MM:SS saat edit agar simpan ulang tidak ditolak', async () => {
    const schedule = {
      id: 'sched-1',
      start_date: todayIso(),
      preferred_day: todayDay(),
      preferred_time: '19:00:00',
      instructions: null,
      active: true,
      created_at: '2026-12-16T00:00:00.000Z',
      updated_at: '2026-12-16T00:00:00.000Z',
    }
    let putBody: { preferred_time?: unknown } | null = null
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        putBody = JSON.parse(String(init.body))
        return Promise.resolve(jsonResponse({ schedule }, 200))
      }
      return Promise.resolve(jsonResponse({ schedule, logs: [] }))
    })
    vi.stubGlobal('fetch', fetchMock)
    renderPage()

    await screen.findByText('Jadwal konsumsi TTD')
    fireEvent.click(screen.getByRole('button', { name: 'Ubah jadwal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Simpan jadwal' }))

    await waitFor(() => {
      expect(putBody?.preferred_time).toBe('19:00')
    })
  })
})