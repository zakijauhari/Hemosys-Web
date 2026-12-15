import { describe, expect, it } from 'vitest'
import {
  REQUIRED_DISCLAIMER,
} from '../../functions/api/ai/_lib/output'
import {
  ProviderHttpError,
  type ExplanationProvider,
} from '../../functions/api/ai/_lib/provider'
import { runExplanation } from '../../functions/api/ai/_lib/run'
import type { AiExplanationInput } from '../../functions/api/ai/_lib/types'

const input: AiExplanationInput = {
  findings: [
    {
      code: 'reported_frequent_fatigue',
      description: 'Responden melaporkan sering merasa lelah.',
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

class MockProvider implements ExplanationProvider {
  readonly id = 'mock'
  constructor(
    private readonly handler: (
      input: AiExplanationInput,
      signal: AbortSignal,
    ) => Promise<unknown>,
  ) {}

  generate(input: AiExplanationInput, signal: AbortSignal) {
    return this.handler(input, signal)
  }
}

describe('runExplanation', () => {
  it('mengembalikan output valid dari provider', async () => {
    const result = await runExplanation({
      provider: new MockProvider(async () => output()),
      input,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.output.summary).toContain('Kelelahan')
      expect(result.providerId).toBe('mock')
    }
  })

  it('menolak output provider yang tidak valid', async () => {
    const result = await runExplanation({
      provider: new MockProvider(async () => ({ summary: 'x' })),
      input,
    })
    expect(result).toMatchObject({ ok: false, reason: 'invalid_output' })
  })

  it('memetakan provider 4xx/5xx ke provider_error', async () => {
    for (const status of [429, 500]) {
      const result = await runExplanation({
        provider: new MockProvider(async () => {
          throw new ProviderHttpError(status)
        }),
        input,
      })
      expect(result).toMatchObject({
        ok: false,
        reason: 'provider_error',
        providerStatus: status,
      })
    }
  })

  it('menangani timeout provider', async () => {
    const result = await runExplanation({
      provider: new MockProvider(() => new Promise<never>(() => undefined)),
      input,
      timeoutMs: 20,
    })
    expect(result).toMatchObject({ ok: false, reason: 'timeout' })
  })

  it('menolak input yang tidak valid sebelum memanggil provider', async () => {
    let called = false
    const result = await runExplanation({
      provider: new MockProvider(async () => {
        called = true
        return output()
      }),
      input: { ...input, email: 'rahasia@contoh.test' },
    })
    expect(result).toMatchObject({ ok: false, reason: 'invalid_input' })
    expect(called).toBe(false)
  })
})