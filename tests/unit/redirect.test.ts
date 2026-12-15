import { describe, expect, it } from 'vitest'
import { getSafeReturnPath } from '../../src/features/auth/redirect'

const SCREENING_ID = '00000000-0000-4000-8000-0000000000aa'

describe('getSafeReturnPath', () => {
  it('menerima route protected yang dikenal, termasuk detail skrining', () => {
    for (const path of [
      '/dashboard',
      '/profile',
      '/screening',
      '/screening/history',
      `/screening/history/${SCREENING_ID}`,
    ]) {
      expect(getSafeReturnPath({ from: path })).toBe(path)
    }
  })

  it('mempertahankan query dan hash pada path yang sah', () => {
    expect(getSafeReturnPath({ from: '/screening/history?page=2#atas' })).toBe(
      '/screening/history?page=2#atas',
    )
  })

  it('menolak URL eksternal, protocol-relative, dan kredensial', () => {
    expect(getSafeReturnPath({ from: 'https://evil.example/dashboard' })).toBeNull()
    expect(getSafeReturnPath({ from: '//evil.example/dashboard' })).toBeNull()
    expect(
      getSafeReturnPath({ from: 'https://user:pass@hemosys.invalid/dashboard' }),
    ).toBeNull()
  })

  it('menolak path yang tidak dikenal atau bukan UUID detail', () => {
    expect(getSafeReturnPath({ from: '/admin' })).toBeNull()
    expect(getSafeReturnPath({ from: '/login' })).toBeNull()
    expect(getSafeReturnPath({ from: '/screening/history/bukan-uuid' })).toBeNull()
    expect(
      getSafeReturnPath({ from: `/screening/history/${SCREENING_ID}/extra` }),
    ).toBeNull()
  })

  it('mengembalikan null untuk state yang tidak valid', () => {
    expect(getSafeReturnPath(null)).toBeNull()
    expect(getSafeReturnPath(undefined)).toBeNull()
    expect(getSafeReturnPath({})).toBeNull()
    expect(getSafeReturnPath({ from: 42 })).toBeNull()
  })
})
