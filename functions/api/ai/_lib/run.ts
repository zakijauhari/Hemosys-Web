import { validateExplanationInput } from './input'
import { validateExplanationOutput } from './output'
import { ProviderHttpError, type ExplanationProvider } from './provider'
import type { AiExplanationInput, AiExplanationOutput } from './types'

const DEFAULT_TIMEOUT_MS = 8000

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
      options.provider.generate(input, controller.signal),
      timeout,
    ])
  } catch (error) {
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
    return {
      ok: false,
      reason: 'invalid_output',
      errors: outputValidation.errors,
    }
  }

  return {
    ok: true,
    output: outputValidation.value,
    providerId: options.provider.id,
  }
}