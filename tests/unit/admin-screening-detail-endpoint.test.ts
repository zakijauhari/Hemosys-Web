import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'

const holder = vi.hoisted(() => ({
  client: null as unknown,
  authorized: true,
  auditCalls: 0,
  events: [] as string[],
}))

vi.mock('../../functions/api/admin/_lib/guard', () => ({
  withAdminAudit: async (
    _req: unknown,
    _env: unknown,
    _op: unknown,
    handler: (ctx: unknown) => Promise<Response>,
  ) => {
    if (!holder.authorized) {
      return new Response(JSON.stringify({ error: 'Akses ditolak' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      })
    }
    holder.auditCalls += 1
    holder.events.push('audit')
    return handler({ client: holder.client, userId: 'admin-1', role: 'admin' })
  },
  json: (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  errorResponse: () =>
    new Response(JSON.stringify({ error: 'error' }), { status: 500 }),
}))

import { onRequestGet } from '../../functions/api/admin/screenings/[id]'

const sessionId = '00000000-0000-4000-8000-0000000000aa'
const resultId = '00000000-0000-4000-8000-0000000000bb'

const session = {
  id: sessionId,
  user_id: '00000000-0000-4000-8000-00000000000a',
  status: 'submitted',
  questionnaire_code: 'SIRANI',
  questionnaire_version: '2.0',
  ruleset_version: 'siraniv2-rules/1.0',
  submitted_at: '2026-12-20T00:00:00Z',
  created_at: '2026-12-20T00:00:00Z',
}

const resultV2 = {
  contract_version: 'sirani-screening/2.0',
  scope: 'in_scope',
  factors_to_consider: [],
  education: [],
  follow_up: [],
  evidence: [],
  notes: [],
}

function fakeClient(options: {
  result?: unknown
  explanation?: Record<string, unknown> | null
}) {
  const calls: { table: string; eqs: string[]; selects: string[] }[] = []
  return {
    calls,
    from(table: string) {
      const entry = { table, eqs: [] as string[], selects: [] as string[] }
      calls.push(entry)
      holder.events.push(`db:${table}`)
      const api: Record<string, unknown> = {}
      api.select = (columns: string) => {
        entry.selects.push(columns)
        return api
      }
      api.eq = (column: string) => {
        entry.eqs.push(column)
        return api
      }
      api.order = () => api
      api.limit = () => api
      api.maybeSingle = async () => {
        if (table === 'screening_sessions') {
          return { data: session, error: null }
        }
        if (table === 'screening_results') {
          return {
            data:
              options.result === undefined
                ? {
                    id: resultId,
                    contract_version: 'sirani-screening/2.0',
                    result: resultV2,
                  }
                : options.result,
            error: null,
          }
        }
        if (table === 'screening_explanations') {
          return { data: options.explanation ?? null, error: null }
        }
        return { data: null, error: null }
      }
      api.then = (
        resolve: (value: unknown) => unknown,
        reject?: (error: unknown) => unknown,
      ) =>
        Promise.resolve({
          data: table === 'screening_answers' ? [] : null,
          error: null,
        }).then(resolve, reject)
      return api
    },
  }
}

async function invoke(id = sessionId): Promise<Response> {
  const request = new Request(`http://localhost/api/admin/screenings/${id}`, {
    headers: { Authorization: 'Bearer token' },
  })
  const context = {
    request,
    env: {} as Env,
    params: { id },
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return onRequestGet(context)
}

afterEach(() => {
  holder.authorized = true
  holder.auditCalls = 0
  holder.events = []
})

describe('GET /api/admin/screenings/:id — penjelasan tersimpan', () => {
  it('admin terotorisasi melihat penjelasan sukses tanpa kolom identitas pengguna', async () => {
    const client = fakeClient({
      explanation: {
        provider: 'TokenHarbor',
        model_id: 'deepseek-v4.1-flash:free',
        prompt_version: 'sirani-ai-prompt/2.0.0',
        explanation: {
          summary: 'Ringkasan AI.',
          factors_narrated: [],
          disclaimer: 'Hasil ini merupakan skrining awal, bukan diagnosis.',
        },
        status: 'success',
        created_at: '2026-12-20T01:00:00Z',
      },
    })
    holder.client = client
    const response = await invoke()
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.explanation).toMatchObject({
      provider: 'TokenHarbor',
      model_id: 'deepseek-v4.1-flash:free',
      status: 'success',
    })
    expect(holder.auditCalls).toBe(1)
    expect(holder.events[0]).toBe('audit')
    expect(holder.events.indexOf('audit')).toBeLessThan(
      holder.events.findIndex((event) => event.startsWith('db:')),
    )
    const explanationCall = client.calls.find(
      (call) => call.table === 'screening_explanations',
    )
    expect(explanationCall?.eqs).toEqual(
      expect.arrayContaining(['result_id', 'status']),
    )
    expect(explanationCall?.selects.join(',')).not.toMatch(
      /email|user_id|answer/i,
    )
    expect(JSON.stringify(body)).not.toMatch(/@contoh\.test|email/i)
  })

  it('mengabaikan JSONB penjelasan yang bentuknya tidak valid', async () => {
    const client = fakeClient({
      explanation: {
        provider: 'TokenHarbor',
        model_id: 'deepseek-v4.1-flash:free',
        prompt_version: 'sirani-ai-prompt/2.0.0',
        explanation: { summary: 'Ringkasan AI.', factors_narrated: 'bukan-array' },
        status: 'success',
        created_at: '2026-12-20T01:00:00Z',
      },
    })
    holder.client = client
    const response = await invoke()
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.explanation).toBeNull()
  })

  it('admin tidak terotorisasi ditolak tanpa membaca data penjelasan', async () => {
    holder.authorized = false
    const client = fakeClient({
      explanation: { status: 'success', explanation: { summary: 'rahasia' } },
    })
    holder.client = client
    const response = await invoke()
    expect(response.status).toBe(403)
    expect(client.calls).toHaveLength(0)
    expect(holder.auditCalls).toBe(0)
  })

  it('tidak membaca penjelasan bila hasil sesi belum tersedia', async () => {
    const client = fakeClient({ result: null })
    holder.client = client
    const response = await invoke()
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.explanation).toBeNull()
    expect(
      client.calls.some((call) => call.table === 'screening_explanations'),
    ).toBe(false)
  })
})
