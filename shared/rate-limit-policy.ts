export type RateLimitCategory =
  | 'auth'
  | 'screening_submit'
  | 'consent'
  | 'ttd_write'
  | 'ai_explanation'
  | 'deletion'

export type RateLimitScope = 'ip' | 'user'

export type RateLimitBindingName =
  | 'RATE_LIMIT_AUTH'
  | 'RATE_LIMIT_SCREENING'
  | 'RATE_LIMIT_CONSENT'
  | 'RATE_LIMIT_TTD'
  | 'RATE_LIMIT_AI'
  | 'RATE_LIMIT_DELETION'

export interface RateLimitPolicy {
  bindingName: RateLimitBindingName
  scope: RateLimitScope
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
    periodSeconds: 60,
  },
}

export const RATE_LIMIT_CATEGORIES = Object.keys(
  RATE_LIMIT_POLICIES,
) as RateLimitCategory[]

export function isRateLimitCategory(value: unknown): value is RateLimitCategory {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(RATE_LIMIT_POLICIES, value)
  )
}

export function rateLimitKey(
  category: RateLimitCategory,
  identifierHash: string,
): string {
  return `${category}:${identifierHash}`
}
