import { describe, expect, it } from 'vitest'
import {
  hasAuthRedirectError,
  parseAuthRedirect,
  readAuthRedirect,
} from '../../src/features/auth/auth-callback'

describe('parseAuthRedirect', () => {
  it('membaca error dan tipe dari hash implicit grant', () => {
    const info = parseAuthRedirect(
      '',
      '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
    )
    expect(info.error).toBe('access_denied')
    expect(info.errorCode).toBe('otp_expired')
    expect(info.errorDescription).toContain('Email link')
    expect(hasAuthRedirectError(info)).toBe(true)
  })

  it('membaca tipe recovery tanpa error', () => {
    const info = parseAuthRedirect('', '#type=recovery&access_token=abc')
    expect(info.type).toBe('recovery')
    expect(hasAuthRedirectError(info)).toBe(false)
  })

  it('memprioritaskan hash atas query dan menerima query saja', () => {
    const fromQuery = parseAuthRedirect('?error_code=otp_expired', '')
    expect(fromQuery.errorCode).toBe('otp_expired')
    const fromHash = parseAuthRedirect('?error=query', '#error=hash')
    expect(fromHash.error).toBe('hash')
  })

  it('mengembalikan kosong untuk URL tanpa parameter auth', () => {
    const info = parseAuthRedirect('', '')
    expect(info).toEqual({
      type: null,
      error: null,
      errorCode: null,
      errorDescription: null,
    })
    expect(hasAuthRedirectError(info)).toBe(false)
  })
})

describe('readAuthRedirect tanpa window', () => {
  it('aman bila window tidak tersedia', () => {
    expect(readAuthRedirect()).toEqual({
      type: null,
      error: null,
      errorCode: null,
      errorDescription: null,
    })
  })
})