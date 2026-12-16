import type { AiExplanationInput } from './types'

export interface ProviderResponseMetadata {
  returnedModel: string | null
  finishReason: string | null
}

export interface ExplanationProvider {
  readonly id: string
  // Timeout default provider (ms). runExplanation memakainya bila pemanggil
  // tidak memberi timeoutMs eksplisit.
  readonly timeoutMs?: number
  // Model yang diminta dari konfigurasi provider, bila ada.
  readonly requestedModel?: string
  generate(
    input: AiExplanationInput,
    signal: AbortSignal,
    onResponse?: (metadata: ProviderResponseMetadata) => void,
  ): Promise<unknown>
}

// Error HTTP dari adapter provider. Status dipakai untuk pemetaan fallback,
// bukan untuk membocorkan respons mentah ke client.
export class ProviderHttpError extends Error {
  constructor(readonly status: number) {
    super('Provider request failed')
    this.name = 'ProviderHttpError'
  }
}