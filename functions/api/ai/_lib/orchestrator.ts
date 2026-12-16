import {
  buildDeterministicExplanation,
  DETERMINISTIC_EDUCATION_SLUGS,
  DETERMINISTIC_NEXT_STEP_IDS,
  type DeterministicExplanation,
} from './deterministic'
import {
  hasStructuralViolation,
  validateExplanationSemantics,
} from './semantic-validator'
import {
  logMetadataSafely,
  type AiExecutionMetadata,
  type AiMetadataLogger,
} from './metadata'
import { PROMPT_VERSION } from './prompt'
import type { ExplanationProvider } from './provider'
import { runExplanation, type ExplanationRunResult } from './run'
import { validateExplanationInput } from './input'
import type {
  AiExplanationInput,
  AiExplanationOutput,
  AiHbStatus,
} from './types'
import {
  readAiOrchestratorConfig,
  type AiOrchestratorConfig,
  type AiOrchestratorEnv,
} from './config'
import { createTokenHarborProvider } from './tokenharbor'
import type {
  InScopeHbAssessment,
  InScopeScreeningResult,
  ScreeningResult,
} from '../../../../src/features/screening/rule-engine'

const DEFAULT_TOTAL_DEADLINE_MS = 45000
const DEFAULT_ATTEMPT_TIMEOUT_MS = 20000

export type OrchestratorStatus =
  | 'success'
  | 'ai_disabled'
  | 'privacy_blocked'
  | 'out_of_scope'
  | 'invalid_input'
  | 'fallback'
  | 'deadline_exceeded'

export type OrchestrationOutput =
  | AiExplanationOutput
  | DeterministicExplanation

export interface OrchestratorMetadata {
  explanation_source: 'ai' | 'deterministic'
  provider: string | null
  requested_model: string | null
  returned_model: string | null
  prompt_version: string
  status: OrchestratorStatus
  response_time_ms: number
  finish_reason: string | null
  fallback_reason: string | null
}

export interface OrchestrationResult {
  source: 'ai' | 'deterministic'
  output: OrchestrationOutput
  metadata: OrchestratorMetadata
  attempts: AiExecutionMetadata[]
}

export interface OrchestrateExplanationOptions {
  result: ScreeningResult
  enabled: boolean
  primary?: ExplanationProvider | null
  secondary?: ExplanationProvider | null
  privacyGate?: () => boolean
  totalDeadlineMs?: number
  metadataLogger?: AiMetadataLogger
  now?: () => number
}

const EDUCATION_SLUGS = new Set(DETERMINISTIC_EDUCATION_SLUGS)
const NEXT_STEP_IDS = new Set<string>(DETERMINISTIC_NEXT_STEP_IDS)

function mapHbStatus(assessment: InScopeHbAssessment): AiHbStatus {
  return assessment === 'not_available' ? 'not_assessed' : 'unknown'
}

function buildAiInput(
  result: InScopeScreeningResult,
  deterministic: DeterministicExplanation,
): AiExplanationInput {
  return {
    findings: deterministic.findings_explained.map((finding) => ({
      code: finding.finding_code,
      description: finding.explanation,
    })),
    hbStatus: mapHbStatus(result.hb_assessment),
    followUp: result.follow_up,
  }
}

function fallbackReasonFromRun(result: ExplanationRunResult): string {
  if (result.ok) return 'success'
  if (result.reason === 'timeout') return 'timeout'
  if (result.reason === 'invalid_output') return 'invalid_output'
  if (result.reason === 'invalid_input') return 'invalid_input'
  if (typeof result.providerStatus === 'number') {
    if (result.providerStatus === 429) return 'http_429'
    if (result.providerStatus >= 500) return 'http_5xx'
    return `http_${result.providerStatus}`
  }
  return 'provider_error'
}

function metadataFor(
  source: 'ai' | 'deterministic',
  provider: string | null,
  requestedModel: string | null,
  attempt: AiExecutionMetadata | undefined,
  status: OrchestratorStatus,
  responseTimeMs: number,
  fallbackReason: string | null,
): OrchestratorMetadata {
  return {
    explanation_source: source,
    provider,
    requested_model: requestedModel,
    returned_model: attempt?.returned_model ?? null,
    prompt_version: PROMPT_VERSION,
    status,
    response_time_ms: Math.max(0, responseTimeMs),
    finish_reason: attempt?.finish_reason ?? null,
    fallback_reason: fallbackReason,
  }
}

interface AttemptOutcome {
  ok: boolean
  output?: AiExplanationOutput
  reason: string
  attempt?: AiExecutionMetadata
  providerId?: string
}

export async function orchestrateExplanation(
  options: OrchestrateExplanationOptions,
): Promise<OrchestrationResult> {
  const now = options.now ?? Date.now
  const startedAt = now()
  const deadlineMs = options.totalDeadlineMs ?? DEFAULT_TOTAL_DEADLINE_MS
  const deterministic = buildDeterministicExplanation(options.result)
  const attempts: AiExecutionMetadata[] = []

  const elapsed = () => Math.max(0, now() - startedAt)
  const remaining = () => deadlineMs - elapsed()

  const fallback = (
    status: OrchestratorStatus,
    reason: string,
  ): OrchestrationResult => ({
    source: 'deterministic',
    output: deterministic,
    metadata: metadataFor(
      'deterministic',
      null,
      null,
      undefined,
      status,
      elapsed(),
      reason,
    ),
    attempts,
  })

  if (!options.enabled) return fallback('ai_disabled', 'ai_disabled')
  if (!options.privacyGate || !options.privacyGate()) {
    return fallback('privacy_blocked', 'privacy_blocked')
  }
  if (options.result.scope_status === 'out_of_scope') {
    return fallback('out_of_scope', 'out_of_scope')
  }
  if (remaining() <= 0) {
    return fallback('deadline_exceeded', 'deadline_exceeded')
  }

  const aiInput = buildAiInput(options.result, deterministic)
  if (!validateExplanationInput(aiInput).ok) {
    return fallback('invalid_input', 'invalid_input')
  }

  const attemptLogger: AiMetadataLogger = {
    log(metadata) {
      attempts.push(metadata)
      logMetadataSafely(options.metadataLogger, metadata)
    },
  }

  const tryProvider = async (
    provider: ExplanationProvider,
  ): Promise<AttemptOutcome> => {
    const left = remaining()
    if (left <= 0) {
      return { ok: false, reason: 'deadline_exceeded' }
    }
    const timeoutMs = Math.min(
      provider.timeoutMs ?? DEFAULT_ATTEMPT_TIMEOUT_MS,
      left,
    )
    const result = await runExplanation({
      provider,
      input: aiInput,
      timeoutMs,
      metadataLogger: attemptLogger,
      allowedEducationSlugs: EDUCATION_SLUGS,
      allowedNextSteps: NEXT_STEP_IDS,
    })
    const attempt = attempts[attempts.length - 1]
    if (result.ok) {
      const semantic = validateExplanationSemantics({
        result: options.result,
        output: result.output,
        allowedEducationSlugs: EDUCATION_SLUGS,
        allowedNextSteps: NEXT_STEP_IDS,
      })
      if (!semantic.ok) {
        return {
          ok: false,
          reason: hasStructuralViolation(semantic.violations)
            ? 'invalid_output'
            : 'unsafe_output',
          attempt,
        }
      }
      return {
        ok: true,
        output: result.output,
        reason: 'success',
        attempt,
        providerId: provider.id,
      }
    }
    return {
      ok: false,
      reason:
        attempt?.finish_reason === 'length'
          ? 'truncated_output'
          : fallbackReasonFromRun(result),
      attempt,
    }
  }

  const failures: string[] = []

  if (options.primary && remaining() > 0) {
    const primary = await tryProvider(options.primary)
    if (primary.ok && primary.output) {
      return {
        source: 'ai',
        output: primary.output,
        metadata: metadataFor(
          'ai',
          primary.providerId ?? options.primary.id,
          options.primary.requestedModel ?? null,
          primary.attempt,
          'success',
          elapsed(),
          null,
        ),
        attempts,
      }
    }
    failures.push(primary.reason)
  }

  if (options.secondary && remaining() > 0) {
    const secondary = await tryProvider(options.secondary)
    if (secondary.ok && secondary.output) {
      return {
        source: 'ai',
        output: secondary.output,
        metadata: metadataFor(
          'ai',
          secondary.providerId ?? options.secondary.id,
          options.secondary.requestedModel ?? null,
          secondary.attempt,
          'success',
          elapsed(),
          null,
        ),
        attempts,
      }
    }
    failures.push(secondary.reason)
  }

  const lastReason = failures[failures.length - 1]
  if (lastReason === 'deadline_exceeded') {
    return fallback('deadline_exceeded', 'deadline_exceeded')
  }
  return fallback('fallback', lastReason ?? 'no_provider')
}

export interface ExplanationOrchestrator {
  config: AiOrchestratorConfig
  explain: (result: ScreeningResult) => Promise<OrchestrationResult>
}

export interface ExplanationOrchestratorDeps {
  fetchImpl?: typeof fetch
  privacyGate?: () => boolean
  totalDeadlineMs?: number
  metadataLogger?: AiMetadataLogger
  now?: () => number
}

// Membangun provider dari environment. Model primary/secondary dan timeout
// terpisah dibaca dari konfigurasi; AI tetap default nonaktif.
export function createExplanationOrchestrator(
  env: AiOrchestratorEnv,
  deps: ExplanationOrchestratorDeps = {},
): ExplanationOrchestrator {
  const configResult = readAiOrchestratorConfig(env)
  if (!configResult.ok) {
    throw new Error(configResult.error)
  }
  const config = configResult.config

  const primary = createTokenHarborProvider(
    {
      ...env,
      TOKENHARBOR_MODEL: config.primary.model,
      TOKENHARBOR_TIMEOUT_MS: String(config.primary.timeoutMs),
    },
    deps.fetchImpl,
  )
  const secondary = config.secondary
    ? createTokenHarborProvider(
        {
          ...env,
          TOKENHARBOR_MODEL: config.secondary.model,
          TOKENHARBOR_TIMEOUT_MS: String(config.secondary.timeoutMs),
        },
        deps.fetchImpl,
      )
    : null

  return {
    config,
    explain: (result) =>
      orchestrateExplanation({
        result,
        enabled: config.enabled,
        primary,
        secondary,
        privacyGate: deps.privacyGate,
        totalDeadlineMs: deps.totalDeadlineMs,
        metadataLogger: deps.metadataLogger,
        now: deps.now,
      }),
  }
}
