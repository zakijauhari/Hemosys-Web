import { describe, expect, it } from 'vitest'
import {
  getPasswordResetErrorMessage,
  getPasswordUpdateErrorMessage,
  getSignInErrorMessage,
  getSignOutErrorMessage,
  getSignUpErrorMessage,
} from '../../src/features/auth/auth-errors'
import { getSafeReturnPath } from '../../src/features/auth/redirect'
import {
  hasErrors,
  validateForgotPassword,
  validateLogin,
  validateRegister,
  validateResetPassword,
} from '../../src/features/auth/validation'

describe('validasi autentikasi', () => {
  it('login menerima email valid dan kata sandi terisi', () => {
    expect(
      validateLogin({ email: ' uji@contoh.test ', password: 'rahasia123' }),
    ).toEqual({})
  })

  it('login menolak email tidak valid dan kata sandi kosong', () => {
    expect(validateLogin({ email: 'bukan-email', password: '' })).toEqual({
      email: 'Masukkan alamat email yang valid.',
      password: 'Kata sandi wajib diisi.',
    })
  })

  it('registrasi menolak nama kosong, email salah, dan sandi pendek', () => {
    const errors = validateRegister({
      displayName: '   ',
      email: 'salah',
      password: 'pendek',
      confirmPassword: 'beda',
    })

    expect(errors.displayName).toBe('Nama lengkap wajib diisi.')
    expect(errors.email).toBe('Masukkan alamat email yang valid.')
    expect(errors.password).toBe('Kata sandi minimal 8 karakter.')
    expect(errors.confirmPassword).toBe('Konfirmasi kata sandi tidak sama.')
    expect(hasErrors(errors)).toBe(true)
  })

  it('registrasi menerima isian valid dan membatasi nama 80 karakter', () => {
    expect(
      validateRegister({
        displayName: 'Pengguna Uji',
        email: 'uji@contoh.test',
        password: 'rahasia123',
        confirmPassword: 'rahasia123',
      }),
    ).toEqual({})

    expect(
      validateRegister({
        displayName: 'a'.repeat(81),
        email: 'uji@contoh.test',
        password: 'rahasia123',
        confirmPassword: 'rahasia123',
      }).displayName,
    ).toBe('Nama lengkap maksimal 80 karakter.')
  })
})

describe('validasi reset kata sandi', () => {
  it('lupa kata sandi menolak email kosong/tidak valid', () => {
    expect(validateForgotPassword({ email: '' })).toEqual({
      email: 'Email wajib diisi.',
    })
    expect(validateForgotPassword({ email: 'bukan-email' })).toEqual({
      email: 'Masukkan alamat email yang valid.',
    })
    expect(validateForgotPassword({ email: ' uji@contoh.test ' })).toEqual({})
  })

  it('reset kata sandi menolak sandi pendek dan konfirmasi berbeda', () => {
    const errors = validateResetPassword({
      password: 'pendek',
      confirmPassword: 'beda',
    })
    expect(errors.password).toBe('Kata sandi minimal 8 karakter.')
    expect(errors.confirmPassword).toBe('Konfirmasi kata sandi tidak sama.')
    expect(hasErrors(errors)).toBe(true)
  })

  it('reset kata sandi menerima isian valid', () => {
    expect(
      validateResetPassword({
        password: 'rahasia123',
        confirmPassword: 'rahasia123',
      }),
    ).toEqual({})
  })
})

describe('pesan error reset/update kata sandi', () => {
  it('tidak membocorkan detail internal dan memetakan rate limit/jaringan', () => {
    const generic = getPasswordResetErrorMessage({
      message: 'relation users does not exist',
    })
    expect(generic).not.toContain('relation')
    expect(getPasswordResetErrorMessage({ status: 429 })).toContain(
      'Terlalu banyak permintaan',
    )
    expect(
      getPasswordResetErrorMessage({ name: 'AuthRetryableFetchError' }),
    ).toContain('Tidak dapat terhubung')
  })

  it('update kata sandi memetakan same_password dan weak_password', () => {
    expect(getPasswordUpdateErrorMessage({ code: 'same_password' })).toContain(
      'tidak boleh sama',
    )
    expect(getPasswordUpdateErrorMessage({ code: 'weak_password' })).toContain(
      'belum memenuhi syarat',
    )
    expect(getPasswordUpdateErrorMessage({ code: 'unexpected' })).not.toContain(
      'token',
    )
  })
})

describe('getSafeReturnPath', () => {
  it('menerima path aplikasi yang diizinkan', () => {
    expect(getSafeReturnPath({ from: '/dashboard' })).toBe('/dashboard')
    expect(getSafeReturnPath({ from: '/profile?tab=akun#data' })).toBe(
      '/profile?tab=akun#data',
    )
    expect(getSafeReturnPath({ from: '/education' })).toBe('/education')
  })

  it('menolak URL eksternal, protocol-relative, dan path tak dikenal', () => {
    expect(getSafeReturnPath({ from: 'https://jahat.test/dashboard' })).toBeNull()
    expect(getSafeReturnPath({ from: '//jahat.test/dashboard' })).toBeNull()
    expect(getSafeReturnPath({ from: '/admin' })).toBeNull()
    expect(getSafeReturnPath({ from: 'javascript:alert(1)' })).toBeNull()
  })

  it('mengabaikan state yang tidak valid', () => {
    expect(getSafeReturnPath(null)).toBeNull()
    expect(getSafeReturnPath('dashboard')).toBeNull()
    expect(getSafeReturnPath({ from: 123 })).toBeNull()
    expect(getSafeReturnPath({})).toBeNull()
  })
})

describe('pesan error autentikasi', () => {
  it('login gagal tidak membocorkan detail kredensial', () => {
    const message = getSignInErrorMessage({
      code: 'invalid_credentials',
      status: 400,
      message: 'database detail',
    })

    expect(message).toBe('Email atau kata sandi tidak sesuai.')
    expect(message).not.toContain('database')
  })

  it('memetakan email belum dikonfirmasi, rate limit, dan gangguan jaringan', () => {
    expect(getSignInErrorMessage({ code: 'email_not_confirmed' })).toContain(
      'Email belum dikonfirmasi',
    )
    expect(getSignInErrorMessage({ status: 429 })).toContain(
      'Terlalu banyak percobaan',
    )
    expect(getSignInErrorMessage({ name: 'AuthRetryableFetchError' })).toContain(
      'Tidak dapat terhubung',
    )
  })

  it('registrasi memetakan kata sandi lemah dan error generik', () => {
    expect(getSignUpErrorMessage({ code: 'weak_password' })).toContain(
      'Kata sandi belum memenuhi syarat',
    )
    expect(getSignUpErrorMessage({ code: 'unexpected_failure' })).toBe(
      'Pendaftaran belum berhasil. Periksa kembali data yang dimasukkan lalu coba lagi.',
    )
  })

  it('logout selalu memberi pesan aman', () => {
    expect(getSignOutErrorMessage()).not.toContain('token')
  })
})
