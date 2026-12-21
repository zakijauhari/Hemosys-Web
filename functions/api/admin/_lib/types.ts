// Binding rate limiting Cloudflare (`limit({ key })`). Dipertahankan untuk
// kompatibilitas lokal/testing; production Pages memakai RATE_LIMIT_SERVICE.
export interface RateLimitBinding {
  limit(input: { key: string }): Promise<{ success: boolean }>
}

// Service Binding ke Worker sidecar `sirani-rate-limiter`.
export interface RateLimitServiceBinding {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

export interface Env {
  SUPABASE_URL: string
  SUPABASE_SERVICE_ROLE_KEY: string
  TOKENHARBOR_API_KEY?: string
  TOKENHARBOR_BASE_URL?: string
  TOKENHARBOR_MODEL?: string
  TOKENHARBOR_TIMEOUT_MS?: string
  TOKENHARBOR_PRIMARY_MODEL?: string
  TOKENHARBOR_SECONDARY_MODEL?: string
  TOKENHARBOR_PRIMARY_TIMEOUT_MS?: string
  TOKENHARBOR_SECONDARY_TIMEOUT_MS?: string
  AI_EXPLANATION_ENABLED?: string
  // `required` membuat endpoint sensitif gagal 503 bila limiter tidak tersedia.
  // Selain itu (default), limiter dilewati untuk local/dev/testing.
  RATE_LIMIT_ENFORCEMENT?: string
  // Bila bernilai `production`, rate limiting wajib meski RATE_LIMIT_ENFORCEMENT
  // tidak diisi. Nilai lain diperlakukan sebagai non-production.
  ENVIRONMENT?: string
  RATE_LIMIT_SERVICE?: RateLimitServiceBinding
  RATE_LIMIT?: RateLimitBinding
  RATE_LIMIT_AUTH?: RateLimitBinding
  RATE_LIMIT_SCREENING?: RateLimitBinding
  RATE_LIMIT_CONSENT?: RateLimitBinding
  RATE_LIMIT_TTD?: RateLimitBinding
  RATE_LIMIT_AI?: RateLimitBinding
  RATE_LIMIT_DELETION?: RateLimitBinding
}
