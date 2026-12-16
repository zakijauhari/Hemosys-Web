import { describe, expect, it } from 'vitest'
import {
  type AiExecutionMetadata,
  type AiMetadataLogger,
} from '../../functions/api/ai/_lib/metadata'
import { REQUIRED_DISCLAIMER } from '../../functions/api/ai/_lib/output'
import { PROMPT_VERSION } from '../../functions/api/ai/_lib/prompt'
import {
  ProviderHttpError,
  type ExplanationProvider,
  type ProviderResponseMetadata,
} from '../../functions/api/ai/_lib/provider'
import { runExplanation } from '../../functions/api/ai/_lib/run'
import type { AiExplanationInput } from '../../functions/api/ai/_lib/types'

const input: AiExplanationInput = {
  findings: [
    {
      code: 'reported_frequent_fatigue',
      description: 'Deskripsi sensitif: nilai Hb 10.5 dan keluhan.',
    },
  ],
  hbStatus: 'not_assessed',
}

function output() {
  return {
    summary: 'Kelelahan yang sering dilaporkan perlu diperhatikan.',
    findings_explained: [
      {
        finding_code: 'reported_frequent_fatigue',
        explanation: 'Kamu melaporkan sering merasa lelah.',
      },
    ],
    education_links: [],
    next_steps: [],
    disclaimer: REQUIRED_DISCLAIMER,
  }
}

type Handler = (
  input: AiExplanationInput,
  signal: AbortSignal,
  onResponse?: (metadata: ProviderResponseMetadata) => void,
) => Promise<unknown>

class MockProvider implements ExplanationProvider {
  readonly id = 'mock-provider'
  readonly requestedModel?: string
  readonly timeoutMs?: number
  constructor(
    private readonly handler: Handler,
    options: { requestedModel?: string; timeoutMs?: number } = {},
  ) {
    this.requestedModel = options.requestedModel
    this.timeoutMs = options.timeoutMs
  }

  generate(
    input: AiExplanationInput,
    signal: AbortSignal,
    onResponse?: (metadata: ProviderResponseMetadata) => void,
  ) {
    return this.handler(input, signal, onResponse)
  }
}

function collector() {
  const entries: AiExecutionMetadata[] = []
  const logger: AiMetadataLogger = {
    log(metadata) {
      entries.push(metadata)
    },
  }
  return { entries, logger }
}

describe('runExplanation metadata', () => {
  it('mencatat status success beserta model dan finish reason', async () => {
    const { entries, logger } = collector()
    const provider = new MockProvider(
      async (_input, _signal, onResponse) => {
        onResponse?.({ returnedModel: 'mimo-v2.6-flash', finishReason: 'stop' })
        return output()
      },
      { requestedModel: 'mimo-v2.6-flash:free' },
    )

    const result = await runExplanation({ provider, input, metadataLogger: logger })

    expect(result.ok).toBe(true)
    expect(entries).toHaveLength(1)
    const metadata = entries[0]!
    expect(metadata).toMatchObject({
      provider: 'mock-provider',
      requested_model: 'mimo-v2.6-flash:free',
      returned_model: 'mimo-v2.6-flash',
      prompt_version: PROMPT_VERSION,
      status: 'success',
      finish_reason: 'stop',
    })
    expect(metadata.response_time_ms).toBeGreaterThanOrEqual(0)
    expect(new Date(metadata.timestamp).toISOString()).toBe(metadata.timestamp)
  })

  it('mencatat provider_error dan mengosongkan metadata respons', async () => {
    const { entries, logger } = collector()
    const provider = new MockProvider(async () => {
      throw new ProviderHttpError(500)
    })

    const result = await runExplanation({ provider, input, metadataLogger: logger })

    expect(result).toMatchObject({ ok: false, reason: 'provider_error' })
    expect(entries[0]).toMatchObject({
      status: 'provider_error',
      returned_model: null,
      finish_reason: null,
    })
  })

  it('mencatat invalid_output tanpa mengubah hasil', async () => {
    const { entries, logger } = collector()
    const provider = new MockProvider(async (_input, _signal, onResponse) => {
      onResponse?.({ returnedModel: 'mock-model', finishReason: 'stop' })
      return { summary: 'tidak lengkap' }
    })

    const result = await runExplanation({ provider, input, metadataLogger: logger })

    expect(result).toMatchObject({ ok: false, reason: 'invalid_output' })
    expect(entries[0]).toMatchObject({
      status: 'invalid_output',
      returned_model: 'mock-model',
      finish_reason: 'stop',
    })
  })

  it('mencatat timeout secara terpisah dari provider_error', async () => {
    const { entries, logger } = collector()
    const provider = new MockProvider(
      () => new Promise<never>(() => undefined),
      { timeoutMs: 20 },
    )

    const result = await runExplanation({ provider, input, metadataLogger: logger })

    expect(result).toMatchObject({ ok: false, reason: 'timeout' })
    expect(entries[0]).toMatchObject({
      status: 'timeout',
      returned_model: null,
      finish_reason: null,
    })
  })

  it('mencatat abort secara terpisah', async () => {
    const { entries, logger } = collector()
    const provider = new MockProvider(async () => {
      throw new DOMException('aborted', 'AbortError')
    })

    await runExplanation({ provider, input, metadataLogger: logger })

    expect(entries[0]?.status).toBe('aborted')
  })

  it('metadata tidak memuat data sensitif', async () => {
    const { entries, logger } = collector()
    const provider = new MockProvider(
      async (_input, _signal, onResponse) => {
        onResponse?.({ returnedModel: 'mock-model', finishReason: 'stop' })
        return output()
      },
      { requestedModel: 'mock-requested' },
    )

    await runExplanation({ provider, input, metadataLogger: logger })
    const serialized = JSON.stringify(entries)
    expect(Object.keys(entries[0]!).sort()).toEqual([
      'finish_reason',
      'prompt_version',
      'provider',
      'requested_model',
      'response_time_ms',
      'returned_model',
      'status',
      'timestamp',
    ])
    for (const forbidden of [
      '10.5',
      'reported_frequent_fatigue',
      'Deskripsi sensitif',
      'apiKey',
      'Authorization',
      'Bearer',
      'email',
      'userId',
      'rawAnswers',
      'summary',
      'Kamu melaporkan sering merasa lelah',
    ]) {
      expect(serialized).not.toContain(forbidden)
    }
  })

  it('logger yang gagal tidak mengubah hasil runExplanation', async () => {
    const provider = new MockProvider(async (_input, _signal, onResponse) => {
      onResponse?.({ returnedModel: 'mock-model', finishReason: 'stop' })
      return output()
    })
    const result = await runExplanation({
      provider,
      input,
      metadataLogger: {
        log() {
          throw new Error('logger rusak')
        },
      },
    })
    expect(result.ok).toBe(true)
  })
})
