// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AuthSession, AuthUser } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../../src/app/App'
import { AuthProvider } from '../../src/features/auth/AuthProvider'
import { useAuth } from '../../src/features/auth/auth-context'

const service = vi.hoisted(() => ({
  readInitialSession: vi.fn(),
  watchAuthState: vi.fn(),
  requestSignIn: vi.fn(),
  requestSignUp: vi.fn(),
  requestSignOut: vi.fn(),
  requestResendConfirmation: vi.fn(),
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

let authListener: ((session: AuthSession | null) => void) | null = null
let unsubscribe = vi.fn()

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  )
}

function fillLogin() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: '  uji-a@contoh.test ' },
  })
  fireEvent.change(screen.getByLabelText('Kata sandi'), {
    target: { value: 'rahasia123' },
  })
}

function fillRegistration() {
  fireEvent.change(screen.getByLabelText('Nama lengkap'), {
    target: { value: 'Pengguna Baru' },
  })
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'baru@contoh.test' },
  })
  fireEvent.change(screen.getByLabelText('Kata sandi'), {
    target: { value: 'rahasia123' },
  })
  fireEvent.change(screen.getByLabelText('Konfirmasi kata sandi'), {
    target: { value: 'rahasia123' },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  authListener = null
  unsubscribe = vi.fn()
  window.scrollTo = vi.fn()
  service.readInitialSession.mockResolvedValue(null)
  service.watchAuthState.mockImplementation((callback) => {
    authListener = callback
    return unsubscribe
  })
})

afterEach(() => {
  cleanup()
})

describe('AuthProvider dan route guard', () => {
  it('tidak menampilkan konten protected selama sesi diperiksa', async () => {
    let resolveInitial: (session: AuthSession | null) => void = () => undefined
    service.readInitialSession.mockReturnValue(
      new Promise((resolve) => {
        resolveInitial = resolve
      }),
    )

    renderAt('/dashboard')

    expect(screen.getByText('Memeriksa sesi...')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).toBeNull()

    await act(async () => {
      resolveInitial(null)
    })

    expect(
      await screen.findByRole('heading', { name: 'Masuk ke SIRANI' }),
    ).toBeTruthy()
  })

  it('menampilkan dashboard untuk sesi awal yang valid', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)

    renderAt('/dashboard')

    expect(
      await screen.findByRole('heading', { name: 'Dashboard', level: 1 }),
    ).toBeTruthy()
  })

  it('pengguna authenticated yang membuka login diarahkan ke dashboard', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)

    renderAt('/login')

    expect(
      await screen.findByRole('heading', { name: 'Dashboard', level: 1 }),
    ).toBeTruthy()
  })

  it('login mengembalikan pengguna ke halaman protected yang dituju', async () => {
    service.requestSignIn.mockResolvedValue({ session: demoSession, error: null })

    renderAt('/profile')
    expect(
      await screen.findByRole('heading', { name: 'Masuk ke SIRANI' }),
    ).toBeTruthy()

    fillLogin()
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(
      await screen.findByRole('heading', { name: 'Profil', level: 1 }),
    ).toBeTruthy()
    expect(service.requestSignIn).toHaveBeenCalledWith({
      email: 'uji-a@contoh.test',
      password: 'rahasia123',
    })
  })

  it('deep link skrining kembali ke skrining setelah login', async () => {
    service.requestSignIn.mockResolvedValue({ session: demoSession, error: null })

    renderAt('/screening')
    expect(
      await screen.findByRole('heading', { name: 'Masuk ke SIRANI' }),
    ).toBeTruthy()

    fillLogin()
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(
      await screen.findByRole('heading', {
        name: 'Kuesioner Skrining Awal',
        level: 1,
      }),
    ).toBeTruthy()
  })

  it('tujuan redirect eksternal diabaikan dan login kembali ke dashboard', async () => {
    service.requestSignIn.mockResolvedValue({ session: demoSession, error: null })

    render(
      <AuthProvider>
        <MemoryRouter
          initialEntries={[
            {
              pathname: '/login',
              state: { from: 'https://evil.example/dashboard' },
            },
          ]}
        >
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    )
    await screen.findByRole('heading', { name: 'Masuk ke SIRANI' })
    expect(
      screen.queryByText('Silakan masuk untuk melanjutkan ke halaman yang kamu tuju.'),
    ).toBeNull()

    fillLogin()
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(
      await screen.findByRole('heading', { name: 'Dashboard', level: 1 }),
    ).toBeTruthy()
  })

  it('validasi login mencegah request dan menampilkan error field', async () => {
    renderAt('/login')
    await screen.findByRole('heading', { name: 'Masuk ke SIRANI' })

    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByText('Email wajib diisi.')).toBeTruthy()
    expect(screen.getByText('Kata sandi wajib diisi.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Email'))
    expect(service.requestSignIn).not.toHaveBeenCalled()
  })

  it('validasi registrasi memfokuskan isian pertama yang salah', async () => {
    renderAt('/register')
    await screen.findByRole('heading', { name: 'Buat akun SIRANI' })

    fireEvent.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(await screen.findByText('Nama lengkap wajib diisi.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Nama lengkap'))
    expect(service.requestSignUp).not.toHaveBeenCalled()
  })

  it('error login tampil tanpa meninggalkan halaman', async () => {
    service.requestSignIn.mockResolvedValue({
      session: null,
      error: { code: 'invalid_credentials' },
    })

    renderAt('/login')
    await screen.findByRole('heading', { name: 'Masuk ke SIRANI' })
    fillLogin()
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(
      await screen.findByText('Email atau kata sandi tidak sesuai.'),
    ).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Masuk ke SIRANI' })).toBeTruthy()
  })

  it('registrasi tanpa sesi menampilkan instruksi konfirmasi email', async () => {
    service.requestSignUp.mockResolvedValue({ session: null, error: null })

    renderAt('/register')
    await screen.findByRole('heading', { name: 'Buat akun SIRANI' })
    fillRegistration()
    fireEvent.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(
      await screen.findByRole('heading', { name: 'Periksa email kamu' }),
    ).toBeTruthy()
    expect(screen.getByText('baru@contoh.test')).toBeTruthy()
    expect(service.requestSignUp).toHaveBeenCalledWith({
      displayName: 'Pengguna Baru',
      email: 'baru@contoh.test',
      password: 'rahasia123',
    })
  })

  it('registrasi dengan sesi langsung diarahkan ke dashboard', async () => {
    service.requestSignUp.mockResolvedValue({ session: demoSession, error: null })

    renderAt('/register')
    await screen.findByRole('heading', { name: 'Buat akun SIRANI' })
    fillRegistration()
    fireEvent.click(screen.getByRole('button', { name: 'Daftar' }))

    expect(
      await screen.findByRole('heading', { name: 'Dashboard', level: 1 }),
    ).toBeTruthy()
  })

  it('logout gagal mempertahankan sesi dan menampilkan error', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)
    service.requestSignOut.mockResolvedValue({
      error: { message: 'jaringan putus' },
    })

    renderAt('/dashboard')
    await screen.findByRole('heading', { name: 'Dashboard', level: 1 })
    fireEvent.click(
      screen.getByRole('button', { name: 'Keluar dari akun Pengguna Uji' }),
    )

    expect(
      await screen.findByText(
        'Keluar dari akun gagal. Periksa koneksi lalu coba lagi.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'Dashboard', level: 1 }),
    ).toBeTruthy()
  })

  it('logout sukses dan event session berakhir mengarahkan ke login', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)
    service.requestSignOut.mockResolvedValue({ error: null })

    renderAt('/dashboard')
    await screen.findByRole('heading', { name: 'Dashboard', level: 1 })
    fireEvent.click(
      screen.getByRole('button', { name: 'Keluar dari akun Pengguna Uji' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Masuk ke SIRANI' }),
    ).toBeTruthy()
  })

  it('event auth dari listener memperbarui state dan mengakhiri sesi', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)

    renderAt('/dashboard')
    await screen.findByRole('heading', { name: 'Dashboard', level: 1 })

    await act(async () => {
      authListener?.(null)
    })

    expect(
      await screen.findByRole('heading', { name: 'Masuk ke SIRANI' }),
    ).toBeTruthy()
  })
})

describe('AuthProvider lifecycle', () => {
  function AuthProbe() {
    const { status, user } = useAuth()
    return (
      <div>
        <output data-testid="status">{status}</output>
        <span>{user?.email ?? 'tanpa-user'}</span>
      </div>
    )
  }

  it('event auth saat restore menang atas getSession yang basi dan unsubscribe saat unmount', async () => {
    let resolveInitial: (session: AuthSession | null) => void = () => undefined
    service.readInitialSession.mockReturnValue(
      new Promise((resolve) => {
        resolveInitial = resolve
      }),
    )

    const { unmount } = render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    expect(screen.getByTestId('status').textContent).toBe('loading')

    await act(async () => {
      authListener?.(demoSession)
    })
    expect(screen.getByTestId('status').textContent).toBe('loading')

    await act(async () => {
      resolveInitial(null)
    })

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    })
    expect(screen.getByText('uji-a@contoh.test')).toBeTruthy()

    unmount()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })

  it('event refresh sesi memperbarui token di context', async () => {
    service.readInitialSession.mockResolvedValue(demoSession)

    function SessionProbe() {
      const { session } = useAuth()
      return <output data-testid="token">{session?.access_token ?? 'none'}</output>
    }

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('token').textContent).toBe('token')
    })

    await act(async () => {
      authListener?.({
        ...demoSession,
        access_token: 'token-hasil-refresh',
      } as AuthSession)
    })

    expect(screen.getByTestId('token').textContent).toBe('token-hasil-refresh')
  })
})
