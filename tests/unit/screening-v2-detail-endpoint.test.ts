import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'

const auth = vi.hoisted(() => ({ requireUser: vi.fn() }))
vi.mock('../../functions/api/account/_lib/auth', () => ({
  requireUser: auth.requireUser,
}))

import { onRequestGet } from '../../functions/api/screenings/[id]'

const sessionId = '00000000-0000-4000-8000-0000000000aa'
const ownerId = '00000000-0000-4000-8000-00000000000a'

function fakeClient(options: {
  session: Record<string, unknown> | null
  answers?: unknown[]
  resultRow?: { result: unknown; contract_version: string | null } | null
}) {
  return {
    from(table: string) {
      const api: Record<string, unknown> = {}
      api.select = () => api
      api.eq = () => api
      api.order = () => api
      api.maybeSingle = async () => {
        if (table === 'screening_sessions') {
          return { data: options.session, error: null }
        }
        if (table === 'screening_results') {
          return { data: options.resultRow ?? null, error: null }
        }
        return { data: null, error: null }
      }
      api.then = (
        resolve: (value: unknown) => unknown,
        reject?: (error: unknown) => unknown,
      ) =>
        Promise.resolve({
          data: table === 'screening_answers' ? (options.answers ?? []) : null,
          error: null,
        }).then(resolve, reject)
      return api
    },
  }
}

async function invoke(id = sessionId): Promise<Response> {
  const request = new Request(`http://localhost/api/screenings/${id}`, {
    headers: { Authorization: 'Bearer token' },
  })
  const context = {
    request,
    env: {} as Env,
    params: { id },
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return onRequestGet(context)
}

const ownSession = {
  id: sessionId,
  user_id: ownerId,
  status: 'submitted',
  questionnaire_code: 'SIRANI',
  questionnaire_version: '2.0',
  ruleset_version: 'siraniv2-rules/1.0',
  submitted_at: '2026-12-20T00:00:00Z',
  created_at: '2026-12-20T00:00:00Z',
}

describe('GET /api/screenings/:id (V2)', () => {
  it('menolak sesi milik pengguna lain dengan 404', async () => {
    auth.requireUser.mockResolvedValue({
      client: fakeClient({
        session: { ...ownSession, user_id: 'user-lain' },
      }),
      userId: ownerId,
    })
    expect((await invoke()).status).toBe(404)
  })

  it('pemilik mendapat jawaban (question_id) dan hasil V2', async () => {
    auth.requireUser.mockResolvedValue({
      client: fakeClient({
        session: ownSession,
        answers: [
          {
            question_number: 1,
            question_id: 'q01_animal_iron_frequency',
            sub_field: '',
            answer_code: null,
            answer_text: 'Tidak pernah',
            numeric_value: null,
            unit: null,
          },
        ],
        resultRow: {
          contract_version: 'sirani-screening/2.0',
          result: {
            contract_version: 'sirani-screening/2.0',
            scope: 'in_scope',
            factors_to_consider: [],
            education: [],
            follow_up: [],
            evidence: [],
            notes: ['catatan'],
          },
        },
      }),
      userId: ownerId,
    })
    const response = await invoke()
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.result_status).toBe('available')
    expect((body.answers as { question_id: string }[])[0].question_id).toBe(
      'q01_animal_iron_frequency',
    )
  })

  it('hasil kontrak lama (bukan V2) ditandai unavailable', async () => {
    auth.requireUser.mockResolvedValue({
      client: fakeClient({
        session: ownSession,
        resultRow: {
          contract_version: 'hemosys-result/1.0',
          result: { scope_status: 'in_scope' },
        },
      }),
      userId: ownerId,
    })
    const body = (await (await invoke()).json()) as Record<string, unknown>
    expect(body.result_status).toBe('unavailable')
  })

  it('menolak ID tidak valid dengan 400', async () => {
    auth.requireUser.mockResolvedValue({
      client: fakeClient({ session: ownSession }),
      userId: ownerId,
    })
    expect((await invoke('bukan-uuid')).status).toBe(400)
  })
})