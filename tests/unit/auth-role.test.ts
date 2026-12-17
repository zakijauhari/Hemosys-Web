import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchUserRole,
  homeForRole,
  isAdminRole,
} from '../../src/features/auth/role'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('role helpers', () => {
  it('homeForRole mengarahkan admin ke /admin dan siswi ke /dashboard', () => {
    expect(homeForRole('admin')).toBe('/admin')
    expect(homeForRole('super_admin')).toBe('/admin')
    expect(homeForRole('student')).toBe('/dashboard')
  })

  it('isAdminRole hanya benar untuk admin/super_admin', () => {
    expect(isAdminRole('admin')).toBe(true)
    expect(isAdminRole('super_admin')).toBe(true)
    expect(isAdminRole('student')).toBe(false)
  })

  it('fetchUserRole membaca role dari backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ role: 'admin' }) })),
    )
    await expect(fetchUserRole('token')).resolves.toBe('admin')
  })

  it('fetchUserRole fail-closed ke student bila respons bukan admin', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ role: null }) })),
    )
    await expect(fetchUserRole('token')).resolves.toBe('student')
  })

  it('fetchUserRole fail-closed ke student bila respons tidak ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, json: async () => ({}) })),
    )
    await expect(fetchUserRole('token')).resolves.toBe('student')
  })

  it('fetchUserRole fail-closed ke student bila jaringan gagal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network')
      }),
    )
    await expect(fetchUserRole('token')).resolves.toBe('student')
  })

  it('tanpa token dianggap student', async () => {
    await expect(fetchUserRole('')).resolves.toBe('student')
  })
})
