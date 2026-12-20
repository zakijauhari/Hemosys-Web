import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'

const holder = vi.hoisted(() => ({ client: null as unknown }))

vi.mock('../../functions/api/admin/_lib/guard', () => ({
  withAdminAudit: async (
    _req: unknown,
    _env: unknown,
    _op: unknown,
    handler: (ctx: unknown) => Promise<Response>,
  ) => handler({ client: holder.client, userId: 'admin-1', role: 'admin' }),
  json: (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  errorResponse: () =>
    new Response(JSON.stringify({ error: 'error' }), { status: 500 }),
}))

import { onRequestGet as statsGet } from '../../functions/api/admin/stats'

function fakeClient(data: Record<string, unknown[]>) {
  return {
    from(table: string) {
      const api: Record<string, unknown> = {}
      api.select = () => api
      api.eq = () => api
      api.then = (
        resolve: (value: unknown) => unknown,
        reject?: (error: unknown) => unknown,
      ) => Promise.resolve({ data: data[table] ?? [], error: null }).then(resolve, reject)
      return api
    },
  }
}

function v2Result(factorId: string | null) {
  return {
    contract_version: 'sirani-screening/2.0',
    scope: 'in_scope',
    factors_to_consider: factorId
      ? [
          {
            factor_id: factorId,
            label: 'Asupan zat besi kurang/pola makan tidak beragam',
            indicator_group: 'nutrition',
            source_question_ids: ['q01_animal_iron_frequency'],
            evidence: [
              {
                question_id: 'q01_animal_iron_frequency',
                question_number: 1,
                answer: 'Tidak pernah',
              },
            ],
            education: [],
            follow_up: [],
            notes: [],
          },
        ]
      : [],
    education: [],
    follow_up: [],
    evidence: [],
    notes: ['catatan'],
  }
}

async function invoke(): Promise<Response> {
  const request = new Request('http://localhost/api/admin/stats', {
    headers: { Authorization: 'Bearer token' },
  })
  const context = {
    request,
    env: {} as Env,
    params: {},
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return statsGet(context)
}

describe('GET /api/admin/stats (V2)', () => {
  it('menghitung statistik faktor, distribusi usia, dan tren', async () => {
    holder.client = fakeClient({
      screening_sessions: [
        {
          id: 's1',
          user_id: 'u1',
          submitted_at: '2026-12-01T00:00:00Z',
          created_at: '2026-12-01T00:00:00Z',
        },
        {
          id: 's2',
          user_id: 'u2',
          submitted_at: '2026-12-02T00:00:00Z',
          created_at: '2026-12-02T00:00:00Z',
        },
      ],
      screening_results: [
        {
          session_id: 's1',
          contract_version: 'sirani-screening/2.0',
          result: v2Result('low_iron_intake_variety'),
        },
        {
          session_id: 's2',
          contract_version: 'sirani-screening/2.0',
          result: v2Result(null),
        },
      ],
      profile_age_bands: [{ user_id: 'u1', age_band: '12_15' }],
    })

    const response = await invoke()
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.total_sessions).toBe(2)
    expect(body.total_respondents).toBe(2)
    expect(body.factor_distribution).toEqual([
      {
        factor_id: 'low_iron_intake_variety',
        label: 'Asupan zat besi kurang/pola makan tidak beragam',
        count: 1,
      },
    ])
    expect(body.age_distribution).toEqual(
      expect.arrayContaining([
        { age_band: '12_15', count: 1 },
        { age_band: 'tidak_diketahui', count: 1 },
      ]),
    )
    expect(body.trend).toEqual([{ month: '2026-12', count: 2 }])
  })

  it('tidak menghitung jawaban "Tidak ingin menjawab" sebagai faktor/negatif', async () => {
    holder.client = fakeClient({
      screening_sessions: [
        {
          id: 's1',
          user_id: 'u1',
          submitted_at: '2026-12-01T00:00:00Z',
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
      screening_results: [
        {
          session_id: 's1',
          contract_version: 'sirani-screening/2.0',
          result: v2Result(null),
        },
      ],
      profile_age_bands: [],
    })
    const response = await invoke()
    const body = (await response.json()) as Record<string, unknown>
    expect(body.factor_distribution).toEqual([])
  })
})