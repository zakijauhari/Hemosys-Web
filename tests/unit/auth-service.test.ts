import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  resend: vi.fn(),
}))

vi.mock('../../src/lib/supabase/client', () => ({
  supabase: { auth },
}))

import {
  readInitialSession,
  requestPasswordReset,
  requestPasswordUpdate,
  requestResendConfirmation,
  requestSignIn,
  requestSignOut,
  requestSignUp,
  watchAuthState,
} from '../../src/features/auth/auth-service'

const session = { access_token: 'token' }

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('auth service', () => {
  it('login memakai signInWithPassword tanpa menyimpan kata sandi', async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { session }, error: null })

    const result = await requestSignIn({
      email: 'uji@contoh.test',
      password: 'rahasia123',
    })

    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'uji@contoh.test',
      password: 'rahasia123',
    })
    expect(result).toEqual({ session, error: null })
  })

  it('registrasi mengirim display_name sebagai metadata', async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null })

    await requestSignUp({
      displayName: 'Pengguna Uji',
      email: 'uji@contoh.test',
      password: 'rahasia123',
    })

    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'uji@contoh.test',
      password: 'rahasia123',
      options: { data: { display_name: 'Pengguna Uji' } },
    })
  })

  it('logout memakai signOut Supabase', async () => {
    auth.signOut.mockResolvedValue({ error: null })

    await requestSignOut()

    expect(auth.signOut).toHaveBeenCalledOnce()
  })

  it('getSession menjadi sumber sesi awal', async () => {
    auth.getSession.mockResolvedValue({ data: { session }, error: null })

    await expect(readInitialSession()).resolves.toBe(session)
  })

  it('error getSession dilempar agar provider memakai state aman', async () => {
    auth.getSession.mockResolvedValue({
      data: { session: null },
      error: { message: 'gagal' },
    })

    await expect(readInitialSession()).rejects.toEqual({ message: 'gagal' })
  })

  it('watchAuthState meneruskan sesi dan unsubscribe dengan benar', () => {
    const unsubscribe = vi.fn()
    const onChange = vi.fn()
    auth.onAuthStateChange.mockImplementation((callback) => {
      callback('SIGNED_IN', session)
      return { data: { subscription: { unsubscribe } } }
    })

    const stop = watchAuthState(onChange)

    expect(onChange).toHaveBeenCalledWith(session)
    stop()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })

  it('registrasi mengarahkan konfirmasi ke /auth/callback same-origin', async () => {
    vi.stubGlobal('window', { location: { origin: 'https://sirani.test' } })
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null })

    await requestSignUp({
      displayName: 'Pengguna Uji',
      email: 'uji@contoh.test',
      password: 'rahasia123',
    })

    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          emailRedirectTo: 'https://sirani.test/auth/callback',
        }),
      }),
    )
  })

  it('reset password memakai resetPasswordForEmail dengan redirect same-origin', async () => {
    vi.stubGlobal('window', { location: { origin: 'https://sirani.test' } })
    auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null })

    const result = await requestPasswordReset('uji@contoh.test')

    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'uji@contoh.test',
      { redirectTo: 'https://sirani.test/reset-password' },
    )
    expect(result).toEqual({ error: null })
  })

  it('update password memakai updateUser dengan kata sandi baru', async () => {
    auth.updateUser.mockResolvedValue({ data: { user: {} }, error: null })

    const result = await requestPasswordUpdate('sandiBaru123')

    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'sandiBaru123' })
    expect(result).toEqual({ error: null })
  })

  it('tanpa window, redirect tidak diisi (aman di non-browser)', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null })

    await requestPasswordReset('uji@contoh.test')

    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'uji@contoh.test',
      { redirectTo: undefined },
    )
  })

  it('kirim ulang konfirmasi memakai auth.resend dengan redirect same-origin', async () => {
    vi.stubGlobal('window', { location: { origin: 'https://sirani.test' } })
    auth.resend.mockResolvedValue({ data: {}, error: null })

    const result = await requestResendConfirmation('uji@contoh.test')

    expect(auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'uji@contoh.test',
      options: { emailRedirectTo: 'https://sirani.test/auth/callback' },
    })
    expect(result).toEqual({ error: null })
  })

  it('redirect memakai VITE_PUBLIC_SITE_URL bila diisi (production)', async () => {
    vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://sirani.my.id')
    vi.stubGlobal('window', { location: { origin: 'https://other.test' } })
    auth.resend.mockResolvedValue({ data: {}, error: null })

    await requestResendConfirmation('uji@contoh.test')

    expect(auth.resend).toHaveBeenCalledWith(
      expect.objectContaining({
        options: { emailRedirectTo: 'https://sirani.my.id/auth/callback' },
      }),
    )
  })
})
