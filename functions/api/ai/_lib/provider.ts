import type { AiExplanationInput } from './types'

export interface ExplanationProvider {
  readonly id: string
  // Timeout default provider (ms). runExplanation memakainya bila pemanggil
  // tidak memberi timeoutMs eksplisit.
  readonly timeoutMs?: number
  generate(
    input: AiExplanationInput,
    signal: AbortSignal,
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