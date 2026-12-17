// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { AuthSession, AuthUser } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../../src/app/App'
import { AuthProvider } from '../../src/features/auth/AuthProvider'

const service = vi.hoisted(() => ({
  readInitialSession: vi.fn(),
  watchAuthState: vi.fn(),
  requestSignIn: vi.fn(),
  requestSignUp: vi.fn(),
  requestSignOut: vi.fn(),
  requestResendConfirmation: vi.fn(),
  requestPasswordReset: vi.fn(),
  requestPasswordUpdate: vi.fn(),
}))

vi.mock('../../src/features/auth/auth-service', () => service)

const demoUser = {
  id: '00000000-0000-4000-8000-00000000000a',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'uji-a@contoh.test',
  app_metadata: {},
  user_metadata: { display_name: 'Pengguna Uji' },
  identities: [],
  created_at: '2026-12-14T00:00:00.000Z',
} as AuthUser

const demoSession = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: demoUser,
} as AuthSession

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  )
}

function consentPayload() {
  return {
    notice: {
      version: 'sirani-privacy-2026-12-draft',
      title: 'Kebijakan Privasi',
      content_url: '/privacy',
      effective_from: '2026-12-01T00:00:00Z',
    },
    age_band: '16_17',
    consents: [],
    can_use_health_data: false,
    guardian_required: false,
    guardian_consent_status: 'not_required',
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  window.scrollTo = vi.fn()
  window.history.replaceState({}, '', '/')
  service.readInitialSession.mockResolvedValue(null)
  service.watchAuthState.mockImplementation(() => () => undefined)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})

describe('lupa kata sandi', () => {
  it('login menyediakan tautan ke halaman lupa kata sandi', async () => {
    renderAt('/login')
    await screen.findByRole('heading', { name: 'Masuk ke SIRANI' })
    const link = screen.getByRole('link', { name: 'Lupa kata sandi?' })
    expect(link.getAttribute('href')).toBe('/forgot-password')
  })

  it('permintaan valid memakai email dinormalisasi dan pesan generik', async () => {
    service.requestPasswordReset.mockResolvedValue({ error: null })

    renderAt('/forgot-password')
    await screen.findByRole('heading', { name: 'Lupa kata sandi' })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: '  uji@contoh.test ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim tautan reset' }))

    expect(
      await screen.findByRole('heading', { name: 'Periksa email kamu' }),
    ).toBeTruthy()
    expect(service.requestPasswordReset).toHaveBeenCalledWith('uji@contoh.test')
  })

  it('email tidak valid mencegah request ke layanan', async () => {
    renderAt('/forgot-password')
    await screen.findByRole('heading', { name: 'Lupa kata sandi' })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim tautan reset' }))

    expect(await screen.findByText('Email wajib diisi.')).toBeTruthy()
    expect(service.requestPasswordReset).not.toHaveBeenCalled()
  })

  it('rate limit ditampilkan sebagai pesan aman, bukan sukses', async () => {
    service.requestPasswordReset.mockResolvedValue({ error: { status: 429 } })

    renderAt('/forgot-password')
    await screen.findByRole('heading', { name: 'Lupa kata sandi' })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'uji@contoh.test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim tautan reset' }))

    expect(await screen.findByText(/Terlalu banyak permintaan/)).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Periksa email kamu' })).toBeNull()
  })
})

describe('atur ulang kata sandi', () => {
  it('tanpa sesi menampilkan tautan tidak berlaku', async () => {
    renderAt('/reset-password')
    expect(
      await screen.findByRole('heading', { name: 'Tautan reset tidak berlaku' }),
    ).toBeTruthy()
  })

  it('hash kedaluwarsa menampilkan pesan kedaluwarsa', async () => {
    window.location.hash = '#error=access_denied&error_code=otp_expired'
    renderAt('/reset-password')
    expect(await screen.findByText(/kedaluwarsa/)).toBeTruthy()
  })

  it('sesi recovery dapat menyimpan kata sandi baru', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)
    service.requestPasswordUpdate.mockResolvedValue({ error: null })

    renderAt('/reset-password')
    await screen.findByRole('heading', { name: 'Atur ulang kata sandi' })
    fireEvent.change(screen.getByLabelText('Kata sandi baru'), {
      target: { value: 'rahasia123' },
    })
    fireEvent.change(screen.getByLabelText('Konfirmasi kata sandi baru'), {
      target: { value: 'rahasia123' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Simpan kata sandi baru' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Kata sandi diperbarui' }),
    ).toBeTruthy()
    expect(service.requestPasswordUpdate).toHaveBeenCalledWith('rahasia123')
  })

  it('validasi mencegah request saat konfirmasi berbeda', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)

    renderAt('/reset-password')
    await screen.findByRole('heading', { name: 'Atur ulang kata sandi' })
    fireEvent.change(screen.getByLabelText('Kata sandi baru'), {
      target: { value: 'rahasia123' },
    })
    fireEvent.change(screen.getByLabelText('Konfirmasi kata sandi baru'), {
      target: { value: 'rahasia124' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Simpan kata sandi baru' }),
    )

    expect(
      await screen.findByText('Konfirmasi kata sandi tidak sama.'),
    ).toBeTruthy()
    expect(service.requestPasswordUpdate).not.toHaveBeenCalled()
  })

  it('error same_password ditampilkan tanpa membocorkan detail', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)
    service.requestPasswordUpdate.mockResolvedValue({
      error: { code: 'same_password', message: 'db detail' },
    })

    renderAt('/reset-password')
    await screen.findByRole('heading', { name: 'Atur ulang kata sandi' })
    fireEvent.change(screen.getByLabelText('Kata sandi baru'), {
      target: { value: 'rahasia123' },
    })
    fireEvent.change(screen.getByLabelText('Konfirmasi kata sandi baru'), {
      target: { value: 'rahasia123' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Simpan kata sandi baru' }),
    )

    const alert = await screen.findByText(/tidak boleh sama/)
    expect(alert.textContent).not.toContain('db detail')
  })
})

describe('callback konfirmasi email', () => {
  it('sesi valid diarahkan ke halaman persetujuan', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify(consentPayload()), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    )

    renderAt('/auth/callback')
    expect(
      await screen.findByRole('heading', { name: 'Persetujuan Privasi' }),
    ).toBeTruthy()
  })

  it('tautan kedaluwarsa menampilkan pesan konfirmasi gagal', async () => {
    window.location.hash = '#error=access_denied&error_code=otp_expired'
    renderAt('/auth/callback')
    expect(
      await screen.findByRole('heading', { name: 'Konfirmasi belum berhasil' }),
    ).toBeTruthy()
  })
})