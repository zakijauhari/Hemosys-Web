import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HttpError } from '../../functions/api/admin/_lib/authorize'
import type { Env } from '../../functions/api/admin/_lib/types'
import {
  enforceRateLimit,
  hashRateLimitIdentifier,
  RATE_LIMIT_MESSAGE,
  RATE_LIMIT_POLICIES,
  RateLimitReachedError,
  RateLimitUnavailableError,
  resolveRateLimitService,
  unavailableRateLimitCategories,
} from '../../functions/api/_lib/rate-limit'

const baseEnv: Env = {
  SUPABASE_URL: 'https://contoh.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'uji',
}
const requiredEnv: Env = {
  ...baseEnv,
  RATE_LIMIT_ENFORCEMENT: 'required',
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

function jsonResponse(
  body: unknown,
  status = 200,
  contentType = 'application/json',
): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': contentType },
  })
}

function service(
  handler: (request: Request) => Response | Promise<Response>,
) {
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init)
    return handler(request)
  })
  return { fetch }
}

function envWithService(
  handler: (request: Request) => Response | Promise<Response>,
  extra: Partial<Env> = {},
): Env {
  return {
    ...requiredEnv,
    RATE_LIMIT_SERVICE: service(handler),
    ...extra,
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('hash identifier', () => {
  it('menghasilkan SHA-256 hex lowercase yang deterministik', async () => {
    expect(await hashRateLimitIdentifier('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
    expect(await hashRateLimitIdentifier('user-a')).toBe(sha256('user-a'))
    expect(await hashRateLimitIdentifier('user-a')).not.toBe(
      await hashRateLimitIdentifier('user-b'),
    )
  })
})

describe('Service Binding ke sidecar', () => {
  it('mengirim kategori + identifier ter-hash melalui POST /check tanpa identitas mentah', async () => {
    let captured: Request | undefined
    const svc = service((request) => {
      captured = request
      return jsonResponse({ success: true })
    })
    await enforceRateLimit(
      { ...baseEnv, RATE_LIMIT_SERVICE: svc },
      'ai_explanation',
      'email-rahasia@contoh.test',
    )
    expect(svc.fetch).toHaveBeenCalledOnce()
    const request = captured as Request
    expect(request.method).toBe('POST')
    expect(new URL(request.url).pathname).toBe('/check')
    expect(request.headers.get('content-type')).toBe('application/json')
    const rawBody = await request.text()
    expect(rawBody).not.toContain('email-rahasia')
    expect(JSON.parse(rawBody)).toEqual({
      category: 'ai_explanation',
      identifier_hash: sha256('email-rahasia@contoh.test'),
    })
  })

  it('tidak mengirim IP mentah untuk kategori auth', async () => {
    let rawBody = ''
    const svc = service(async (request) => {
      rawBody = await request.text()
      return jsonResponse({ success: true })
    })
    await enforceRateLimit(
      { ...baseEnv, RATE_LIMIT_SERVICE: svc },
      'auth',
      '203.0.113.7',
    )
    expect(rawBody).not.toContain('203.0.113.7')
    expect(JSON.parse(rawBody)).toEqual({
      category: 'auth',
      identifier_hash: sha256('203.0.113.7'),
    })
  })

  it('success=false -> 429 dengan pesan publik yang tetap', async () => {
    const env = envWithService(() => jsonResponse({ success: false }))
    await expect(
      enforceRateLimit(env, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitReachedError)
    await expect(
      enforceRateLimit(env, 'consent', 'user-a'),
    ).rejects.toMatchObject({
      status: 429,
      message: RATE_LIMIT_MESSAGE,
    })
  })

  it('success=true -> request dilanjutkan', async () => {
    const env = envWithService(() => jsonResponse({ success: true }))
    await expect(
      enforceRateLimit(env, 'screening_submit', 'user-a'),
    ).resolves.toBeUndefined()
  })

  it.each([
    ['objek kosong', {}],
    ['null', null],
    ['string success', { success: 'true' }],
    ['angka success', { success: 1 }],
    ['success null', { success: null }],
    ['array', []],
  ])('respons sidecar malformed (%s) di mode wajib -> 503', async (_label, body) => {
    const env = envWithService(() => jsonResponse(body))
    await expect(
      enforceRateLimit(env, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)
  })

  it.each([400, 429, 500, 503, 204])(
    'status sidecar %s diperlakukan sebagai kegagalan limiter, bukan 429',
    async (status) => {
      const env = envWithService(() => jsonResponse({ success: false }, status))
      const error = await enforceRateLimit(env, 'consent', 'user-a').catch(
        (caught: unknown) => caught,
      )
      expect(error).toBeInstanceOf(RateLimitUnavailableError)
      expect((error as HttpError).status).toBe(503)
    },
  )

  it('content-type bukan JSON, JSON rusak, atau fetch error -> 503', async () => {
    const wrongType = envWithService(() =>
      jsonResponse({ success: true }, 200, 'text/plain'),
    )
    await expect(
      enforceRateLimit(wrongType, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)

    const invalidJson = envWithService(
      () =>
        new Response('bukan json', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    )
    await expect(
      enforceRateLimit(invalidJson, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)

    const thrown = envWithService(() => {
      throw new Error('sidecar down')
    })
    await expect(
      enforceRateLimit(thrown, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)
  })

  it('mode opsional fail-open saat sidecar error atau respons malformed', async () => {
    const thrown = {
      ...baseEnv,
      RATE_LIMIT_SERVICE: service(() => {
        throw new Error('sidecar down')
      }),
    }
    await expect(
      enforceRateLimit(thrown, 'consent', 'user-a'),
    ).resolves.toBeUndefined()

    const malformed = {
      ...baseEnv,
      RATE_LIMIT_SERVICE: service(() => jsonResponse({})),
    }
    await expect(
      enforceRateLimit(malformed, 'consent', 'user-a'),
    ).resolves.toBeUndefined()
  })

  it('service binding diprioritaskan dan kegagalannya tidak fallback ke binding native', async () => {
    const native = {
      limit: vi.fn(async () => ({ success: true })),
    }
    const env = envWithService(() => jsonResponse({}, 503), {
      RATE_LIMIT_CONSENT: native,
    })
    await expect(
      enforceRateLimit(env, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)
    expect(native.limit).not.toHaveBeenCalled()

    const success = service(() => jsonResponse({ success: true }))
    const envSuccess = {
      ...requiredEnv,
      RATE_LIMIT_SERVICE: success,
      RATE_LIMIT_CONSENT: native,
    }
    await expect(
      enforceRateLimit(envSuccess, 'consent', 'user-a'),
    ).resolves.toBeUndefined()
    expect(native.limit).not.toHaveBeenCalled()
  })

  it('binding native malformed juga menjadi 503 di mode wajib', async () => {
    const env: Env = {
      ...requiredEnv,
      RATE_LIMIT_CONSENT: {
        limit: vi.fn(async () => ({}) as never),
      },
    }
    await expect(
      enforceRateLimit(env, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)
  })

  it('mengisolasi batas antar pengguna dan antar kategori', async () => {
    const counts = new Map<string, number>()
    const env = {
      ...requiredEnv,
      RATE_LIMIT_SERVICE: service(async (request) => {
        const body = (await request.json()) as {
          category: keyof typeof RATE_LIMIT_POLICIES
          identifier_hash: string
        }
        const key = `${body.category}:${body.identifier_hash}`
        const next = (counts.get(key) ?? 0) + 1
        counts.set(key, next)
        return jsonResponse({
          success: next <= RATE_LIMIT_POLICIES[body.category].limit,
        })
      }),
    }

    for (let i = 0; i < 10; i += 1) {
      await enforceRateLimit(env, 'ai_explanation', 'user-a')
    }
    await expect(
      enforceRateLimit(env, 'ai_explanation', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitReachedError)
    await expect(
      enforceRateLimit(env, 'screening_submit', 'user-a'),
    ).resolves.toBeUndefined()
    await expect(
      enforceRateLimit(env, 'ai_explanation', 'user-b'),
    ).resolves.toBeUndefined()

    for (let i = 0; i < 10; i += 1) {
      await enforceRateLimit(env, 'consent', 'user-a')
    }
    await expect(
      enforceRateLimit(env, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitReachedError)
    await expect(
      enforceRateLimit(env, 'ttd_write', 'user-a'),
    ).resolves.toBeUndefined()
  })

  it('tidak logging identitas atau detail error sidecar', async () => {
    const spies = [
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
    ]
    const env = envWithService(() => {
      throw new Error('detail internal user-a')
    })
    await expect(
      enforceRateLimit(env, 'consent', 'user-a'),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  })
})

describe('deteksi Service Binding', () => {
  it('mengenali service binding valid dan mengabaikan objek tidak valid', () => {
    const svc = service(() => jsonResponse({ success: true }))
    expect(
      resolveRateLimitService({ ...baseEnv, RATE_LIMIT_SERVICE: svc }),
    ).toBe(svc)
    expect(
      resolveRateLimitService({
        ...baseEnv,
        RATE_LIMIT_SERVICE: { fetch: 'bukan-fungsi' } as never,
      }),
    ).toBeUndefined()
  })

  it('service binding dianggap mencakup semua kategori untuk diagnostik', () => {
    const env = {
      ...requiredEnv,
      RATE_LIMIT_SERVICE: service(() => jsonResponse({ success: true })),
    }
    expect(unavailableRateLimitCategories(env)).toEqual([])
  })
})
