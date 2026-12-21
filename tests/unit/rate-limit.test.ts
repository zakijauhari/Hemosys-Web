import { afterEach, describe, expect, it, vi } from 'vitest'
import { HttpError } from '../../functions/api/admin/_lib/authorize'
import type { Env } from '../../functions/api/admin/_lib/types'
import {
  clientIp,
  enforceRateLimit,
  isRateLimitRequired,
  RATE_LIMIT_MESSAGE,
  RATE_LIMIT_POLICIES,
  RATE_LIMIT_UNAVAILABLE_MESSAGE,
  RateLimitReachedError,
  RateLimitUnavailableError,
  hashRateLimitIdentifier,
  rateLimitKey,
  resolveRateLimitBinding,
  unavailableRateLimitCategories,
} from '../../functions/api/_lib/rate-limit'

const baseEnv: Env = {
  SUPABASE_URL: 'https://contoh.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'uji',
}

function binding(result: { success: boolean } | Error) {
  const limit = vi.fn(async () => {
    if (result instanceof Error) throw result
    return result
  })
  return { limit }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('enforceRateLimit', () => {
  it('fail open saat binding tidak dikonfigurasi', async () => {
    await expect(
      enforceRateLimit(baseEnv, 'screening_submit', 'user-a'),
    ).resolves.toBeUndefined()
  })

  it('mengirim key kategori + hash SHA-256 identitas ke binding', async () => {
    const rate = binding({ success: true })
    await enforceRateLimit(
      { ...baseEnv, RATE_LIMIT_SCREENING: rate },
      'screening_submit',
      'user-a',
    )
    const hash = await hashRateLimitIdentifier('user-a')
    expect(rate.limit).toHaveBeenCalledWith({
      key: rateLimitKey('screening_submit', hash),
    })
    expect(JSON.stringify(rate.limit.mock.calls)).not.toContain('user-a')
  })

  it('melempar 429 saat limit tercapai', async () => {
    const rate = binding({ success: false })
    await expect(
      enforceRateLimit(
        { ...baseEnv, RATE_LIMIT_SCREENING: rate },
        'screening_submit',
        'user-a',
      ),
    ).rejects.toMatchObject({ status: 429, message: RATE_LIMIT_MESSAGE })
  })

  it('pesan 429 tidak memuat identitas atau data sensitif', async () => {
    const rate = binding({ success: false })
    try {
      await enforceRateLimit(
        { ...baseEnv, RATE_LIMIT_AI: rate },
        'ai_explanation',
        'email-rahasia@contoh.test',
      )
      throw new Error('harusnya melempar')
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError)
      const message = (error as HttpError).message
      expect(message).toBe(RATE_LIMIT_MESSAGE)
      expect(message).not.toContain('email-rahasia')
    }
  })

  it('fail open dan tidak logging saat binding error', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    await expect(
      enforceRateLimit(
        { ...baseEnv, RATE_LIMIT_AI: binding(new Error('db internal rahasia')) },
        'ai_explanation',
        'user-a',
      ),
    ).resolves.toBeUndefined()

    expect(errorSpy).not.toHaveBeenCalled()
    expect(warnSpy).not.toHaveBeenCalled()
    expect(logSpy).not.toHaveBeenCalled()
  })
})

describe('resolveRateLimitBinding', () => {
  it('memakai binding khusus kategori bila tersedia', () => {
    const screening = binding({ success: true })
    const generic = binding({ success: true })
    const resolved = resolveRateLimitBinding(
      { ...baseEnv, RATE_LIMIT_SCREENING: screening, RATE_LIMIT: generic },
      'screening_submit',
    )
    expect(resolved).toBe(screening)
  })

  it('jatuh ke RATE_LIMIT umum bila binding kategori tidak ada', () => {
    const generic = binding({ success: true })
    const resolved = resolveRateLimitBinding(
      { ...baseEnv, RATE_LIMIT: generic },
      'consent',
    )
    expect(resolved).toBe(generic)
  })

  it('mengabaikan nilai binding yang tidak valid', () => {
    const resolved = resolveRateLimitBinding(
      { ...baseEnv, RATE_LIMIT: { limit: 'bukan-fungsi' } as never },
      'auth',
    )
    expect(resolved).toBeUndefined()
  })
})

describe('kebijakan rate limit', () => {
  it('memisahkan kategori endpoint dan cakupan key', () => {
    const categories = Object.keys(RATE_LIMIT_POLICIES)
    expect(categories.sort()).toEqual(
      [
        'ai_explanation',
        'auth',
        'consent',
        'deletion',
        'screening_submit',
        'ttd_write',
      ].sort(),
    )
    expect(RATE_LIMIT_POLICIES.auth.scope).toBe('ip')
    expect(RATE_LIMIT_POLICIES.screening_submit.scope).toBe('user')
    expect(RATE_LIMIT_POLICIES.deletion.bindingName).toBe(
      'RATE_LIMIT_DELETION',
    )
    expect(RATE_LIMIT_POLICIES.deletion.limit).toBe(5)
    expect(RATE_LIMIT_POLICIES.deletion.periodSeconds).toBe(60)
    expect(RATE_LIMIT_POLICIES.deletion.scope).toBe('user')
  })

  it('key berbeda per kategori dan identitas', () => {
    expect(rateLimitKey('consent', 'u1')).not.toBe(rateLimitKey('ttd_write', 'u1'))
    expect(rateLimitKey('consent', 'u1')).not.toBe(rateLimitKey('consent', 'u2'))
  })
})

describe('clientIp', () => {
  it('hanya memakai CF-Connecting-IP', () => {
    const request = new Request('https://sirani.test/api', {
      headers: {
        'CF-Connecting-IP': '203.0.113.7',
        'X-Forwarded-For': '10.0.0.1',
      },
    })
    expect(clientIp(request)).toBe('203.0.113.7')
  })

  it('mengembalikan unknown bila header tidak ada', () => {
    expect(clientIp(new Request('https://sirani.test/api'))).toBe('unknown')
  })
})

describe('mode production vs local', () => {
  it('default opsional (fail open) tanpa penanda production', () => {
    expect(isRateLimitRequired(baseEnv)).toBe(false)
  })

  it('ENVIRONMENT=production mewajibkan limiter', () => {
    expect(isRateLimitRequired({ ...baseEnv, ENVIRONMENT: 'production' })).toBe(
      true,
    )
  })

  it('override optional menang atas ENVIRONMENT=production', () => {
    expect(
      isRateLimitRequired({
        ...baseEnv,
        ENVIRONMENT: 'production',
        RATE_LIMIT_ENFORCEMENT: 'optional',
      }),
    ).toBe(false)
  })

  it('RATE_LIMIT_ENFORCEMENT=required mewajibkan limiter', () => {
    expect(
      isRateLimitRequired({ ...baseEnv, RATE_LIMIT_ENFORCEMENT: 'required' }),
    ).toBe(true)
  })
})

describe('fail-safe di mode wajib', () => {
  const requiredEnv: Env = {
    ...baseEnv,
    RATE_LIMIT_ENFORCEMENT: 'required',
  }

  it('binding tidak tersedia => 503, bukan 429 dan bukan dilewati', async () => {
    const promise = enforceRateLimit(requiredEnv, 'auth', '203.0.113.7')
    await expect(promise).rejects.toBeInstanceOf(RateLimitUnavailableError)
    await expect(
      enforceRateLimit(requiredEnv, 'auth', '203.0.113.7'),
    ).rejects.toMatchObject({
      status: 503,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    })
  })

  it('binding gagal => 503, bukan fail-open', async () => {
    await expect(
      enforceRateLimit(
        {
          ...requiredEnv,
          RATE_LIMIT_CONSENT: binding(new Error('limiter down')),
        },
        'consent',
        'user-a',
      ),
    ).rejects.toBeInstanceOf(RateLimitUnavailableError)
  })

  it('limit tercapai => 429 yang berbeda dari kegagalan konfigurasi', async () => {
    await expect(
      enforceRateLimit(
        {
          ...requiredEnv,
          RATE_LIMIT_DELETION: binding({ success: false }),
        },
        'deletion',
        'user-a',
      ),
    ).rejects.toBeInstanceOf(RateLimitReachedError)
    await expect(
      enforceRateLimit(
        {
          ...requiredEnv,
          RATE_LIMIT_DELETION: binding({ success: false }),
        },
        'deletion',
        'user-a',
      ),
    ).rejects.toMatchObject({ status: 429, message: RATE_LIMIT_MESSAGE })
  })

  it('binding tersedia dan lolos => request diproses', async () => {
    await expect(
      enforceRateLimit(
        {
          ...requiredEnv,
          RATE_LIMIT_DELETION: binding({ success: true }),
        },
        'deletion',
        'user-a',
      ),
    ).resolves.toBeUndefined()
  })

  it('mendeteksi kategori yang belum punya limiter', () => {
    expect(unavailableRateLimitCategories(requiredEnv).sort()).toEqual(
      Object.keys(RATE_LIMIT_POLICIES).sort(),
    )
    const partiallyConfigured = unavailableRateLimitCategories({
      ...requiredEnv,
      RATE_LIMIT_AI: binding({ success: true }),
    })
    expect(partiallyConfigured).not.toContain('ai_explanation')
    expect(partiallyConfigured).toContain('auth')
  })
})