export type AiExecutionStatus =
  | 'success'
  | 'provider_error'
  | 'invalid_output'
  | 'timeout'
  | 'aborted'

// Hanya metadata operasional. Tidak ada prompt, jawaban, identitas, atau
// konten kesehatan yang boleh masuk ke tipe ini.
export interface AiExecutionMetadata {
  provider: string
  requested_model: string | null
  returned_model: string | null
  prompt_version: string
  status: AiExecutionStatus
  response_time_ms: number
  finish_reason: string | null
  timestamp: string
}

export interface AiMetadataLogger {
  log(metadata: AiExecutionMetadata): void
}

export function createNoopMetadataLogger(): AiMetadataLogger {
  return { log() {} }
}

// Logger tidak boleh mengganggu hasil eksekusi AI.
export function logMetadataSafely(
  logger: AiMetadataLogger | undefined,
  metadata: AiExecutionMetadata,
): void {
  if (!logger) return
  try {
    logger.log(metadata)
  } catch {
    // observability gagal tidak boleh menjatuhkan jalur AI
  }
}
