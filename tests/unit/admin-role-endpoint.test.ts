import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'
import { HttpError } from '../../functions/api/admin/_lib/authorize'

const auth = vi.hoisted(() => ({ requireUser: vi.fn() }))
vi.mock('../../functions/api/account/_lib/auth', () => ({
  requireUser: auth.requireUser,
}))
vi.mock('../../functions/api/_lib/rate-limit', () => ({
  enforceRateLimit: async () => {},
  clientIp: () => '127.0.0.1',
}))

import { onRequestGet } from '../../functions/api/account/role'

function clientWith(
  roleRows: { role: string }[] | null,
  error: unknown = null,
) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          in: () => ({
            limit: async () => ({ data: roleRows, error }),
          }),
        }),
      }),
    }),
  }
}

async function invoke(): Promise<Response> {
  const request = new Request('http://localhost/api/account/role', {
    headers: { Authorization: 'Bearer token' },
  })
  const context = {
    request,
    env: {} as Env,
    params: {},
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return onRequestGet(context)
}

describe('GET /api/account/role', () => {
  it('mengembalikan role admin dari user_roles', async () => {
    auth.requireUser.mockResolvedValue({
      client: clientWith([{ role: 'admin' }]),
      userId: 'u1',
    })
    const response = await invoke()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ role: 'admin' })
  })

  it('mengembalikan super_admin bila tercatat', async () => {
    auth.requireUser.mockResolvedValue({
      client: clientWith([{ role: 'super_admin' }]),
      userId: 'u1',
    })
    expect(await (await invoke()).json()).toEqual({ role: 'super_admin' })
  })

  it('mengembalikan null untuk pengguna tanpa role admin (fail-closed)', async () => {
    auth.requireUser.mockResolvedValue({
      client: clientWith([]),
      userId: 'u1',
    })
    expect(await (await invoke()).json()).toEqual({ role: null })
  })

  it('menolak tanpa autentikasi dengan 401', async () => {
    auth.requireUser.mockRejectedValue(
      new HttpError(401, 'Token autentikasi diperlukan'),
    )
    expect((await invoke()).status).toBe(401)
  })
})
