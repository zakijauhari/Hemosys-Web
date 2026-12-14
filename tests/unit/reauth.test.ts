import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  assertFreshAuthentication,
  getAuthenticationTime,
  parseJwtPayload,
  requireUser,
} from '../../functions/api/account/_lib/auth'
import type { Env } from '../../functions/api/admin/_lib/types'

const env: Env = {
  SUPABASE_URL: 'https://contoh.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'uji',
}

const NOW = 1_800_000_000

function base64Url(value: string): string {
  return Buffer.from(value).toString('base64url')
}

function token(payload: Record<string, unknown>): string {
  return `${base64Url('{"alg":"none"}')}.${base64Url(JSON.stringify(payload))}.tanda`
}

describe('parseJwtPayload & getAuthenticationTime', () => {
  it('membaca payload token', () => {
    expect(parseJwtPayload(token({ sub: 'user-a', auth_time: NOW }))).toMatchObject({
      sub: 'user-a',
      auth_time: NOW,
    })
  })

  it('token rusak mengembalikan null', () => {
    expect(parseJwtPayload('bukan-token')).toBeNull()
    expect(parseJwtPayload('a.b.c')).toBeNull()
  })

  it('mengutamakan auth_time', () => {
    expect(
      getAuthenticationTime({
        auth_time: NOW - 10,
        amr: [{ method: 'password', timestamp: NOW }],
      }),
    ).toBe(NOW - 10)
  })

  it('memakai timestamp amr terbaru bila auth_time tidak ada', () => {
    expect(
      getAuthenticationTime({
        amr: [
          { method: 'password', timestamp: NOW - 300 },
          { method: 'totp', timestamp: NOW - 60 },
        ],
      }),
    ).toBe(NOW - 60)
  })

  it('iat saja tidak dihitung sebagai autentikasi', () => {
    expect(getAuthenticationTime({ iat: NOW })).toBeNull()
  })
})

describe('assertFreshAuthentication', () => {
  it('menerima auth_time yang segar', () => {
    expect(() =>
      assertFreshAuthentication(token({ auth_time: NOW - 60 }), NOW),
    ).not.toThrow()
  })

  it('menolak sesi yang sudah lama (403)', () => {
    expect(() =>
      assertFreshAuthentication(token({ auth_time: NOW - 3600 }), NOW),
    ).toThrow(/reauth|Reautentikasi|lama/i)
  })

  it('menolak token tanpa auth_time/amr walau iat baru', () => {
    expect(() => assertFreshAuthentication(token({ iat: NOW }), NOW)).toThrow(
      /Reautentikasi/,
    )
  })

  it('menerima amr yang segar', () => {
    expect(() =>
      assertFreshAuthentication(
        token({ amr: [{ method: 'password', timestamp: NOW - 30 }] }),
        NOW,
      ),
    ).not.toThrow()
  })
})

describe('requireUser', () => {
  function request(tokenValue?: string): Request {
    return new Request('https://hemosys.test/api/account/age-band', {
      headers: tokenValue ? { Authorization: `Bearer ${tokenValue}` } : {},
    })
  }

  function factory(user: { id: string } | null): (env: Env) => SupabaseClient {
    return () =>
      ({
        auth: {
          getUser: async () => ({
            data: { user },
            error: user ? null : { message: 'invalid' },
          }),
        },
      }) as unknown as SupabaseClient
  }

  it('menolak tanpa token (401)', async () => {
    await expect(requireUser(request(), env, factory(null))).rejects.toMatchObject({
      status: 401,
    })
  })

  it('menolak token tidak valid (401)', async () => {
    await expect(
      requireUser(request('rusak'), env, factory(null)),
    ).rejects.toMatchObject({ status: 401 })
  })

  it('mengembalikan user id untuk token valid', async () => {
    const context = await requireUser(request('token'), env, factory({ id: 'user-a' }))
    expect(context.userId).toBe('user-a')
  })
})
