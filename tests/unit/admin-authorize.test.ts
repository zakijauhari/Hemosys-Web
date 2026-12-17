import { describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Env } from '../../functions/api/admin/_lib/types'
import {
  HttpError,
  requireAdmin,
  requireSuperAdmin,
} from '../../functions/api/admin/_lib/authorize'

function fakeClient(options: {
  user?: { id: string } | null
  userError?: unknown
  roleRows?: { role: string }[] | null
  roleError?: unknown
}): SupabaseClient {
  return {
    auth: {
      getUser: async () => ({
        data: { user: options.user === undefined ? { id: 'u1' } : options.user },
        error: options.userError ?? null,
      }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          in: () => ({
            limit: async () => ({
              data: options.roleRows ?? [],
              error: options.roleError ?? null,
            }),
          }),
        }),
      }),
    }),
  } as unknown as SupabaseClient
}

function request(token?: string): Request {
  return new Request('http://localhost/api/admin/respondents', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

describe('requireAdmin', () => {
  it('mengizinkan admin dan mengembalikan konteks', async () => {
    const makeClient = () => fakeClient({ roleRows: [{ role: 'admin' }] })
    const context = await requireAdmin(request('t'), {} as Env, makeClient)
    expect(context.role).toBe('admin')
    expect(context.userId).toBe('u1')
  })

  it('menerima super_admin', async () => {
    const makeClient = () => fakeClient({ roleRows: [{ role: 'super_admin' }] })
    const context = await requireAdmin(request('t'), {} as Env, makeClient)
    expect(context.role).toBe('super_admin')
  })

  it('menolak pengguna tanpa role admin dengan 403', async () => {
    const makeClient = () => fakeClient({ roleRows: [] })
    await expect(
      requireAdmin(request('t'), {} as Env, makeClient),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('menolak tanpa token dengan 401', async () => {
    const makeClient = () => fakeClient({})
    await expect(
      requireAdmin(request(), {} as Env, makeClient),
    ).rejects.toBeInstanceOf(HttpError)
  })

  it('menolak token tidak valid dengan 401', async () => {
    const makeClient = () =>
      fakeClient({ user: null, userError: { message: 'invalid' } })
    await expect(
      requireAdmin(request('t'), {} as Env, makeClient),
    ).rejects.toMatchObject({ status: 401 })
  })
})

describe('requireSuperAdmin', () => {
  it('menolak admin biasa dengan 403', async () => {
    const makeClient = () => fakeClient({ roleRows: [{ role: 'admin' }] })
    await expect(
      requireSuperAdmin(request('t'), {} as Env, makeClient),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('mengizinkan super_admin', async () => {
    const makeClient = () => fakeClient({ roleRows: [{ role: 'super_admin' }] })
    const context = await requireSuperAdmin(request('t'), {} as Env, makeClient)
    expect(context.role).toBe('super_admin')
  })
})
