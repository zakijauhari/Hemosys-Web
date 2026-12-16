export interface TokenHarborEnv {
  TOKENHARBOR_API_KEY?: string
  TOKENHARBOR_BASE_URL?: string
  TOKENHARBOR_MODEL?: string
  TOKENHARBOR_TIMEOUT_MS?: string
}

// Berdasarkan Stage 6.5.8A: DeepSeek lebih stabil secara struktural dan latensi.
export const DEFAULT_PRIMARY_MODEL = 'deepseek-v4.1-flash:free'
export const DEFAULT_SECONDARY_MODEL = 'mimo-v2.6-flash:free'
const DEFAULT_ORCHESTRATOR_TIMEOUT_MS = 20000

export interface AiOrchestratorEnv extends TokenHarborEnv {
  TOKENHARBOR_PRIMARY_MODEL?: string
  TOKENHARBOR_SECONDARY_MODEL?: string
  TOKENHARBOR_PRIMARY_TIMEOUT_MS?: string
  TOKENHARBOR_SECONDARY_TIMEOUT_MS?: string
  AI_EXPLANATION_ENABLED?: string
}

export interface AiOrchestratorConfig {
  enabled: boolean
  primary: TokenHarborConfig
  secondary: TokenHarborConfig | null
  secondaryError?: string
}

export type AiOrchestratorConfigResult =
  | { ok: true; config: AiOrchestratorConfig }
  | { ok: false; error: string; missing?: string[] }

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

function parseOrchestratorTimeout(
  raw: string | undefined,
  fallback: string | undefined,
): number | null {
  const value = Number(
    (raw ?? fallback ?? String(DEFAULT_ORCHESTRATOR_TIMEOUT_MS)).trim(),
  )
  if (
    !Number.isInteger(value) ||
    value < MIN_TIMEOUT_MS ||
    value > MAX_TIMEOUT_MS
  ) {
    return null
  }
  return value
}

// Membaca konfigurasi orkestrator tanpa menimpa konfigurasi lama. Model
// primary/secondary memiliki default gratis yang ditetapkan untuk stage ini.
export function readAiOrchestratorConfig(
  env: AiOrchestratorEnv,
): AiOrchestratorConfigResult {
  const primaryModel =
    env.TOKENHARBOR_PRIMARY_MODEL?.trim() || DEFAULT_PRIMARY_MODEL

  const secondaryRaw = env.TOKENHARBOR_SECONDARY_MODEL
  const secondaryModel =
    secondaryRaw === undefined
      ? DEFAULT_SECONDARY_MODEL
      : secondaryRaw.trim()

  const primaryTimeout = parseOrchestratorTimeout(
    env.TOKENHARBOR_PRIMARY_TIMEOUT_MS,
    env.TOKENHARBOR_TIMEOUT_MS,
  )
  if (primaryTimeout === null) {
    return {
      ok: false,
      error: `TOKENHARBOR_PRIMARY_TIMEOUT_MS harus ${MIN_TIMEOUT_MS}-${MAX_TIMEOUT_MS} ms.`,
    }
  }

  const secondaryTimeout = parseOrchestratorTimeout(
    env.TOKENHARBOR_SECONDARY_TIMEOUT_MS,
    env.TOKENHARBOR_TIMEOUT_MS,
  )
  if (secondaryTimeout === null) {
    return {
      ok: false,
      error: `TOKENHARBOR_SECONDARY_TIMEOUT_MS harus ${MIN_TIMEOUT_MS}-${MAX_TIMEOUT_MS} ms.`,
    }
  }

  const primaryResult = readTokenHarborConfig({
    ...env,
    TOKENHARBOR_MODEL: primaryModel,
    TOKENHARBOR_TIMEOUT_MS: String(primaryTimeout),
  })
  if (!primaryResult.ok) {
    return {
      ok: false,
      error: primaryResult.error ?? 'Konfigurasi primary tidak valid.',
      missing: primaryResult.missing,
    }
  }

  let secondary: TokenHarborConfig | null = null
  let secondaryError: string | undefined
  if (secondaryModel) {
    const secondaryResult = readTokenHarborConfig({
      ...env,
      TOKENHARBOR_MODEL: secondaryModel,
      TOKENHARBOR_TIMEOUT_MS: String(secondaryTimeout),
    })
    if (secondaryResult.ok) {
      secondary = secondaryResult.config
    } else {
      secondaryError =
        secondaryResult.error ?? 'Konfigurasi secondary tidak valid.'
    }
  }

  return {
    ok: true,
    config: {
      enabled: env.AI_EXPLANATION_ENABLED?.trim().toLowerCase() === 'true',
      primary: primaryResult.config,
      secondary,
      ...(secondaryError ? { secondaryError } : {}),
    },
  }
}

export const ORCHESTRATOR_DEFAULT_TIMEOUT_MS = DEFAULT_ORCHESTRATOR_TIMEOUT_MS