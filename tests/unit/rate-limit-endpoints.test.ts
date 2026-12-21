import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Env } from '../../functions/api/admin/_lib/types'
import {
  RATE_LIMIT_MESSAGE,
  RATE_LIMIT_UNAVAILABLE_MESSAGE,
} from '../../functions/api/_lib/rate-limit'
import { SCREENING_V2_QUESTIONS } from '../../src/features/screening/v2/questionnaire'
import { createScreeningV2PostHandler } from '../../functions/api/screenings/v2'
import { createExplanationHandler } from '../../functions/api/screenings/[id]/explanation'
import { createConsentHandlers } from '../../functions/api/account/consent'
import { createLogsHandler, onRequestDelete as deleteTtdLog } from '../../functions/api/ttd/logs'
import { onRequestPut as putTtdSchedule } from '../../functions/api/ttd/schedule'
import {
  onRequestDelete as deleteDeletionRequest,
  onRequestPost as postDeletionRequest,
} from '../../functions/api/account/deletion-request'

const authHolder = vi.hoisted(() => ({
  requireUser: vi.fn(),
}))

vi.mock('../../functions/api/account/_lib/auth', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../functions/api/account/_lib/auth')>()
  return { ...actual, requireUser: authHolder.requireUser }
})

const ownerId = '00000000-0000-4000-8000-00000000000a'
const sessionId = '00000000-0000-4000-8000-0000000000aa'

type ServiceHandler = (request: Request) => Response | Promise<Response>

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function service(handler: ServiceHandler) {
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init)
    return handler(request)
  })
  return { fetch }
}

function serviceEnv(handler: ServiceHandler, extra: Partial<Env> = {}): Env {
  return {
    SUPABASE_URL: 'https://contoh.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'uji',
    RATE_LIMIT_ENFORCEMENT: 'required',
    RATE_LIMIT_SERVICE: service(handler),
    ...extra,
  }
}

function allowed(): Response {
  return jsonResponse({ success: true })
}

function limited(): Response {
  return jsonResponse({ success: false })
}

function unavailable(): Response {
  return jsonResponse({ error: 'rate_limiter_unavailable' }, 503)
}

function categoryHandler(
  decide: (category: string) => Response | Promise<Response>,
): ServiceHandler {
  return async (request) => {
    const body = (await request.json()) as { category: string }
    return decide(body.category)
  }
}

function fakeSupabase() {
  const calls: { table: string; op: string; payload?: unknown }[] = []
  const rpc = vi.fn(async () => ({ data: null, error: null }))
  const client = {
    from(table: string) {
      const builder: Record<string, unknown> = {}
      const record = (op: string, payload?: unknown) => {
        calls.push({ table, op, payload })
        return builder
      }
      builder.select = (...args: unknown[]) => {
        calls.push({ table, op: 'select', payload: args })
        return builder
      }
      builder.eq = () => builder
      builder.order = () => builder
      builder.limit = () => builder
      builder.maybeSingle = async () => ({ data: null, error: null })
      builder.single = async () => ({ data: null, error: null })
      builder.insert = (payload: unknown) => {
        calls.push({ table, op: 'insert', payload })
        return { error: null }
      }
      builder.update = (payload: unknown) => record('update', payload)
      builder.delete = () => record('delete')
      builder.upsert = (payload: unknown, opts?: unknown) =>
        record('upsert', { payload, opts })
      builder.then = (
        resolve: (value: unknown) => unknown,
        reject?: (error: unknown) => unknown,
      ) => Promise.resolve({ data: null, error: null }).then(resolve, reject)
      return builder
    },
    rpc,
  }
  return { client: client as unknown as SupabaseClient, calls, rpc }
}

async function invoke(
  handler: PagesFunction<Env>,
  env: Env,
  request: Request,
  params: Record<string, string> = {},
): Promise<Response> {
  return handler({
    request,
    env,
    params,
  } as unknown as Parameters<PagesFunction<Env>>[0])
}

function screeningRows() {
  return SCREENING_V2_QUESTIONS.map((question) => ({
    question_id: question.id,
    question_number: question.number,
    answer:
      question.type === 'age_years' ? 'Belum menstruasi' : question.options[0],
  }))
}

function screeningRequest(): Request {
  return new Request('http://localhost/api/screenings/v2', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer token',
      'content-type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7',
    },
    body: JSON.stringify({
      client_request_id: '00000000-0000-4000-8000-0000000000ff',
      answers: { rows: screeningRows() },
    }),
  })
}

function makeScreeningHandler() {
  const { client, calls, rpc } = fakeSupabase()
  const requireUser = vi.fn(async () => ({ client, userId: ownerId }))
  const hasHealthConsent = vi.fn(async () => true)
  const handler = createScreeningV2PostHandler({
    requireUser:
      requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    hasHealthConsent:
      hasHealthConsent as unknown as typeof import('../../functions/api/account/_lib/consent').hasGrantedHealthConsent,
  })
  return { handler, calls, rpc, requireUser, hasHealthConsent }
}

function explanationRequest(): Request {
  return new Request(
    `http://localhost/api/screenings/${sessionId}/explanation`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer token' },
    },
  )
}

function makeExplanationHandler() {
  const { client, calls } = fakeSupabase()
  const requireUser = vi.fn(async () => ({ client, userId: ownerId }))
  const createOrchestrator = vi.fn()
  const checkAiConsent = vi.fn(async () => true)
  const handler = createExplanationHandler({
    requireUser:
      requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    createOrchestrator:
      createOrchestrator as unknown as typeof import('../../functions/api/ai/_lib/v2-orchestrator').createV2ExplanationOrchestrator,
    checkAiConsent:
      checkAiConsent as unknown as typeof import('../../functions/api/account/_lib/consent').hasGrantedAiExplanationConsent,
  })
  return { handler, calls, requireUser, createOrchestrator, checkAiConsent }
}

function consentRequest(): Request {
  return new Request('http://localhost/api/account/consent', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer token',
      'content-type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7',
    },
    body: JSON.stringify({
      notice_version: 'versi',
      service: true,
      health_data: true,
    }),
  })
}

function makeConsentHandler() {
  const { client, calls } = fakeSupabase()
  const requireUser = vi.fn(async () => ({ client, userId: ownerId }))
  const handlers = createConsentHandlers({
    requireUser:
      requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
  })
  return { handler: handlers.onRequestPost, calls, requireUser }
}

function makeTtdLogsHandler() {
  const { client, calls } = fakeSupabase()
  const requireUser = vi.fn(async () => ({ client, userId: ownerId }))
  const handler = createLogsHandler({
    requireUser:
      requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    now: () => new Date('2026-12-14T03:00:00Z'),
  })
  return { handler, calls, requireUser }
}

function ttdLogRequest(method = 'POST'): Request {
  return new Request(
    method === 'DELETE'
      ? 'http://localhost/api/ttd/logs?date=2026-12-14'
      : 'http://localhost/api/ttd/logs',
    {
      method,
      headers: {
        Authorization: 'Bearer token',
        'content-type': 'application/json',
      },
      ...(method === 'POST'
        ? { body: JSON.stringify({ logged_date: '2026-12-14' }) }
        : {}),
    },
  )
}

function scheduleRequest(): Request {
  return new Request('http://localhost/api/ttd/schedule', {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer token',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      start_date: '2026-12-14',
      preferred_day: 1,
      preferred_time: '08:00',
      instructions: 'Setelah makan',
    }),
  })
}

function deletionRequest(method = 'POST'): Request {
  return new Request('http://localhost/api/account/deletion-request', {
    method,
    headers: {
      Authorization: 'Bearer token',
      'content-type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7',
    },
    ...(method === 'POST'
      ? {
          body: JSON.stringify({
            confirmation: 'HAPUS AKUN SAYA',
            reason_code: 'tidak_digunakan',
          }),
        }
      : {}),
  })
}

beforeEach(() => {
  authHolder.requireUser.mockReset()
})

describe('integrasi limiter — endpoint menolak tanpa mutasi', () => {
  it('screening 429 dan 503 tidak memanggil consent, RPC, atau query data', async () => {
    const cases: [Env, number][] = [
      [serviceEnv(() => limited()), 429],
      [serviceEnv(() => unavailable()), 503],
      [
        serviceEnv(() => {
          throw new Error('sidecar down')
        }),
        503,
      ],
    ]
    for (const [env, expectedStatus] of cases) {
      const { handler, calls, rpc, requireUser, hasHealthConsent } =
        makeScreeningHandler()
      const response = await invoke(handler, env, screeningRequest())
      expect(response.status).toBe(expectedStatus)
      expect(await response.json()).toEqual({
        error:
          expectedStatus === 429
            ? RATE_LIMIT_MESSAGE
            : RATE_LIMIT_UNAVAILABLE_MESSAGE,
      })
      expect(requireUser).toHaveBeenCalledOnce()
      expect(hasHealthConsent).not.toHaveBeenCalled()
      expect(rpc).not.toHaveBeenCalled()
      expect(calls).toHaveLength(0)
    }
  })

  it('AI explanation 429 dan 503 tidak membaca sesi, consent, atau provider', async () => {
    const cases: [Env, number][] = [
      [serviceEnv(() => limited()), 429],
      [serviceEnv(() => unavailable()), 503],
      [
        serviceEnv(() => {
          throw new Error('sidecar down')
        }),
        503,
      ],
    ]
    for (const [env, expectedStatus] of cases) {
      const { handler, calls, requireUser, createOrchestrator, checkAiConsent } =
        makeExplanationHandler()
      const response = await invoke(handler, env, explanationRequest(), {
        id: sessionId,
      })
      expect(response.status).toBe(expectedStatus)
      expect(await response.json()).toEqual({
        error:
          expectedStatus === 429
            ? RATE_LIMIT_MESSAGE
            : RATE_LIMIT_UNAVAILABLE_MESSAGE,
      })
      expect(requireUser).toHaveBeenCalledOnce()
      expect(calls).toHaveLength(0)
      expect(createOrchestrator).not.toHaveBeenCalled()
      expect(checkAiConsent).not.toHaveBeenCalled()
    }
  })

  it('consent 429/503 tidak menulis consent_records', async () => {
    const authLimited = makeConsentHandler()
    const limitedResponse = await invoke(
      authLimited.handler,
      serviceEnv(() => limited()),
      consentRequest(),
    )
    expect(limitedResponse.status).toBe(429)
    expect(await limitedResponse.json()).toEqual({ error: RATE_LIMIT_MESSAGE })
    expect(authLimited.requireUser).not.toHaveBeenCalled()
    expect(authLimited.calls).toHaveLength(0)

    const consentLimited = makeConsentHandler()
    const consentResponse = await invoke(
      consentLimited.handler,
      serviceEnv(categoryHandler((category) =>
        category === 'auth' ? allowed() : limited(),
      )),
      consentRequest(),
    )
    expect(consentResponse.status).toBe(429)
    expect(await consentResponse.json()).toEqual({ error: RATE_LIMIT_MESSAGE })
    expect(consentLimited.requireUser).toHaveBeenCalledOnce()
    expect(consentLimited.calls).toHaveLength(0)

    const down = makeConsentHandler()
    const downResponse = await invoke(
      down.handler,
      serviceEnv(() => unavailable()),
      consentRequest(),
    )
    expect(downResponse.status).toBe(503)
    expect(await downResponse.json()).toEqual({
      error: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    })
    expect(down.requireUser).not.toHaveBeenCalled()
    expect(down.calls).toHaveLength(0)
  })

  it('TTD logs 429/503 tidak upsert atau delete', async () => {
    const cases: [Env, number][] = [
      [serviceEnv(() => limited()), 429],
      [serviceEnv(() => unavailable()), 503],
    ]
    for (const [env, expectedStatus] of cases) {
      const { handler, calls } = makeTtdLogsHandler()
      const response = await invoke(handler, env, ttdLogRequest())
      expect(response.status).toBe(expectedStatus)
      expect(calls).toHaveLength(0)
    }

    for (const [env, expectedStatus] of cases) {
      const { client, calls } = fakeSupabase()
      authHolder.requireUser.mockResolvedValue({ client, userId: ownerId })
      const response = await invoke(
        deleteTtdLog,
        env,
        ttdLogRequest('DELETE'),
      )
      expect(response.status).toBe(expectedStatus)
      expect(calls).toHaveLength(0)
    }
  })

  it('TTD schedule 429/503 tidak menulis jadwal', async () => {
    const cases: [Env, number][] = [
      [serviceEnv(() => limited()), 429],
      [serviceEnv(() => unavailable()), 503],
    ]
    for (const [env, expectedStatus] of cases) {
      const { client, calls } = fakeSupabase()
      authHolder.requireUser.mockResolvedValue({ client, userId: ownerId })
      const response = await invoke(putTtdSchedule, env, scheduleRequest())
      expect(response.status).toBe(expectedStatus)
      expect(calls).toHaveLength(0)
    }
  })

  it('deletion 429/503 tidak menulis audit atau mengubah permintaan', async () => {
    const response = await invoke(
      postDeletionRequest,
      serviceEnv(() => limited()),
      deletionRequest(),
    )
    expect(response.status).toBe(429)
    expect(authHolder.requireUser).not.toHaveBeenCalled()

    const deletionLimited = fakeSupabase()
    authHolder.requireUser.mockResolvedValue({
      client: deletionLimited.client,
      userId: ownerId,
    })
    const limitedResponse = await invoke(
      postDeletionRequest,
      serviceEnv(categoryHandler((category) =>
        category === 'auth' ? allowed() : limited(),
      )),
      deletionRequest(),
    )
    expect(limitedResponse.status).toBe(429)
    expect(deletionLimited.calls).toHaveLength(0)

    const down = fakeSupabase()
    authHolder.requireUser.mockResolvedValue({
      client: down.client,
      userId: ownerId,
    })
    const unavailableResponse = await invoke(
      postDeletionRequest,
      serviceEnv(categoryHandler((category) =>
        category === 'auth' ? allowed() : unavailable(),
      )),
      deletionRequest(),
    )
    expect(unavailableResponse.status).toBe(503)
    expect(down.calls).toHaveLength(0)

    const deleteDown = fakeSupabase()
    authHolder.requireUser.mockResolvedValue({
      client: deleteDown.client,
      userId: ownerId,
    })
    const deleteResponse = await invoke(
      deleteDeletionRequest,
      serviceEnv(categoryHandler((category) =>
        category === 'auth' ? allowed() : unavailable(),
      )),
      deletionRequest('DELETE'),
    )
    expect(deleteResponse.status).toBe(503)
    expect(deleteDown.calls).toHaveLength(0)
  })

  it('respons 429/503 tidak logging identitas atau detail internal', async () => {
    const spies = [
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
    ]
    const { handler } = makeExplanationHandler()
    const response = await invoke(
      handler,
      serviceEnv(() => {
        throw new Error(`sidecar gagal untuk ${ownerId}`)
      }),
      explanationRequest(),
      { id: sessionId },
    )
    expect(response.status).toBe(503)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.error).toBe(RATE_LIMIT_UNAVAILABLE_MESSAGE)
    expect(JSON.stringify(body)).not.toContain(ownerId)
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
    for (const spy of spies) spy.mockRestore()
  })
})
