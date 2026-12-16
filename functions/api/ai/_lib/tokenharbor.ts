import {
  readTokenHarborConfig,
  type TokenHarborConfig,
  type TokenHarborEnv,
} from './config'
import { buildTokenHarborMessages } from './prompt'
import {
  ProviderHttpError,
  type ExplanationProvider,
  type ProviderResponseMetadata,
} from './provider'
import type { AiExplanationInput } from './types'

const CHAT_COMPLETIONS_PATH = 'chat/completions'
const MAX_TOKENS = 1200
const TEMPERATURE = 0.2

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Ambil JSON dari choices[0].message.content. Kegagalan apa pun mengembalikan
// null agar runExplanation menolaknya sebagai invalid_output, bukan sukses.
export function parseTokenHarborResponse(payload: unknown): unknown {
  if (!isRecord(payload)) return null
  const choices = payload.choices
  if (!Array.isArray(choices) || choices.length === 0) return null

  const choice = choices[0]
  if (!isRecord(choice)) return null
  if (choice.finish_reason === 'length') return null

  const message = choice.message
  if (!isRecord(message)) return null

  const content = message.content
  if (typeof content !== 'string' || content.trim() === '') return null

  try {
    return JSON.parse(content)
  } catch {
    return null
  }
}

// Ambil metadata respons tanpa menyentuh konten. Nilai yang tidak tersedia
// dibiarkan null agar tidak mengarang.
export function extractTokenHarborResponseMetadata(
  payload: unknown,
): ProviderResponseMetadata {
  if (!isRecord(payload)) {
    return { returnedModel: null, finishReason: null }
  }
  const returnedModel =
    typeof payload.model === 'string' && payload.model.trim() !== ''
      ? payload.model
      : null
  const choices = payload.choices
  const first = Array.isArray(choices) ? choices[0] : undefined
  const finishReason =
    isRecord(first) &&
    typeof first.finish_reason === 'string' &&
    first.finish_reason.trim() !== ''
      ? first.finish_reason
      : null
  return { returnedModel, finishReason }
}

function endpointFor(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/${CHAT_COMPLETIONS_PATH}`
}

export class TokenHarborProvider implements ExplanationProvider {
  readonly id = 'tokenharbor'
  readonly timeoutMs: number
  readonly requestedModel: string

  constructor(
    private readonly config: TokenHarborConfig,
    private readonly fetchImpl: typeof fetch,
  ) {
    this.timeoutMs = config.timeoutMs
    this.requestedModel = config.model
  }

  async generate(
    input: AiExplanationInput,
    signal: AbortSignal,
    onResponse?: (metadata: ProviderResponseMetadata) => void,
  ): Promise<unknown> {
    const response = await this.fetchImpl(endpointFor(this.config.baseUrl), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        // Jangan pakai cache lintas akun untuk data kesehatan.
        'X-TH-Cache-Control': 'force-refresh',
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: buildTokenHarborMessages(input),
        temperature: TEMPERATURE,
        max_tokens: MAX_TOKENS,
        stream: false,
      }),
      signal,
    })

    if (!response.ok) {
      throw new ProviderHttpError(response.status)
    }

    let payload: unknown
    try {
      payload = await response.json()
    } catch {
      return null
    }

    onResponse?.(extractTokenHarborResponseMetadata(payload))
    return parseTokenHarborResponse(payload)
  }
}

export function createTokenHarborProvider(
  env: TokenHarborEnv,
  fetchImpl: typeof fetch = fetch,
): ExplanationProvider {
  const config = readTokenHarborConfig(env)
  if (!config.ok) {
    throw new Error(
      config.error ??
        `Konfigurasi TokenHarbor tidak lengkap: ${config.missing.join(', ')}`,
    )
  }
  return new TokenHarborProvider(config.config, fetchImpl)
}
