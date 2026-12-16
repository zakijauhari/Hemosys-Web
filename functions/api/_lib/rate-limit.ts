import { HttpError } from '../admin/_lib/authorize'
import type { Env, RateLimitBinding } from '../admin/_lib/types'

export type RateLimitCategory =
  | 'auth'
  | 'screening_submit'
  | 'consent'
  | 'ttd_write'
  | 'ai_explanation'
  | 'deletion'

export type RateLimitScope = 'ip' | 'user'

export type RateLimitBindingName =
  | 'RATE_LIMIT'
  | 'RATE_LIMIT_AUTH'
  | 'RATE_LIMIT_SCREENING'
  | 'RATE_LIMIT_CONSENT'
  | 'RATE_LIMIT_TTD'
  | 'RATE_LIMIT_AI'
  | 'RATE_LIMIT_DELETION'

export interface RateLimitPolicy {
  bindingName: RateLimitBindingName
  scope: RateLimitScope
  // Nilai di bawah hanya dokumentasi; batas sebenarnya diatur pada konfigurasi
  // binding Cloudflare (wrangler/dashboard), bukan di kode ini.
  limit: number
  periodSeconds: number
}

export const RATE_LIMIT_POLICIES: Record<RateLimitCategory, RateLimitPolicy> = {
  auth: { bindingName: 'RATE_LIMIT_AUTH', scope: 'ip', limit: 30, periodSeconds: 60 },
  screening_submit: {
    bindingName: 'RATE_LIMIT_SCREENING',
    scope: 'user',
    limit: 10,
    periodSeconds: 60,
  },
  consent: { bindingName: 'RATE_LIMIT_CONSENT', scope: 'user', limit: 10, periodSeconds: 60 },
  ttd_write: { bindingName: 'RATE_LIMIT_TTD', scope: 'user', limit: 30, periodSeconds: 60 },
  ai_explanation: {
    bindingName: 'RATE_LIMIT_AI',
    scope: 'user',
    limit: 10,
    periodSeconds: 60,
  },
  deletion: {
    bindingName: 'RATE_LIMIT_DELETION',
    scope: 'user',
    limit: 5,
    periodSeconds: 300,
  },
}

export const RATE_LIMIT_MESSAGE = 'Terlalu banyak permintaan. Coba lagi nanti.'
export const RATE_LIMIT_UNAVAILABLE_MESSAGE =
  'Pembatas permintaan belum tersedia. Coba lagi nanti.'

// 429: batas tercapai (perilaku normal). 503: limiter tidak tersedia/gagal
// (masalah konfigurasi), sengaja dibedakan agar tidak tertukar dengan 429.
export class RateLimitReachedError extends HttpError {
  constructor() {
    super(429, RATE_LIMIT_MESSAGE)
  }
}

export class RateLimitUnavailableError extends HttpError {
  constructor() {
    super(503, RATE_LIMIT_UNAVAILABLE_MESSAGE)
  }
}

function asBinding(value: unknown): RateLimitBinding | undefined {
  if (
    value &&
    typeof value === 'object' &&
    typeof (value as RateLimitBinding).limit === 'function'
  ) {
    return value as RateLimitBinding
  }
  return undefined
}

// Binding per kategori dipakai bila ada; jika tidak, jatuh ke `RATE_LIMIT`
// umum. Bila keduanya tidak ada, pemanggil menentukan fail-open/fail-safe.
export function resolveRateLimitBinding(
  env: Env,
  category: RateLimitCategory,
): RateLimitBinding | undefined {
  const bindings = env as unknown as Record<string, unknown>
  return (
    asBinding(bindings[RATE_LIMIT_POLICIES[category].bindingName]) ??
    asBinding(bindings.RATE_LIMIT)
  )
}

// Production wajib: `RATE_LIMIT_ENFORCEMENT=required`, atau `ENVIRONMENT=production`.
// Override `optional` tetap menang agar dev dapat memaksa fail-open.
export function isRateLimitRequired(env: Env): boolean {
  const explicit = (env.RATE_LIMIT_ENFORCEMENT ?? '').trim().toLowerCase()
  if (explicit === 'required') return true
  if (explicit === 'optional') return false
  return (env.ENVIRONMENT ?? '').trim().toLowerCase() === 'production'
}

// Dipakai untuk deteksi/diagnostik: kategori yang belum punya limiter.
export function unavailableRateLimitCategories(env: Env): RateLimitCategory[] {
  return (Object.keys(RATE_LIMIT_POLICIES) as RateLimitCategory[]).filter(
    (category) => !resolveRateLimitBinding(env, category),
  )
}

export function rateLimitKey(
  category: RateLimitCategory,
  identifier: string,
): string {
  return `${category}:${identifier}`
}

// Hanya CF-Connecting-IP (diisi Cloudflare, tidak bisa dipalsukan klien).
// X-Forwarded-For tidak dipercaya karena dapat disetel klien.
export function clientIp(request: Request): string {
  const ip = request.headers.get('CF-Connecting-IP')?.trim()
  if (!ip || ip.length > 64) return 'unknown'
  return ip
}

// Fail-open hanya untuk local/dev/testing (mode opsional). Dalam mode wajib,
// limiter yang tidak tersedia atau gagal menjadi 503, bukan dilewati diam-diam.
// Tidak ada logging agar key/PII tidak bocor.
export async function enforceRateLimit(
  env: Env,
  category: RateLimitCategory,
  identifier: string,
): Promise<void> {
  const required = isRateLimitRequired(env)
  const binding = resolveRateLimitBinding(env, category)
  if (!binding) {
    if (required) throw new RateLimitUnavailableError()
    return
  }

  let result: { success: boolean } | undefined
  try {
    result = await binding.limit({ key: rateLimitKey(category, identifier) })
  } catch {
    if (required) throw new RateLimitUnavailableError()
    return
  }

  if (result && result.success === false) {
    throw new RateLimitReachedError()
  }
}