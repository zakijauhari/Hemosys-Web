import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  handleRateLimitRequest,
  MAX_REQUEST_BODY_BYTES,
  RATE_LIMIT_ENDPOINT,
  type RateLimiterEnv,
} from '../../workers/sirani-rate-limiter/src/handler'
import {
  RATE_LIMIT_CATEGORIES,
  RATE_LIMIT_POLICIES,
} from '../../shared/rate-limit-policy'

const HASH_A = 'a'.repeat(64)
const HASH_B = 'b'.repeat(64)

function request(
  body: unknown,
  init: RequestInit & { rawBody?: string } = {},
): Request {
  const { rawBody, ...rest } = init
  const headers = new Headers(rest.headers)
  if (!headers.has('content-type')) headers.set('content-type', 'application/json')
  return new Request(`https://rate-limiter.internal${RATE_LIMIT_ENDPOINT}`, {
    method: 'POST',
    ...rest,
    headers,
    body: rawBody ?? JSON.stringify(body),
  })
}

function binding(result: unknown | (() => unknown)) {
  const limit = vi.fn(async () => {
    if (typeof result === 'function') return (result as () => unknown)()
    return result
  })
  return { limit }
}

function envFor(
  category: (typeof RATE_LIMIT_CATEGORIES)[number],
  value: ReturnType<typeof binding>,
): RateLimiterEnv {
  return {
    [RATE_LIMIT_POLICIES[category].bindingName]: value,
  } as RateLimiterEnv
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('sirani-rate-limiter handler', () => {
  it('memanggil binding kategori dengan key kategori + hash', async () => {
    const rate = binding({ success: true })
    const response = await handleRateLimitRequest(
      request({ category: 'auth', identifier_hash: HASH_A }),
      envFor('auth', rate),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(rate.limit).toHaveBeenCalledOnce()
    expect(rate.limit).toHaveBeenCalledWith({ key: `auth:${HASH_A}` })
    expect(JSON.stringify(rate.limit.mock.calls)).not.toContain('203.0.113.7')
  })

  it('success=false mengembalikan 200 success false (bukan 429)', async () => {
    const rate = binding({ success: false })
    const response = await handleRateLimitRequest(
      request({ category: 'deletion', identifier_hash: HASH_A }),
      envFor('deletion', rate),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: false })
  })

  it('mengisolasi binding dan key antar kategori serta pengguna', async () => {
    const auth = binding({ success: true })
    const consent = binding({ success: true })
    const env: RateLimiterEnv = {
      RATE_LIMIT_AUTH: auth,
      RATE_LIMIT_CONSENT: consent,
    }
    await handleRateLimitRequest(
      request({ category: 'auth', identifier_hash: HASH_A }),
      env,
    )
    await handleRateLimitRequest(
      request({ category: 'consent', identifier_hash: HASH_A }),
      env,
    )
    await handleRateLimitRequest(
      request({ category: 'consent', identifier_hash: HASH_B }),
      env,
    )
    expect(auth.limit).toHaveBeenCalledOnce()
    expect(auth.limit).toHaveBeenCalledWith({ key: `auth:${HASH_A}` })
    expect(consent.limit).toHaveBeenNthCalledWith(1, {
      key: `consent:${HASH_A}`,
    })
    expect(consent.limit).toHaveBeenNthCalledWith(2, {
      key: `consent:${HASH_B}`,
    })
  })

  it.each(RATE_LIMIT_CATEGORIES)(
    'kategori %s memakai binding yang benar',
    async (category) => {
      const rate = binding({ success: true })
      const response = await handleRateLimitRequest(
        request({ category, identifier_hash: HASH_A }),
        envFor(category, rate),
      )
      expect(response.status).toBe(200)
      expect(rate.limit).toHaveBeenCalledWith({
        key: `${category}:${HASH_A}`,
      })
    },
  )

  it('binding tidak tersedia -> 503', async () => {
    const response = await handleRateLimitRequest(
      request({ category: 'auth', identifier_hash: HASH_A }),
      {},
    )
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: 'rate_limiter_unavailable',
    })
  })

  it('binding error -> 503', async () => {
    const rate = binding(() => {
      throw new Error('internal')
    })
    const response = await handleRateLimitRequest(
      request({ category: 'auth', identifier_hash: HASH_A }),
      envFor('auth', rate),
    )
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: 'rate_limiter_unavailable',
    })
  })

  it.each([
    ['objek kosong', {}],
    ['null', null],
    ['string success', { success: 'true' }],
    ['angka success', { success: 1 }],
    ['array', []],
  ])('binding malformed (%s) -> 503', async (_label, result) => {
    const response = await handleRateLimitRequest(
      request({ category: 'auth', identifier_hash: HASH_A }),
      envFor('auth', binding(result)),
    )
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: 'rate_limiter_unavailable',
    })
  })
})

describe('validasi request sidecar', () => {
  it('menolak method selain POST dengan 405 + Allow', async () => {
    const rate = binding({ success: true })
    const response = await handleRateLimitRequest(
      new Request(`https://rate-limiter.internal${RATE_LIMIT_ENDPOINT}`),
      envFor('auth', rate),
    )
    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('POST')
    expect(rate.limit).not.toHaveBeenCalled()
  })

  it('menolak path selain /check dengan 404', async () => {
    const response = await handleRateLimitRequest(
      new Request('https://rate-limiter.internal/other', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ category: 'auth', identifier_hash: HASH_A }),
      }),
      {},
    )
    expect(response.status).toBe(404)
  })

  it('menolak content-type bukan application/json', async () => {
    const rate = binding({ success: true })
    const response = await handleRateLimitRequest(
      request(
        { category: 'auth', identifier_hash: HASH_A },
        { headers: { 'content-type': 'text/plain' } },
      ),
      envFor('auth', rate),
    )
    expect(response.status).toBe(400)
    expect(rate.limit).not.toHaveBeenCalled()
  })

  it('menerima content-type application/json dengan charset', async () => {
    const rate = binding({ success: true })
    const response = await handleRateLimitRequest(
      request(
        { category: 'auth', identifier_hash: HASH_A },
        { headers: { 'content-type': 'application/json; charset=utf-8' } },
      ),
      envFor('auth', rate),
    )
    expect(response.status).toBe(200)
  })

  it.each([
    ['JSON rusak', '{bukan json'],
    ['array', '[]'],
    ['null', 'null'],
    ['field kurang', JSON.stringify({ category: 'auth' })],
    ['field asing', JSON.stringify({ category: 'auth', identifier_hash: HASH_A, user_id: 'u1' })],
    ['identifier mentah', JSON.stringify({ category: 'auth', identifier: 'user-a' })],
    ['kategori asing', JSON.stringify({ category: 'admin', identifier_hash: HASH_A })],
    ['hash terlalu pendek', JSON.stringify({ category: 'auth', identifier_hash: 'abc' })],
    ['hash uppercase', JSON.stringify({ category: 'auth', identifier_hash: HASH_A.toUpperCase() })],
    ['hash non-hex', JSON.stringify({ category: 'auth', identifier_hash: 'g'.repeat(64) })],
    ['hash bukan string', JSON.stringify({ category: 'auth', identifier_hash: 123 })],
  ])('menolak payload tidak valid: %s', async (_label, rawBody) => {
    const rate = binding({ success: true })
    const response = await handleRateLimitRequest(
      request(null, { rawBody }),
      envFor('auth', rate),
    )
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'invalid_request' })
    expect(rate.limit).not.toHaveBeenCalled()
  })

  it('menolak body melebihi batas ukuran', async () => {
    const rate = binding({ success: true })
    const oversized = JSON.stringify({
      category: 'auth',
      identifier_hash: HASH_A,
      padding: 'x'.repeat(MAX_REQUEST_BODY_BYTES),
    })
    const response = await handleRateLimitRequest(
      request(null, { rawBody: oversized }),
      envFor('auth', rate),
    )
    expect(response.status).toBe(413)
    expect(rate.limit).not.toHaveBeenCalled()
  })

  it('tidak logging identitas, hash, atau detail error', async () => {
    const spies = [
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
    ]
    const rate = binding(() => {
      throw new Error('rahasia')
    })
    const response = await handleRateLimitRequest(
      request({ category: 'auth', identifier_hash: HASH_A }),
      envFor('auth', rate),
    )
    expect(response.status).toBe(503)
    const serialized = JSON.stringify(await response.json())
    expect(serialized).not.toContain(HASH_A)
    expect(serialized).not.toContain('rahasia')
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  })
})
