import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'
import { buildAiV2Input } from '../../functions/api/ai/_lib/v2'
import { buildV2DeterministicExplanation } from '../../functions/api/ai/_lib/v2-deterministic'
import type { AiExecutionMetadata } from '../../functions/api/ai/_lib/metadata'
import { V2_DISCLAIMER, validateV2Output } from '../../functions/api/ai/_lib/v2-output'
import { orchestrateV2Explanation } from '../../functions/api/ai/_lib/v2-orchestrator'
import { validateV2Semantics } from '../../functions/api/ai/_lib/v2-semantic'
import { evaluateScreeningV2 } from '../../src/features/screening/v2/rule-engine'
import { createExplanationHandler } from '../../functions/api/screenings/[id]/explanation'

const ownerId = '00000000-0000-4000-8000-00000000000a'
const sessionId = '00000000-0000-4000-8000-0000000000aa'

const oneFactor = evaluateScreeningV2({ q06_tea_coffee_near_meals: 'Sering' })
const twoFactors = evaluateScreeningV2({
  q06_tea_coffee_near_meals: 'Sering',
  q30_observed_pallor: 'Ya',
})
const noFactors = evaluateScreeningV2({})

const provider = {
  apiKey: 'test-key',
  baseUrl: 'https://provider.example',
  model: 'test-model',
  timeoutMs: 1000,
}

function aiOutputFor(result: typeof oneFactor) {
  return {
    summary:
      result.factors_to_consider.length > 0
        ? 'Berikut faktor yang perlu diperhatikan dari jawabanmu. Hasil ini bukan diagnosis.'
        : 'Edukasi umum tentang pola makan bergizi seimbang dan kebiasaan sehat. Hasil ini bukan diagnosis.',
    factors_narrated: result.factors_to_consider.map((factor) => ({
      factor_id: factor.factor_id,
      explanation: `${factor.label}. Ini perlu diperhatikan dan bukan diagnosis.`,
    })),
    disclaimer: V2_DISCLAIMER,
  }
}

function providerResponse(content: string, model?: string) {
  return {
    ok: true,
    json: async () => ({
      ...(model ? { model } : {}),
      choices: [{ finish_reason: 'stop', message: { content } }],
    }),
  } as unknown as Response
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('AI V2 — input minimal', () => {
  it('tidak memuat identitas pengguna dan hanya berisi faktor aktif + data pendukung', () => {
    const input = buildAiV2Input(oneFactor)
    expect(input.factors.map((f) => f.factor_id)).toEqual(['tea_coffee_near_meals'])
    expect(input.factors[0].education.length).toBeGreaterThan(0)
    const serialized = JSON.stringify(input)
    expect(serialized).not.toMatch(/email|user_id|display_name|password/i)
  })
})

describe('AI V2 — orchestrator', () => {
  it('consent aktif + kill switch ON + provider valid → narasi AI', async () => {
    const output = aiOutputFor(oneFactor)
    const fetchMock = vi.fn(async () => providerResponse(JSON.stringify(output)))
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('ai')
    expect(res.output.factors_narrated).toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('memakai model aktual dari provider dan mencatat metadata', async () => {
    const output = aiOutputFor(oneFactor)
    const logs: AiExecutionMetadata[] = []
    const fetchMock = vi.fn(async () =>
      providerResponse(JSON.stringify(output), 'test-model-actual'),
    )
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      metadataLogger: { log: (metadata) => logs.push(metadata) },
    })
    expect(res.source).toBe('ai')
    expect(res.modelId).toBe('test-model-actual')
    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatchObject({
      requested_model: 'test-model',
      returned_model: 'test-model-actual',
      finish_reason: 'stop',
      status: 'success',
    })
  })

  it('beberapa kategori → semua dinarasikan', async () => {
    const output = aiOutputFor(twoFactors)
    const fetchMock = vi.fn(async () => providerResponse(JSON.stringify(output)))
    const res = await orchestrateV2Explanation({
      result: twoFactors,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('ai')
    expect(res.output.factors_narrated.map((f) => f.factor_id).sort()).toEqual(
      ['observed_pallor', 'tea_coffee_near_meals'],
    )
  })

  it('consent tidak aktif (privacy gate false) → provider tidak dipanggil', async () => {
    const fetchMock = vi.fn()
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => false,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('deterministic')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('kill switch OFF → fallback deterministik tanpa provider', async () => {
    const fetchMock = vi.fn()
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: false,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('deterministic')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('nol faktor + AI aktif → edukasi umum dari provider tanpa mengarang faktor', async () => {
    const output = aiOutputFor(noFactors)
    const fetchMock = vi.fn(async () => providerResponse(JSON.stringify(output)))
    const res = await orchestrateV2Explanation({
      result: noFactors,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('ai')
    expect(res.modelId).toBe('test-model')
    expect(res.output.summary).toBe(output.summary)
    expect(res.output.factors_narrated).toEqual([])
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('provider timeout → fallback deterministik', async () => {
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const error = new Error('aborted')
            error.name = 'AbortError'
            reject(error)
          })
        }),
    )
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: { ...provider, timeoutMs: 10 },
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('deterministic')
  })

  it('provider error (HTTP 500) → fallback deterministik', async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, status: 500 }) as Response)
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('deterministic')
  })

  it('respons provider tidak valid (bukan JSON) → fallback deterministik', async () => {
    const statuses: string[] = []
    const fetchMock = vi.fn(async () => providerResponse('bukan json'))
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      metadataLogger: { log: (metadata) => statuses.push(metadata.status) },
    })
    expect(res.source).toBe('deterministic')
    expect(statuses).toEqual(['invalid_output'])
  })

  it('output provider melanggar semantic validator → fallback deterministik', async () => {
    const unsafe = {
      ...aiOutputFor(oneFactor),
      summary: 'Kamu pasti anemia.',
    }
    const statuses: string[] = []
    const fetchMock = vi.fn(async () => providerResponse(JSON.stringify(unsafe)))
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: provider,
      secondary: null,
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      metadataLogger: { log: (metadata) => statuses.push(metadata.status) },
    })
    expect(res.source).toBe('deterministic')
    expect(statuses).toEqual(['invalid_output'])
  })

  it('provider utama gagal → provider sekunder berhasil (narasi AI)', async () => {
    const output = aiOutputFor(oneFactor)
    const fetchMock = vi.fn(async (url: string) =>
      String(url).includes('primary')
        ? ({ ok: false, status: 500 } as Response)
        : providerResponse(JSON.stringify(output)),
    )
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: { ...provider, baseUrl: 'https://primary.example' },
      secondary: {
        ...provider,
        baseUrl: 'https://secondary.example',
        model: 'secondary-model',
      },
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('ai')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('kedua provider gagal → fallback deterministik', async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, status: 500 }) as Response)
    const res = await orchestrateV2Explanation({
      result: oneFactor,
      enabled: true,
      primary: { ...provider, baseUrl: 'https://primary.example' },
      secondary: { ...provider, baseUrl: 'https://secondary.example' },
      privacyGate: () => true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.source).toBe('deterministic')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('fallback deterministik tetap memuat edukasi/anjuran dari matriks', () => {
    const deterministic = buildV2DeterministicExplanation(twoFactors)
    const tea = deterministic.factors_narrated.find(
      (f) => f.factor_id === 'tea_coffee_near_meals',
    )
    const pallor = deterministic.factors_narrated.find(
      (f) => f.factor_id === 'observed_pallor',
    )
    expect(tea?.explanation).toMatch(/teh\/kopi/i)
    expect(pallor?.explanation).toMatch(/pemeriksaan Hb/i)
  })
})

describe('AI V2 — semantic validator & output schema', () => {
  const input = buildAiV2Input(oneFactor)
  const baseOutput = aiOutputFor(oneFactor)

  it('menolak diagnosis', () => {
    const out = { ...baseOutput, summary: 'Kamu pasti anemia.' }
    expect(validateV2Semantics(out, input).ok).toBe(false)
  })

  it('menolak kategori baru di output schema', () => {
    const out = {
      ...baseOutput,
      factors_narrated: [
        ...baseOutput.factors_narrated,
        { factor_id: 'kategori_baru', explanation: 'Kategori baru.' },
      ],
    }
    expect(validateV2Output(out, new Set(input.factors.map((f) => f.factor_id))).ok).toBe(false)
    expect(validateV2Semantics(out, input).ok).toBe(false)
  })

  it('menolak perubahan anjuran (mengatakan tidak perlu ke dokter)', () => {
    const out = {
      ...baseOutput,
      factors_narrated: [
        {
          factor_id: baseOutput.factors_narrated[0].factor_id,
          explanation: 'Tidak perlu ke dokter, cukup istirahat. Ini bukan diagnosis.',
        },
      ],
    }
    expect(validateV2Semantics(out, calculateFollowUpInput()).violations).toEqual(
      expect.arrayContaining(['follow_up_changed']),
    )
  })

  it('schema menolak faktor yang tidak dicakup', () => {
    const out = { ...baseOutput, factors_narrated: [] }
    expect(validateV2Output(out, new Set(['tea_coffee_near_meals'])).ok).toBe(false)
  })
})

function calculateFollowUpInput() {
  return buildAiV2Input(twoFactors)
}

describe('POST /api/screenings/:id/explanation (V2)', () => {
  function makeHandler(options: {
    consent?: boolean
    userId?: string
    result?: unknown
    orchestratorSource?: 'ai' | 'deterministic'
    orchestratorOutput?: ReturnType<typeof aiOutputFor>
    aiEnabled?: boolean
    storedExplanation?: { explanation: unknown } | null
    persistToStore?: boolean
    persistError?: unknown
  }) {
    const eqFilters: string[] = []
    const upserts: { table: string; row: Record<string, unknown> }[] = []
    let stored: { explanation: unknown } | null = options.storedExplanation ?? null
    const client = {
      from(table: string) {
        const api: Record<string, unknown> = {}
        api.select = () => api
        api.eq = (column: string) => {
          eqFilters.push(column)
          return api
        }
        api.order = () => api
        api.limit = () => api
        api.maybeSingle = async () => {
          if (table === 'screening_sessions') {
            return {
              data: { id: sessionId, user_id: ownerId, status: 'submitted' },
              error: null,
            }
          }
          if (table === 'screening_results') {
            return {
              data: {
                id: 'result-1',
                contract_version: 'sirani-screening/2.0',
                result: options.result ?? oneFactor,
              },
              error: null,
            }
          }
          if (table === 'screening_explanations') {
            return { data: stored, error: null }
          }
          return { data: null, error: null }
        }
        api.upsert = async (row: Record<string, unknown>) => {
          upserts.push({ table, row })
          if (!options.persistError && options.persistToStore) {
            stored = { explanation: row.explanation }
          }
          return { error: options.persistError ?? null }
        }
        return api
      },
    }
    const requireUser = vi.fn(async () => ({
      client,
      userId: options.userId ?? ownerId,
    }))
    const explain = vi.fn(async () => ({
      source: options.orchestratorSource ?? 'deterministic',
      output: options.orchestratorOutput ?? aiOutputFor(oneFactor),
      modelId:
        (options.orchestratorSource ?? 'deterministic') === 'ai'
          ? 'test-model'
          : null,
    }))
    const createOrchestrator = vi.fn((_env: unknown, deps?: { privacyGate?: () => boolean }) => ({
      config: { enabled: options.aiEnabled ?? true },
      explain,
      gate: deps?.privacyGate,
    }))
    const handler = createExplanationHandler({
      requireUser: requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
      checkAiConsent: async () => options.consent ?? false,
      createOrchestrator: createOrchestrator as unknown as typeof import('../../functions/api/ai/_lib/v2-orchestrator').createV2ExplanationOrchestrator,
    })
    return { handler, createOrchestrator, upserts, explain }
  }

  async function invoke(handler: PagesFunction<Env>): Promise<Response> {
    const request = new Request(
      `http://localhost/api/screenings/${sessionId}/explanation`,
      { method: 'POST', headers: { Authorization: 'Bearer token' } },
    )
    const context = {
      request,
      env: {} as Env,
      params: { id: sessionId },
    } as unknown as Parameters<PagesFunction<Env>>[0]
    return handler(context)
  }

  it('consent aktif → source AI dan consent_granted true', async () => {
    const { handler, upserts } = makeHandler({ consent: true, orchestratorSource: 'ai' })
    const response = await invoke(handler)
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('ai')
    expect(body.consent_granted).toBe(true)
    expect(upserts).toHaveLength(1)
    expect(upserts[0].row).toMatchObject({
      result_id: 'result-1',
      provider: 'TokenHarbor',
      model_id: 'test-model',
      status: 'success',
    })
  })

  it('AI enabled + nol faktor + consent → narasi AI edukasi umum tanpa faktor', async () => {
    const { handler, upserts } = makeHandler({
      consent: true,
      orchestratorSource: 'ai',
      result: noFactors,
      orchestratorOutput: aiOutputFor(noFactors),
    })
    const body = (await (await invoke(handler)).json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('ai')
    expect(body.factors_narrated).toEqual([])
    expect(upserts).toHaveLength(1)
  })

  it('pemanggilan berulang memakai narasi tersimpan tanpa memanggil provider lagi', async () => {
    const { handler, upserts, explain } = makeHandler({
      consent: true,
      orchestratorSource: 'ai',
      persistToStore: true,
    })
    const first = (await (await invoke(handler)).json()) as Record<string, unknown>
    const second = (await (await invoke(handler)).json()) as Record<string, unknown>
    expect(first.explanation_source).toBe('ai')
    expect(second.explanation_source).toBe('ai')
    expect(second.summary).toBe(first.summary)
    expect(upserts).toHaveLength(1)
    expect(explain).toHaveBeenCalledTimes(1)
  })

  it('narasi tersimpan tidak cocok dengan faktor hasil → provider dipanggil ulang', async () => {
    const mismatched = {
      ...aiOutputFor(oneFactor),
      factors_narrated: [
        { factor_id: 'faktor_lain', explanation: 'Faktor tidak dikenal.' },
      ],
    }
    const { handler, upserts, explain } = makeHandler({
      consent: true,
      storedExplanation: { explanation: mismatched },
      orchestratorSource: 'deterministic',
    })
    const body = (await (await invoke(handler)).json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('deterministic')
    expect(explain).toHaveBeenCalledTimes(1)
    expect(upserts).toHaveLength(0)
  })

  it('AI disabled → deterministic meskipun ada narasi tersimpan', async () => {
    const { handler, upserts } = makeHandler({
      consent: true,
      aiEnabled: false,
      storedExplanation: { explanation: aiOutputFor(oneFactor) },
    })
    const body = (await (await invoke(handler)).json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('deterministic')
    expect(upserts).toHaveLength(0)
  })

  it('gagal menyimpan narasi AI → deterministic fallback', async () => {
    const { handler } = makeHandler({
      consent: true,
      orchestratorSource: 'ai',
      persistError: { message: 'insert gagal' },
    })
    const body = (await (await invoke(handler)).json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('deterministic')
  })

  it('consent tidak aktif → deterministic + consent_granted false (AI tidak dipanggil)', async () => {
    const { handler, createOrchestrator } = makeHandler({ consent: false })
    const response = await invoke(handler)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.consent_granted).toBe(false)
    expect(createOrchestrator).toHaveBeenCalledOnce()
    const deps = createOrchestrator.mock.calls[0][1] as { privacyGate?: () => boolean }
    expect(deps.privacyGate?.()).toBe(false)
  })

  it('menolak pengguna lain dengan 404', async () => {
    const { handler } = makeHandler({ userId: 'user-lain' })
    expect((await invoke(handler)).status).toBe(404)
  })

  it('menolak tanpa autentikasi dengan 401', async () => {
    const handler = createExplanationHandler({
      requireUser: async () => {
        const { HttpError } = await import('../../functions/api/admin/_lib/authorize')
        throw new HttpError(401, 'Token autentikasi diperlukan')
      },
    })
    expect((await invoke(handler)).status).toBe(401)
  })
})