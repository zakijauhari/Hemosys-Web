import {
  RATE_LIMIT_POLICIES,
  isRateLimitCategory,
  rateLimitKey,
  type RateLimitBindingName,
  type RateLimitCategory,
} from '../../../shared/rate-limit-policy'

export const RATE_LIMIT_ENDPOINT = '/check'
export const MAX_REQUEST_BODY_BYTES = 512
const HASH_PATTERN = /^[0-9a-f]{64}$/

export interface RateLimiterEnv {
  RATE_LIMIT_AUTH?: RateLimit
  RATE_LIMIT_SCREENING?: RateLimit
  RATE_LIMIT_CONSENT?: RateLimit
  RATE_LIMIT_TTD?: RateLimit
  RATE_LIMIT_AI?: RateLimit
  RATE_LIMIT_DELETION?: RateLimit
}

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders,
    },
  })
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function resolveBinding(
  env: RateLimiterEnv,
  category: RateLimitCategory,
): RateLimit | undefined {
  const bindingName: RateLimitBindingName = RATE_LIMIT_POLICIES[category].bindingName
  const value = (env as unknown as Record<string, unknown>)[bindingName]
  if (
    isPlainRecord(value) &&
    typeof (value as { limit?: unknown }).limit === 'function'
  ) {
    return value as unknown as RateLimit
  }
  return undefined
}

function outcomeSuccess(value: unknown): boolean | undefined {
  if (!isPlainRecord(value)) return undefined
  const success = (value as { success?: unknown }).success
  return typeof success === 'boolean' ? success : undefined
}

export async function handleRateLimitRequest(
  request: Request,
  env: RateLimiterEnv,
): Promise<Response> {
  const url = new URL(request.url)
  if (url.pathname !== RATE_LIMIT_ENDPOINT) {
    return jsonResponse({ error: 'not_found' }, 404)
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405, { allow: 'POST' })
  }

  const contentType = request.headers
    .get('content-type')
    ?.split(';')[0]
    ?.trim()
    .toLowerCase()
  if (contentType !== 'application/json') {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }

  const contentLength = request.headers.get('content-length')
  if (contentLength !== null) {
    const parsedLength = Number(contentLength)
    if (!Number.isFinite(parsedLength) || parsedLength < 0) {
      return jsonResponse({ error: 'invalid_request' }, 400)
    }
    if (parsedLength > MAX_REQUEST_BODY_BYTES) {
      return jsonResponse({ error: 'payload_too_large' }, 413)
    }
  }

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BODY_BYTES) {
    return jsonResponse({ error: 'payload_too_large' }, 413)
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }
  if (!isPlainRecord(body)) {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }
  const keys = Object.keys(body)
  if (
    keys.length !== 2 ||
    !keys.includes('category') ||
    !keys.includes('identifier_hash')
  ) {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }
  const category = body.category
  const identifierHash = body.identifier_hash
  if (!isRateLimitCategory(category)) {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }
  if (typeof identifierHash !== 'string' || !HASH_PATTERN.test(identifierHash)) {
    return jsonResponse({ error: 'invalid_request' }, 400)
  }

  const binding = resolveBinding(env, category)
  if (!binding) {
    return jsonResponse({ error: 'rate_limiter_unavailable' }, 503)
  }

  let result: unknown
  try {
    result = await binding.limit({
      key: rateLimitKey(category, identifierHash),
    })
  } catch {
    return jsonResponse({ error: 'rate_limiter_unavailable' }, 503)
  }

  const success = outcomeSuccess(result)
  if (success === undefined) {
    return jsonResponse({ error: 'rate_limiter_unavailable' }, 503)
  }
  return jsonResponse({ success })
}
