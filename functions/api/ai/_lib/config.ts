export interface TokenHarborEnv {
  TOKENHARBOR_API_KEY?: string
  TOKENHARBOR_BASE_URL?: string
  TOKENHARBOR_MODEL?: string
  TOKENHARBOR_TIMEOUT_MS?: string
}

export interface TokenHarborConfig {
  apiKey: string
  baseUrl: string
  model: string
  timeoutMs: number
}

export type TokenHarborConfigResult =
  | { ok: true; config: TokenHarborConfig }
  | { ok: false; missing: string[]; error?: string }

const DEFAULT_TIMEOUT_MS = 8000
const MIN_TIMEOUT_MS = 1000
const MAX_TIMEOUT_MS = 30000

export function readTokenHarborConfig(
  env: TokenHarborEnv,
): TokenHarborConfigResult {
  const missing: string[] = []
  const apiKey = env.TOKENHARBOR_API_KEY?.trim() ?? ''
  const baseUrl = env.TOKENHARBOR_BASE_URL?.trim() ?? ''
  const model = env.TOKENHARBOR_MODEL?.trim() ?? ''

  if (!apiKey) missing.push('TOKENHARBOR_API_KEY')
  if (!baseUrl) missing.push('TOKENHARBOR_BASE_URL')
  if (!model) missing.push('TOKENHARBOR_MODEL')

  if (missing.length > 0) {
    return { ok: false, missing }
  }

  let parsedUrl: URL
  try {
    parsedUrl = new URL(baseUrl)
  } catch {
    return { ok: false, missing: [], error: 'TOKENHARBOR_BASE_URL tidak valid.' }
  }
  if (parsedUrl.protocol !== 'https:') {
    return {
      ok: false,
      missing: [],
      error: 'TOKENHARBOR_BASE_URL wajib memakai https.',
    }
  }

  const timeoutRaw = env.TOKENHARBOR_TIMEOUT_MS?.trim()
  const timeoutMs = timeoutRaw ? Number(timeoutRaw) : DEFAULT_TIMEOUT_MS
  if (
    !Number.isInteger(timeoutMs) ||
    timeoutMs < MIN_TIMEOUT_MS ||
    timeoutMs > MAX_TIMEOUT_MS
  ) {
    return {
      ok: false,
      missing: [],
      error: `TOKENHARBOR_TIMEOUT_MS harus ${MIN_TIMEOUT_MS}-${MAX_TIMEOUT_MS} ms.`,
    }
  }

  return {
    ok: true,
    config: {
      apiKey,
      baseUrl: parsedUrl.toString(),
      model,
      timeoutMs,
    },
  }
}