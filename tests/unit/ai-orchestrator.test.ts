import { describe, expect, it } from 'vitest'
import {
  buildDeterministicExplanation,
  type DeterministicExplanation,
} from '../../functions/api/ai/_lib/deterministic'
import { REQUIRED_DISCLAIMER } from '../../functions/api/ai/_lib/output'
import {
  createExplanationOrchestrator,
  orchestrateExplanation,
  type OrchestrateExplanationOptions,
} from '../../functions/api/ai/_lib/orchestrator'
import {
  ProviderHttpError,
  type ExplanationProvider,
  type ProviderResponseMetadata,
} from '../../functions/api/ai/_lib/provider'
import type {
  AiExplanationInput,
  AiExplanationOutput,
} from '../../functions/api/ai/_lib/types'
import type {
  InScopeScreeningResult,
  OutOfScopeScreeningResult,
  ScreeningFinding,
} from '../../src/features/screening/rule-engine'

type Handler = (
  input: AiExplanationInput,
  signal: AbortSignal,
  onResponse?: (metadata: ProviderResponseMetadata) => void,
) => Promise<unknown>

class MockProvider implements ExplanationProvider {
  readonly id: string
  readonly timeoutMs?: number
  readonly requestedModel?: string
  calls = 0

  constructor(
    private readonly handler: Handler,
    options: { id?: string; requestedModel?: string; timeoutMs?: number } = {},
  ) {
    this.id = options.id ?? 'mock-provider'
    this.requestedModel = options.requestedModel
    this.timeoutMs = options.timeoutMs
  }

  generate(
    input: AiExplanationInput,
    signal: AbortSignal,
    onResponse?: (metadata: ProviderResponseMetadata) => void,
  ) {
    this.calls += 1
    return this.handler(input, signal, onResponse)
  }
}

const result: InScopeScreeningResult = {
  scope_status: 'in_scope',
  data_status: 'ready',
  screening_summary: 'findings_reported',
  hb_assessment: 'below_reference_moderate',
  pregnancy_status: 'not_assessed',
  findings: ['reported_frequent_fatigue'],
  consistency_warnings: [],
  follow_up: 'discuss_with_health_worker',
}

const outOfScope: OutOfScopeScreeningResult = {
  scope_status: 'out_of_scope',
  data_status: 'not_assessed',
  screening_summary: 'not_applicable',
  hb_assessment: 'not_assessed',
  pregnancy_status: 'not_assessed',
  findings: [],
  consistency_warnings: [],
  follow_up: 'not_applicable',
}

function validOutput(input: AiExplanationInput): AiExplanationOutput {
  return {
    summary:
      'Kamu melaporkan keluhan yang perlu diperhatikan. Tidak ada kepastian dari jawaban ini, dan ini bukan diagnosis.',
    findings_explained: input.findings.map((finding) => ({
      finding_code: finding.code,
      explanation: `Ini penjelasan untuk kode ${finding.code} yang tidak memastikan diagnosis.`,
    })),
    education_links: [],
    next_steps: [],
    disclaimer: REQUIRED_DISCLAIMER,
  }
}

function successProvider(id: string, model: string): MockProvider {
  return new MockProvider(
    async (input, _signal, onResponse) => {
      onResponse?.({
        returnedModel: model.replace(':free', ''),
        finishReason: 'stop',
      })
      return validOutput(input)
    },
    { id, requestedModel: model },
  )
}

function timeoutProvider(id: string): MockProvider {
  return new MockProvider(() => new Promise<never>(() => undefined), {
    id,
    timeoutMs: 20,
  })
}

function baseOptions(
  overrides: Partial<OrchestrateExplanationOptions> = {},
): OrchestrateExplanationOptions {
  return {
    result,
    enabled: true,
    privacyGate: () => true,
    totalDeadlineMs: 10000,
    ...overrides,
  }
}

describe('orchestrateExplanation', () => {
  it('primary berhasil menghasilkan penjelasan AI', async () => {
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const secondary = successProvider('secondary', 'deepseek-v4.1-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.status).toBe('success')
    expect(output.metadata.provider).toBe('primary')
    expect(output.metadata.requested_model).toBe('mimo-v2.6-flash:free')
    expect(output.metadata.returned_model).toBe('mimo-v2.6-flash')
    expect(output.metadata.finish_reason).toBe('stop')
    expect(primary.calls).toBe(1)
    expect(secondary.calls).toBe(0)
  })

  it('primary timeout memicu secondary', async () => {
    const primary = timeoutProvider('primary')
    const secondary = successProvider('secondary', 'deepseek-v4.1-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.provider).toBe('secondary')
    expect(primary.calls).toBe(1)
    expect(secondary.calls).toBe(1)
  })

  it('primary HTTP 429 memicu secondary', async () => {
    const primary = new MockProvider(async () => {
      throw new ProviderHttpError(429)
    })
    const secondary = successProvider('secondary', 'deepseek-v4.1-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.provider).toBe('secondary')
  })

  it('primary HTTP 500/503 memicu secondary', async () => {
    for (const status of [500, 503]) {
      const primary = new MockProvider(async () => {
        throw new ProviderHttpError(status)
      })
      const secondary = successProvider('secondary', 'deepseek-v4.1-flash:free')
      const output = await orchestrateExplanation(
        baseOptions({ primary, secondary }),
      )
      expect(output.source).toBe('ai')
      expect(output.metadata.provider).toBe('secondary')
    }
  })

  it('primary invalid JSON memicu secondary', async () => {
    const primary = new MockProvider(async () => null)
    const secondary = successProvider('secondary', 'deepseek-v4.1-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.provider).toBe('secondary')
  })

  it('primary output tidak sesuai kontrak memicu secondary', async () => {
    const primary = new MockProvider(async () => ({ summary: 'x' }))
    const secondary = successProvider('secondary', 'deepseek-v4.1-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.provider).toBe('secondary')
  })

  it('primary dan secondary gagal memakai deterministic', async () => {
    const primary = new MockProvider(async () => {
      throw new ProviderHttpError(500)
    })
    const secondary = new MockProvider(async () => {
      throw new ProviderHttpError(503)
    })
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.status).toBe('fallback')
    expect(output.metadata.fallback_reason).toBe('http_5xx')
  })

  it('kedua model timeout memakai deterministic', async () => {
    const primary = timeoutProvider('primary')
    const secondary = timeoutProvider('secondary')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('timeout')
  })

  it('AI dinonaktifkan langsung memakai deterministic', async () => {
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ enabled: false, primary }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.status).toBe('ai_disabled')
    expect(primary.calls).toBe(0)
  })

  it('secondary belum dikonfigurasi tetap memakai deterministic bila primary gagal', async () => {
    const primary = new MockProvider(async () => {
      throw new ProviderHttpError(500)
    })
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary: null }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('http_5xx')
  })

  it('hasil out-of-scope tidak memanggil provider', async () => {
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ result: outOfScope, primary }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.status).toBe('out_of_scope')
    expect(primary.calls).toBe(0)
  })

  it('input invalid tidak memanggil provider', async () => {
    const invalidResult: InScopeScreeningResult = {
      ...result,
      findings: ['Bad Code!' as ScreeningFinding],
    }
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ result: invalidResult, primary }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.status).toBe('invalid_input')
    expect(primary.calls).toBe(0)
  })

  it('AI menambahkan finding baru ditolak lalu fallback', async () => {
    const primary = new MockProvider(async (input) => ({
      ...validOutput(input),
      findings_explained: [
        { finding_code: 'invented_finding', explanation: 'Tidak boleh.' },
      ],
    }))
    const output = await orchestrateExplanation(baseOptions({ primary }))
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('invalid_output')
  })

  it('AI menghapus finding ditolak lalu fallback', async () => {
    const primary = new MockProvider(async (input) => ({
      ...validOutput(input),
      findings_explained: [],
    }))
    const output = await orchestrateExplanation(baseOptions({ primary }))
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('invalid_output')
  })

  it('AI mengubah interpretasi Hb ditolak lalu fallback', async () => {
    const primary = new MockProvider(async (input) => ({
      ...validOutput(input),
      hb_assessment: 'at_or_above_reference',
    }))
    const output = await orchestrateExplanation(baseOptions({ primary }))
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('invalid_output')
  })

  it('AI menambahkan diagnosis ditolak lalu fallback', async () => {
    const primary = new MockProvider(async (input) => ({
      ...validOutput(input),
      summary: 'Kamu mengalami anemia dan perlu segera minum tablet.',
    }))
    const output = await orchestrateExplanation(baseOptions({ primary }))
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('unsafe_output')
  })

  it('AI memberi education link tidak dikenal lalu fallback', async () => {
    const primary = new MockProvider(async (input) => ({
      ...validOutput(input),
      education_links: ['artikel-baru'],
    }))
    const output = await orchestrateExplanation(baseOptions({ primary }))
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('invalid_output')
  })

  it('total execution deadline terlampaui memakai deterministic', async () => {
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, totalDeadlineMs: 0 }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.status).toBe('deadline_exceeded')
    expect(primary.calls).toBe(0)
  })

  it('metadata tidak memuat informasi kesehatan sensitif', async () => {
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary: null }),
    )
    const metadataText = JSON.stringify(output.metadata)
    for (const forbidden of [
      'reported_frequent_fatigue',
      'kamu melaporkan',
      '10.5',
      'email',
      'userId',
      'apiKey',
      'Bearer',
    ]) {
      expect(metadataText).not.toContain(forbidden)
    }
    expect(Object.keys(output.metadata).sort()).toEqual([
      'explanation_source',
      'fallback_reason',
      'finish_reason',
      'prompt_version',
      'provider',
      'requested_model',
      'response_time_ms',
      'returned_model',
      'status',
    ])
  })

  it('logger gagal tetap menyediakan penjelasan', async () => {
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({
        primary,
        metadataLogger: {
          log() {
            throw new Error('logger rusak')
          },
        },
      }),
    )
    expect(output.source).toBe('ai')
  })

  it('privacy gate menolak provider dan memakai deterministic', async () => {
    const primary = successProvider('primary', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, privacyGate: () => false }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.status).toBe('privacy_blocked')
    expect(primary.calls).toBe(0)
  })

  it('primary unsafe memicu secondary', async () => {
    const primary = new MockProvider(async (input) => ({
      ...validOutput(input),
      summary: 'Kamu mengalami anemia.',
    }))
    const secondary = successProvider('secondary', 'deepseek-v4.1-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.provider).toBe('secondary')
  })

  it('secondary unsafe memicu deterministic', async () => {
    const primary = new MockProvider(async (input) => ({
      ...validOutput(input),
      summary: 'Kamu mengalami anemia.',
    }))
    const secondary = new MockProvider(async (input) => ({
      ...validOutput(input),
      summary: 'Kamu pasti anemia.',
    }))
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('unsafe_output')
  })

  it('primary DeepSeek sukses dan secondary MiMo tidak dipanggil', async () => {
    const primary = successProvider('tokenharbor', 'deepseek-v4.1-flash:free')
    const secondary = successProvider('tokenharbor', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.requested_model).toBe('deepseek-v4.1-flash:free')
    expect(output.metadata.returned_model).toBe('deepseek-v4.1-flash')
    expect(secondary.calls).toBe(0)
  })

  it('primary truncated memicu secondary', async () => {
    const primary = new MockProvider(async (_input, _signal, onResponse) => {
      onResponse?.({
        returnedModel: 'deepseek-v4.1-flash',
        finishReason: 'length',
      })
      return null
    })
    const secondary = successProvider('tokenharbor', 'mimo-v2.6-flash:free')
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('ai')
    expect(output.metadata.requested_model).toBe('mimo-v2.6-flash:free')
    expect(secondary.calls).toBe(1)
  })

  it('primary truncated tanpa secondary memakai deterministic dengan alasan truncated_output', async () => {
    const primary = new MockProvider(async (_input, _signal, onResponse) => {
      onResponse?.({
        returnedModel: 'deepseek-v4.1-flash',
        finishReason: 'length',
      })
      return null
    })
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary: null }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('truncated_output')
  })

  it('secondary MiMo invalid output memakai deterministic', async () => {
    const primary = new MockProvider(async () => {
      throw new ProviderHttpError(503)
    })
    const secondary = new MockProvider(async () => ({ summary: 'x' }))
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.source).toBe('deterministic')
    expect(output.metadata.fallback_reason).toBe('invalid_output')
  })

  it('deterministic fallback selalu tersedia', async () => {
    const expected = buildDeterministicExplanation(result)
    const primary = new MockProvider(async () => {
      throw new ProviderHttpError(503)
    })
    const secondary = new MockProvider(async () => {
      throw new ProviderHttpError(503)
    })
    const output = await orchestrateExplanation(
      baseOptions({ primary, secondary }),
    )
    expect(output.output).toEqual(expected)
    expect((output.output as DeterministicExplanation).explanation_source).toBe(
      'deterministic',
    )
  })
})

describe('createExplanationOrchestrator', () => {
  const env = {
    TOKENHARBOR_API_KEY: 'key-uji-palsu',
    TOKENHARBOR_BASE_URL: 'https://tokenharbor.ai/v1',
  }

  it('default menonaktifkan AI dan memakai deterministic', async () => {
    const orchestrator = createExplanationOrchestrator(env, {
      fetchImpl: (() => {
        throw new Error('fetch tidak boleh dipanggil')
      }) as unknown as typeof fetch,
    })
    expect(orchestrator.config.enabled).toBe(false)
    const output = await orchestrator.explain(result)
    expect(output.source).toBe('deterministic')
    expect(output.metadata.status).toBe('ai_disabled')
  })

  it('mengaktifkan AI hanya bila privacy gate juga mengizinkan', async () => {
    const orchestrator = createExplanationOrchestrator(
      { ...env, AI_EXPLANATION_ENABLED: 'true' },
      {
        fetchImpl: (async () =>
          new Response(
            JSON.stringify({
              model: 'deepseek-v4.1-flash',
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      summary:
                        'Kamu melaporkan keluhan yang tidak memastikan diagnosis.',
                      findings_explained: [
                        {
                          finding_code: 'reported_frequent_fatigue',
                          explanation:
                            'Kamu melaporkan sering lelah. Ini tidak memastikan diagnosis.',
                        },
                      ],
                      education_links: [],
                      next_steps: [],
                      disclaimer: REQUIRED_DISCLAIMER,
                    }),
                  },
                  finish_reason: 'stop',
                },
              ],
            }),
            { status: 200 },
          )) as unknown as typeof fetch,
        privacyGate: () => true,
      },
    )
    const output = await orchestrator.explain(result)
    expect(output.source).toBe('ai')
  })

  it('gagal aman bila konfigurasi primary tidak valid', () => {
    expect(() =>
      createExplanationOrchestrator({ TOKENHARBOR_API_KEY: '' }),
    ).toThrow()
  })
})
