import type { ScreeningV2Result } from '../../../../src/features/screening/v2/result-contract'
import {
  readAiOrchestratorConfig,
  type AiOrchestratorConfig,
  type AiOrchestratorEnv,
  type TokenHarborConfig,
} from './config'
import { logMetadataSafely, type AiMetadataLogger } from './metadata'
import { buildAiV2Input, type AiV2NarrativeOutput } from './v2'
import { buildV2DeterministicExplanation } from './v2-deterministic'
import { V2_PROMPT_VERSION, buildV2PromptMessages } from './v2-prompt'
import { validateV2Output } from './v2-output'
import { validateV2Semantics } from './v2-semantic'

export interface V2OrchestrationResult {
  source: 'ai' | 'deterministic'
  output: AiV2NarrativeOutput
}

export interface V2OrchestratorDeps {
  fetchImpl?: typeof fetch
  privacyGate?: () => boolean
  totalDeadlineMs?: number
  metadataLogger?: AiMetadataLogger
}

type ProviderCall =
  | { ok: true; parsed: unknown }
  | { ok: false; reason: string }

async function callProvider(
  provider: TokenHarborConfig,
  input: ReturnType<typeof buildAiV2Input>,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<ProviderCall> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(
      `${provider.baseUrl.replace(/\/+$/, '')}/chat/completions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${provider.apiKey}`,
          'content-type': 'application/json',
          'X-TH-Cache-Control': 'force-refresh',
        },
        body: JSON.stringify({
          model: provider.model,
          messages: buildV2PromptMessages(input),
          temperature: 0.2,
          max_tokens: 1200,
          stream: false,
        }),
        signal: controller.signal,
      },
    )
    if (!response.ok) return { ok: false, reason: `http_${response.status}` }
    const payload: unknown = await response.json().catch(() => null)
    if (!payload || typeof payload !== 'object') {
      return { ok: false, reason: 'invalid_output' }
    }
    const choices = (payload as { choices?: unknown }).choices
    const choice = Array.isArray(choices) ? choices[0] : undefined
    if (!choice || typeof choice !== 'object') {
      return { ok: false, reason: 'invalid_output' }
    }
    if ((choice as { finish_reason?: unknown }).finish_reason === 'length') {
      return { ok: false, reason: 'invalid_output' }
    }
    const message = (choice as { message?: unknown }).message
    const content =
      message && typeof message === 'object'
        ? (message as { content?: unknown }).content
        : null
    if (typeof content !== 'string' || !content.trim()) {
      return { ok: false, reason: 'invalid_output' }
    }
    try {
      return { ok: true, parsed: JSON.parse(content) }
    } catch {
      return { ok: false, reason: 'invalid_output' }
    }
  } catch (error) {
    const name =
      typeof error === 'object' && error !== null
        ? (error as { name?: unknown }).name
        : ''
    return { ok: false, reason: name === 'AbortError' ? 'timeout' : 'provider_error' }
  } finally {
    clearTimeout(timer)
  }
}

export async function orchestrateV2Explanation(options: {
  result: ScreeningV2Result
  enabled: boolean
  primary: TokenHarborConfig
  secondary: TokenHarborConfig | null
  privacyGate?: () => boolean
  fetchImpl?: typeof fetch
  metadataLogger?: AiMetadataLogger
  totalDeadlineMs?: number
}): Promise<V2OrchestrationResult> {
  const deterministic = buildV2DeterministicExplanation(options.result)
  if (!options.enabled) return { source: 'deterministic', output: deterministic }
  if (!options.privacyGate || !options.privacyGate()) {
    return { source: 'deterministic', output: deterministic }
  }

  const input = buildAiV2Input(options.result)
  if (input.factors.length === 0) {
    return { source: 'deterministic', output: deterministic }
  }

  const ids = new Set(input.factors.map((factor) => factor.factor_id))
  const fetchImpl = options.fetchImpl ?? fetch
  const deadline = options.totalDeadlineMs ?? 45000
  const startedAt = Date.now()
  const providers = [options.primary, options.secondary].filter(
    (item): item is TokenHarborConfig => item !== null,
  )

  for (const provider of providers) {
    const remaining = deadline - (Date.now() - startedAt)
    if (remaining <= 0) break
    const attemptStarted = Date.now()
    const call = await callProvider(
      provider,
      input,
      fetchImpl,
      Math.min(provider.timeoutMs, remaining),
    )
    const log = (status: 'success' | 'provider_error' | 'invalid_output' | 'timeout') =>
      logMetadataSafely(options.metadataLogger, {
        provider: 'tokenharbor',
        requested_model: provider.model,
        returned_model: null,
        prompt_version: V2_PROMPT_VERSION,
        status,
        response_time_ms: Math.max(0, Date.now() - attemptStarted),
        finish_reason: null,
        timestamp: new Date().toISOString(),
      })
    if (!call.ok) {
      log(call.reason === 'timeout' ? 'timeout' : 'provider_error')
      continue
    }
    const outputValidation = validateV2Output(call.parsed, ids)
    if (!outputValidation.ok) {
      log('invalid_output')
      continue
    }
    const semantic = validateV2Semantics(outputValidation.value, input)
    if (!semantic.ok) {
      log('invalid_output')
      continue
    }
    log('success')
    return { source: 'ai', output: outputValidation.value }
  }

  return { source: 'deterministic', output: deterministic }
}

export interface V2ExplanationOrchestrator {
  config: AiOrchestratorConfig
  explain: (result: ScreeningV2Result) => Promise<V2OrchestrationResult>
}

export function createV2ExplanationOrchestrator(
  env: AiOrchestratorEnv,
  deps: V2OrchestratorDeps = {},
): V2ExplanationOrchestrator {
  const result = readAiOrchestratorConfig(env)
  if (!result.ok) throw new Error(result.error)
  const config = result.config
  return {
    config,
    explain: (screening) =>
      orchestrateV2Explanation({
        result: screening,
        enabled: config.enabled,
        primary: config.primary,
        secondary: config.secondary,
        privacyGate: deps.privacyGate,
        fetchImpl: deps.fetchImpl,
        metadataLogger: deps.metadataLogger,
        totalDeadlineMs: deps.totalDeadlineMs,
      }),
  }
}