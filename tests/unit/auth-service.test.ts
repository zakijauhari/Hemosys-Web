import { beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
}))

vi.mock('../../src/lib/supabase/client', () => ({
  supabase: { auth },
}))

import {
  readInitialSession,
  requestSignIn,
  requestSignOut,
  requestSignUp,
  watchAuthState,
} from '../../src/features/auth/auth-service'

const session = { access_token: 'token' }

beforeEach(() => {
  vi.clearAllMocks()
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
})
