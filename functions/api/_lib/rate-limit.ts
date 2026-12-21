import { HttpError } from '../admin/_lib/authorize'
import type {
  Env,
  RateLimitBinding,
  RateLimitServiceBinding,
} from '../admin/_lib/types'
import {
  RATE_LIMIT_POLICIES,
  rateLimitKey,
  type RateLimitCategory,
} from '../../../shared/rate-limit-policy'

export { RATE_LIMIT_POLICIES, rateLimitKey } from '../../../shared/rate-limit-policy'
export type {
  RateLimitCategory,
  RateLimitPolicy,
  RateLimitScope,
} from '../../../shared/rate-limit-policy'

export type RateLimitBindingName =
  | 'RATE_LIMIT'
  | (typeof RATE_LIMIT_POLICIES)[RateLimitCategory]['bindingName']

export const RATE_LIMIT_MESSAGE = 'Terlalu banyak permintaan. Coba lagi nanti.'
export const RATE_LIMIT_UNAVAILABLE_MESSAGE =
  'Pembatas permintaan belum tersedia. Coba lagi nanti.'

export const RATE_LIMIT_SERVICE_URL = 'https://sirani-rate-limiter.internal/check'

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

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asBinding(value: unknown): RateLimitBinding | undefined {
  if (
    isPlainRecord(value) &&
    typeof (value as { limit?: unknown }).limit === 'function'
  ) {
    return value as unknown as RateLimitBinding
  }
  return undefined
}

function asServiceBinding(value: unknown): RateLimitServiceBinding | undefined {
  if (
    isPlainRecord(value) &&
    typeof (value as { fetch?: unknown }).fetch === 'function'
  ) {
    return value as unknown as RateLimitServiceBinding
  }
  return undefined
}

export function resolveRateLimitService(
  env: Env,
): RateLimitServiceBinding | undefined {
  return asServiceBinding(env.RATE_LIMIT_SERVICE)
}

// Binding native per kategori dipertahankan untuk kompatibilitas lokal/testing.
// Production Pages memakai RATE_LIMIT_SERVICE yang diprioritaskan di atas.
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
  if (resolveRateLimitService(env)) return []
  return (Object.keys(RATE_LIMIT_POLICIES) as RateLimitCategory[]).filter(
    (category) => !resolveRateLimitBinding(env, category),
  )
}

// Hanya CF-Connecting-IP (diisi Cloudflare, tidak bisa dipalsukan klien).
// X-Forwarded-For tidak dipercaya karena dapat disetel klien.
export function clientIp(request: Request): string {
  const ip = request.headers.get('CF-Connecting-IP')?.trim()
  if (!ip || ip.length > 64) return 'unknown'
  return ip
}

export async function hashRateLimitIdentifier(
  identifier: string,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(identifier),
  )
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

function parseOutcomeSuccess(value: unknown): boolean | undefined {
  if (!isPlainRecord(value)) return undefined
  const success = (value as { success?: unknown }).success
  return typeof success === 'boolean' ? success : undefined
}

async function checkServiceRateLimiter(
  service: RateLimitServiceBinding,
  category: RateLimitCategory,
  identifierHash: string,
): Promise<boolean> {
  const response = await service.fetch(
    new Request(RATE_LIMIT_SERVICE_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ category, identifier_hash: identifierHash }),
    }),
  )
  if (!response || response.status !== 200) {
    throw new Error('Rate limiter service returned non-200')
  }
  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    ?.trim()
    .toLowerCase()
  if (contentType !== 'application/json') {
    throw new Error('Rate limiter service returned non-JSON response')
  }
  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error('Rate limiter service returned invalid JSON')
  }
  const success = parseOutcomeSuccess(body)
  if (success === undefined) {
    throw new Error('Rate limiter service returned malformed result')
  }
  return success
}

async function checkNativeRateLimiter(
  binding: RateLimitBinding,
  category: RateLimitCategory,
  identifierHash: string,
): Promise<boolean> {
  const result: unknown = await binding.limit({
    key: rateLimitKey(category, identifierHash),
  })
  const success = parseOutcomeSuccess(result)
  if (success === undefined) {
    throw new Error('Rate limiter binding returned malformed result')
  }
  return success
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
  const service = resolveRateLimitService(env)
  const native = service ? undefined : resolveRateLimitBinding(env, category)
  if (!service && !native) {
    if (required) throw new RateLimitUnavailableError()
    return
  }

  let allowed: boolean
  try {
    const identifierHash = await hashRateLimitIdentifier(identifier)
    if (service) {
      allowed = await checkServiceRateLimiter(
        service,
        category,
        identifierHash,
      )
    } else {
      allowed = await checkNativeRateLimiter(
        native as RateLimitBinding,
        category,
        identifierHash,
      )
    }
  } catch {
    if (required) throw new RateLimitUnavailableError()
    return
  }

  if (!allowed) {
    throw new RateLimitReachedError()
  }
}
