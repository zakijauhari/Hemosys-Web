// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AuthSession } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConsentPage } from '../../src/pages/ConsentPage'
import { AuthContext } from '../../src/features/auth/auth-context'
import type { AuthContextValue } from '../../src/features/auth/auth-types'

const session = {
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
    user_metadata: {},
    identities: [],
    created_at: '2026-12-14T00:00:00.000Z',
  },
} as unknown as AuthSession

function authValue(): AuthContextValue {
  return {
    status: 'authenticated',
    session,
    user: session.user,
    signIn: async () => ({ ok: true }),
    signUp: async () => ({ ok: true, requiresEmailConfirmation: false }),
    signOut: async () => ({ ok: true }),
    resendConfirmation: async () => ({ ok: true }),
    requestPasswordReset: async () => ({ ok: true }),
    updatePassword: async () => ({ ok: true }),
  }
}

const notice = {
  version: 'sirani-privacy-2026-12-draft',
  title: 'Kebijakan Privasi SIRANI (draft untuk peninjauan)',
  content_url: '/privacy',
  effective_from: '2026-12-14T09:00:11Z',
}

// guardian_required is present in the API contract but must be ignored by the UI.
const overviewPending = {
  notice,
  age_band: '12_15',
  consents: [],
  latest: {},
  can_use_health_data: false,
  guardian_required: true,
  guardian_consent_status: 'not_available',
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response
}

function renderPage() {
  return render(
    <AuthContext.Provider value={authValue()}>
      <MemoryRouter initialEntries={['/consent']}>
        <ConsentPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ConsentPage', () => {
  it('menampilkan dua checkbox wajib + satu opsional AI tanpa elemen wali', async () => {
    global.fetch = vi.fn(async () => jsonResponse(overviewPending)) as unknown as typeof fetch

    renderPage()
    await screen.findByText(/Dokumen yang kamu setujui/)

    const boxes = screen.getAllByRole('checkbox')
    expect(boxes).toHaveLength(3)
    expect(screen.getByText(/Opsional\./)).toBeTruthy()
    expect(screen.queryByText(/persetujuan wali/i)).toBeNull()
    expect(screen.queryByText(/Ringkasan cepat/i)).toBeNull()
    expect(screen.queryByText(/belum untuk peluncuran publik/i)).toBeNull()
  })

  it('memakai styling checkbox yang seragam', async () => {
    global.fetch = vi.fn(async () => jsonResponse(overviewPending)) as unknown as typeof fetch

    renderPage()
    await screen.findByText(/Dokumen yang kamu setujui/)

    const boxes = screen.getAllByRole('checkbox')
    expect(boxes[0].className).toBe(boxes[1].className)
    expect(boxes[0].className).toBe(boxes[2].className)
    expect(boxes[0].className).toMatch(/\bh-5\b/)
    expect(boxes[0].className).toMatch(/\bw-5\b/)
  })

  it('AI opsional: lanjut tanpa AI, body default ai_explanation false', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (method === 'POST') return jsonResponse(overviewPending)
      return jsonResponse(overviewPending)
    })
    global.fetch = fetchMock as unknown as typeof fetch

    renderPage()
    await screen.findByText(/Dokumen yang kamu setujui/)

    const button = screen.getByRole('button', { name: /Setuju dan lanjutkan/i }) as HTMLButtonElement
    expect(button.disabled).toBe(true)

    fireEvent.click(screen.getByLabelText(/Saya menyetujui penggunaan layanan SIRANI/i))
    expect(button.disabled).toBe(true)

    fireEvent.click(screen.getByLabelText(/Saya menyetujui pemrosesan data kesehatan/i))
    expect(button.disabled).toBe(false)

    fireEvent.click(button)
    await waitFor(() => {
      const postCall = fetchMock.mock.calls.find(
        ([, init]) => (init?.method ?? 'GET').toUpperCase() === 'POST',
      )
      expect(postCall).toBeTruthy()
    })
    const postCall = fetchMock.mock.calls.find(
      ([, init]) => (init?.method ?? 'GET').toUpperCase() === 'POST',
    )
    const body = JSON.parse(String(postCall?.[1]?.body))
    expect(body).toEqual({
      notice_version: notice.version,
      service: true,
      health_data: true,
      ai_explanation: false,
    })
  })

  it('mengirim ai_explanation true bila checkbox opsional dicentang', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      return jsonResponse(overviewPending)
    })
    global.fetch = fetchMock as unknown as typeof fetch

    renderPage()
    await screen.findByText(/Dokumen yang kamu setujui/)

    fireEvent.click(screen.getByLabelText(/Saya menyetujui penggunaan layanan SIRANI/i))
    fireEvent.click(screen.getByLabelText(/Saya menyetujui pemrosesan data kesehatan/i))
    fireEvent.click(screen.getByLabelText(/diproses oleh\s+layanan AI eksternal/i))
    fireEvent.click(screen.getByRole('button', { name: /Setuju dan lanjutkan/i }))

    await waitFor(() => {
      const postCall = fetchMock.mock.calls.find(
        ([, init]) => (init?.method ?? 'GET').toUpperCase() === 'POST',
      )
      expect(postCall).toBeTruthy()
    })
    const postCall = fetchMock.mock.calls.find(
      ([, init]) => (init?.method ?? 'GET').toUpperCase() === 'POST',
    )
    const body = JSON.parse(String(postCall?.[1]?.body))
    expect(body.ai_explanation).toBe(true)
  })

  it('dapat mengaktifkan persetujuan AI dari status tercatat', async () => {
    const overviewGranted = {
      ...overviewPending,
      can_use_health_data: true,
      latest: {},
    }
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      return jsonResponse(overviewGranted)
    })
    global.fetch = fetchMock as unknown as typeof fetch

    renderPage()
    await screen.findByText(/Persetujuanmu sudah tercatat/)

    fireEvent.click(screen.getByRole('button', { name: /Aktifkan penjelasan AI/i }))

    await waitFor(() => {
      const postCall = fetchMock.mock.calls.find(
        ([, init]) => (init?.method ?? 'GET').toUpperCase() === 'POST',
      )
      expect(postCall).toBeTruthy()
    })
    const postCall = fetchMock.mock.calls.find(
      ([, init]) => (init?.method ?? 'GET').toUpperCase() === 'POST',
    )
    const body = JSON.parse(String(postCall?.[1]?.body))
    expect(body.ai_explanation).toBe(true)
    expect(body.service).toBe(true)
    expect(body.health_data).toBe(true)
  })

  it('menampilkan pemberitahuan saat consent tersimpan masih versi notice lama', async () => {
    const outdated = {
      ...overviewPending,
      notice: { ...overviewPending.notice, version: 'sirani-privacy-2026-12-v2' },
      can_use_health_data: false,
      latest: {
        service: {
          purpose: 'service',
          status: 'granted',
          notice_version: 'sirani-privacy-2026-12-draft',
          decided_at: '2026-12-01T00:00:00Z',
        },
        health_data: {
          purpose: 'health_data',
          status: 'granted',
          notice_version: 'sirani-privacy-2026-12-draft',
          decided_at: '2026-12-01T00:00:00Z',
        },
      },
    }
    global.fetch = vi.fn(async () => jsonResponse(outdated)) as unknown as typeof fetch

    renderPage()
    expect(
      await screen.findByText(/Kebijakan Privasi telah diperbarui ke versi/i),
    ).toBeTruthy()
  })
})