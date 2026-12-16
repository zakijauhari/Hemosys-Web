import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import { HttpError } from '../../functions/api/admin/_lib/authorize'
import type { Env } from '../../functions/api/admin/_lib/types'
import { buildDeterministicExplanation } from '../../functions/api/ai/_lib/deterministic'
import type {
  ExplanationOrchestrator,
} from '../../functions/api/ai/_lib/orchestrator'
import { REQUIRED_DISCLAIMER } from '../../functions/api/ai/_lib/output'
import { createExplanationHandler } from '../../functions/api/screenings/[id]/explanation'
import type { ScreeningResult } from '../../src/features/screening/rule-engine'

const sessionId = '00000000-0000-4000-8000-0000000000aa'
const ownerId = '00000000-0000-4000-8000-00000000000a'

const result: ScreeningResult = {
  scope_status: 'in_scope',
  data_status: 'ready',
  screening_summary: 'findings_reported',
  hb_assessment: 'below_reference_moderate',
  pregnancy_status: 'not_assessed',
  findings: ['reported_frequent_fatigue'],
  consistency_warnings: [],
  follow_up: 'discuss_with_health_worker',
}

const resultRow = {
  result,
  contract_version: 'hemosys-result/1.0',
}

function clientFor(
  session: Record<string, unknown> | null,
  screeningResult: Record<string, unknown> | null,
) {
  const tables: string[] = []
  return {
    tables,
    from(table: string) {
      tables.push(table)
      return {
        select() {
          return this
        },
        eq() {
          return this
        },
        maybeSingle: async () =>
          table === 'screening_sessions'
            ? { data: session, error: null }
            : { data: screeningResult, error: null },
      }
    },
  }
}

function handlerFor(options: {
  userId?: string
  session?: Record<string, unknown> | null
  resultRow?: Record<string, unknown> | null
  orchestrator?: Partial<ExplanationOrchestrator>
  requireUserError?: Error
}) {
  const client = clientFor(
    options.session === undefined
      ? { id: sessionId, user_id: ownerId, status: 'submitted' }
      : options.session,
    options.resultRow === undefined ? resultRow : options.resultRow,
  )
  const requireUser = vi.fn(async () => {
    if (options.requireUserError) throw options.requireUserError
    return {
      client,
      userId: options.userId ?? ownerId,
    }
  })
  const explain = vi.fn(
    options.orchestrator?.explain ??
      (async () => {
        const deterministic = buildDeterministicExplanation(result)
        return {
          source: 'deterministic' as const,
          output: deterministic,
          metadata: {
            explanation_source: 'deterministic' as const,
            provider: null,
            requested_model: null,
            returned_model: null,
            prompt_version: 'test',
            status: 'ai_disabled' as const,
            response_time_ms: 0,
            finish_reason: null,
            fallback_reason: 'ai_disabled',
          },
          attempts: [],
        }
      }),
  )
  const createOrchestrator = vi.fn(() => ({
    config: { enabled: false },
    explain,
  })) as unknown as typeof import('../../functions/api/ai/_lib/orchestrator').createExplanationOrchestrator
  const handler = createExplanationHandler({
    requireUser: requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    createOrchestrator,
    privacyGate: () => false,
  })
  return { handler, client, requireUser, explain, createOrchestrator }
}

async function invoke(
  handler: PagesFunction<Env>,
  id = sessionId,
): Promise<Response> {
  const request = new Request(
    `http://localhost/api/screenings/${id}/explanation`,
    { method: 'POST', headers: { Authorization: 'Bearer token' } },
  )
  const context = {
    request,
    env: {} as Env,
    params: { id },
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return handler(context)
}

describe('POST /api/screenings/:id/explanation', () => {
  it('pemilik mendapat deterministic explanation', async () => {
    const { handler } = handlerFor({})
    const response = await invoke(handler)
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('deterministic')
    expect(typeof body.summary).toBe('string')
    expect(Array.isArray(body.findings_explained)).toBe(true)
    expect(body.disclaimer).toBe(REQUIRED_DISCLAIMER)
  })

  it('mengembalikan AI explanation bila orchestrator sukses', async () => {
    const aiOutput = {
      summary: 'Ringkasan aman tanpa diagnosis.',
      findings_explained: [
        {
          finding_code: 'reported_frequent_fatigue',
          explanation: 'Kamu melaporkan lelah. Ini tidak memastikan diagnosis.',
        },
      ],
      education_links: [],
      next_steps: [],
      disclaimer: REQUIRED_DISCLAIMER,
    }
    const { handler } = handlerFor({
      orchestrator: {
        explain: async () => ({
          source: 'ai',
          output: aiOutput,
          metadata: {
            explanation_source: 'ai',
            provider: 'tokenharbor',
            requested_model: 'deepseek-v4.1-flash:free',
            returned_model: 'deepseek-v4.1-flash',
            prompt_version: 'test',
            status: 'success',
            response_time_ms: 1,
            finish_reason: 'stop',
            fallback_reason: null,
          },
          attempts: [],
        }),
      },
    })
    const response = await invoke(handler)
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('ai')
    expect(body.summary).toBe(aiOutput.summary)
  })

  it('menolak pengguna lain dengan 404', async () => {
    const { handler } = handlerFor({ userId: 'user-lain' })
    const response = await invoke(handler)
    expect(response.status).toBe(404)
  })

  it('menolak sesi tanpa result dengan 409', async () => {
    const { handler } = handlerFor({ resultRow: null })
    const response = await invoke(handler)
    expect(response.status).toBe(409)
  })

  it('menolak request tanpa autentikasi dengan 401', async () => {
    const { handler } = handlerFor({
      requireUserError: new HttpError(401, 'Token autentikasi diperlukan'),
    })
    const response = await invoke(handler)
    expect(response.status).toBe(401)
  })

  it('fallback deterministic bila orchestrator gagal', async () => {
    const { handler } = handlerFor({
      orchestrator: {
        explain: async () => {
          throw new Error('provider gagal')
        },
      },
    })
    const response = await invoke(handler)
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.explanation_source).toBe('deterministic')
    expect(body.disclaimer).toBe(REQUIRED_DISCLAIMER)
  })

  it('tidak mengubah hasil Rule Engine dan tidak menulis database', async () => {
    const resultSnapshot = JSON.parse(JSON.stringify(result))
    const { handler, client, explain } = handlerFor({})
    const response = await invoke(handler)
    expect(response.status).toBe(200)
    expect(JSON.parse(JSON.stringify(result))).toEqual(resultSnapshot)
    expect(explain).toHaveBeenCalledTimes(1)
    expect(client.tables).toEqual(['screening_sessions', 'screening_results'])
  })

  it('privacy gate default fail-closed (menolak bila tidak diaktifkan)', async () => {
    const client = clientFor(
      { id: sessionId, user_id: ownerId, status: 'submitted' },
      resultRow,
    )
    const requireUser = vi.fn(async () => ({ client, userId: ownerId }))
    const captured: { gate?: () => boolean } = {}
    const createOrchestrator = vi.fn((_env, options) => {
      captured.gate = options?.privacyGate
      return {
        config: { enabled: false },
        explain: async () => {
          throw new Error('provider harus tidak dipanggil')
        },
      }
    }) as unknown as typeof import('../../functions/api/ai/_lib/orchestrator').createExplanationOrchestrator

    const handler = createExplanationHandler({
      requireUser: requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
      createOrchestrator,
    })
    const response = await invoke(handler)
    expect(response.status).toBe(200)
    expect(typeof captured.gate).toBe('function')
    expect(captured.gate?.()).toBe(false)
  })

  it('respons tidak membocorkan metadata provider', async () => {
    const { handler } = handlerFor({})
    const response = await invoke(handler)
    const body = (await response.json()) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual([
      'consistency_notes',
      'disclaimer',
      'education_links',
      'explanation_source',
      'findings_explained',
      'next_steps',
      'summary',
    ])
    expect(JSON.stringify(body)).not.toContain('deepseek')
    expect(JSON.stringify(body)).not.toContain('mimo')
  })
})