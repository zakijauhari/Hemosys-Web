import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  HttpError,
  requireAdmin,
  requireSuperAdmin,
} from '../../functions/api/admin/_lib/authorize'
import type { Env } from '../../functions/api/admin/_lib/types'

const env: Env = {
  SUPABASE_URL: 'https://contoh.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'uji',
}

interface FakeOptions {
  getUser?: () => Promise<{
    data: { user: { id: string } | null }
    error: { message: string } | null
  }>
  roles?: { data: { role: string }[] | null; error: { message: string } | null }
}

function makeClientFactory(options: FakeOptions): (env: Env) => SupabaseClient {
  return () =>
    ({
      auth: {
        getUser:
          options.getUser ??
          (async () => ({ data: { user: { id: 'user-c' } }, error: null })),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            in: () => ({
              limit: async () => options.roles ?? { data: [{ role: 'admin' }], error: null },
            }),
          }),
        }),
      }),
    }) as unknown as SupabaseClient
}

function requestWith(token?: string): Request {
  return new Request('https://hemosys.test/api/admin/respondents', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

describe('requireAdmin', () => {
  it('menolak request tanpa token (401)', async () => {
    await expect(requireAdmin(requestWith(), env, makeClientFactory({}))).rejects.toMatchObject({
      status: 401,
    })
  })

  it('menolak token tidak valid (401)', async () => {
    const factory = makeClientFactory({
      getUser: async () => ({ data: { user: null }, error: { message: 'invalid' } }),
    })
    await expect(requireAdmin(requestWith('rusak'), env, factory)).rejects.toMatchObject({
      status: 401,
    })
  })

  it('menolak pengguna tanpa role admin (403)', async () => {
    const factory = makeClientFactory({ roles: { data: [], error: null } })
    await expect(requireAdmin(requestWith('token'), env, factory)).rejects.toBeInstanceOf(
      HttpError,
    )
    await expect(requireAdmin(requestWith('token'), env, factory)).rejects.toMatchObject({
      status: 403,
    })
  })

  it('gagal verifikasi role menjadi 500, bukan lolos', async () => {
    const factory = makeClientFactory({
      roles: { data: null, error: { message: 'db down' } },
    })
    await expect(requireAdmin(requestWith('token'), env, factory)).rejects.toMatchObject({
      status: 500,
    })
  })

  it('menerima admin dan super_admin', async () => {
    for (const role of ['admin', 'super_admin']) {
      const factory = makeClientFactory({ roles: { data: [{ role }], error: null } })
      const context = await requireAdmin(requestWith('token'), env, factory)
      expect(context.userId).toBe('user-c')
      expect(context.role).toBe(role)
    }
  })
})

describe('requireSuperAdmin', () => {
  it('admin biasa ditolak (403)', async () => {
    const factory = makeClientFactory({ roles: { data: [{ role: 'admin' }], error: null } })
    await expect(
      requireSuperAdmin(requestWith('token'), env, factory),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('super_admin diterima', async () => {
    const factory = makeClientFactory({
      roles: { data: [{ role: 'super_admin' }], error: null },
    })
    const context = await requireSuperAdmin(requestWith('token'), env, factory)
    expect(context.role).toBe('super_admin')
    expect(context.userId).toBe('user-c')
  })

  it('tanpa token 401', async () => {
    await expect(
      requireSuperAdmin(requestWith(), env, makeClientFactory({})),
    ).rejects.toMatchObject({ status: 401 })
  })
})
