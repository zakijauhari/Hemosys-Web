import { validateExplanationInput } from './input'
import {
  logMetadataSafely,
  type AiExecutionMetadata,
  type AiExecutionStatus,
  type AiMetadataLogger,
} from './metadata'
import { validateExplanationOutput } from './output'
import { PROMPT_VERSION } from './prompt'
import {
  ProviderHttpError,
  type ExplanationProvider,
  type ProviderResponseMetadata,
} from './provider'
import type { AiExplanationInput, AiExplanationOutput } from './types'

const DEFAULT_TIMEOUT_MS = 8000

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

function buildMetadata(
  provider: ExplanationProvider,
  responseMetadata: ProviderResponseMetadata | null,
  status: AiExecutionStatus,
  startedAt: number,
): AiExecutionMetadata {
  return {
    provider: provider.id,
    requested_model: provider.requestedModel ?? null,
    returned_model: responseMetadata?.returnedModel ?? null,
    prompt_version: PROMPT_VERSION,
    status,
    response_time_ms: Math.max(0, Date.now() - startedAt),
    finish_reason: responseMetadata?.finishReason ?? null,
    timestamp: new Date().toISOString(),
  }
}

function isValidTimeout(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isFinite(value) && value > 0
  )
}

// Prioritas: timeout eksplisit pemanggil, lalu timeout provider, lalu default.
function resolveTimeoutMs(
  provider: ExplanationProvider,
  requested: number | undefined,
): number {
  if (isValidTimeout(requested)) return requested
  if (isValidTimeout(provider.timeoutMs)) return provider.timeoutMs
  return DEFAULT_TIMEOUT_MS
}

export interface RunExplanationOptions {
  provider: ExplanationProvider
  input: unknown
  timeoutMs?: number
  allowedEducationSlugs?: ReadonlySet<string>
  allowedNextSteps?: ReadonlySet<string>
  metadataLogger?: AiMetadataLogger
}

export type ExplanationRunResult =
  | { ok: true; output: AiExplanationOutput; providerId: string }
  | {
      ok: false
      reason: 'invalid_input' | 'timeout' | 'provider_error' | 'invalid_output'
      errors: string[]
      providerStatus?: number
    }

function providerStatus(error: unknown): number | undefined {
  if (error instanceof ProviderHttpError) return error.status
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status?: unknown }).status === 'number'
  ) {
    return (error as { status: number }).status
  }
  return undefined
}

export async function runExplanation(
  options: RunExplanationOptions,
): Promise<ExplanationRunResult> {
  const inputValidation = validateExplanationInput(options.input)
  if (!inputValidation.ok) {
    return {
      ok: false,
      reason: 'invalid_input',
      errors: inputValidation.errors,
    }
  }

  const input: AiExplanationInput = inputValidation.value
  const timeoutMs = resolveTimeoutMs(options.provider, options.timeoutMs)
  const startedAt = Date.now()
  let responseMetadata: ProviderResponseMetadata | null = null

  const controller = new AbortController()
  let timedOut = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
      reject(new Error('provider timeout'))
    }, timeoutMs)
  })

  let rawOutput: unknown
  try {
    rawOutput = await Promise.race([
      options.provider.generate(input, controller.signal, (metadata) => {
        responseMetadata = metadata
      }),
      timeout,
    ])
  } catch (error) {
    const status: AiExecutionStatus = timedOut
      ? 'timeout'
      : isAbortError(error)
        ? 'aborted'
        : 'provider_error'
    logMetadataSafely(
      options.metadataLogger,
      buildMetadata(options.provider, responseMetadata, status, startedAt),
    )
    return {
      ok: false,
      reason: timedOut ? 'timeout' : 'provider_error',
      errors: [timedOut ? 'Provider timeout.' : 'Provider gagal.'],
      providerStatus: timedOut ? undefined : providerStatus(error),
    }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }

  const outputValidation = validateExplanationOutput(rawOutput, {
    inputFindingCodes: new Set(input.findings.map((finding) => finding.code)),
    allowedEducationSlugs: options.allowedEducationSlugs,
    allowedNextSteps: options.allowedNextSteps,
  })
  if (!outputValidation.ok) {
    logMetadataSafely(
      options.metadataLogger,
      buildMetadata(
        options.provider,
        responseMetadata,
        'invalid_output',
        startedAt,
      ),
    )
    return {
      ok: false,
      reason: 'invalid_output',
      errors: outputValidation.errors,
    }
  }

  logMetadataSafely(
    options.metadataLogger,
    buildMetadata(options.provider, responseMetadata, 'success', startedAt),
  )
  return {
    ok: true,
    output: outputValidation.value,
    providerId: options.provider.id,
  }
}