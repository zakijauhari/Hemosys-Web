import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'
import { HttpError } from '../../functions/api/admin/_lib/authorize'
import { SCREENING_V2_QUESTIONS } from '../../src/features/screening/v2/questionnaire'
import {
  createScreeningV2PostHandler,
  mapStoredV2Result,
} from '../../functions/api/screenings/v2'

const ownerId = '00000000-0000-4000-8000-00000000000a'
const clientRequestId = '00000000-0000-4000-8000-0000000000ff'

function validRows() {
  return SCREENING_V2_QUESTIONS.map((question) => ({
    question_id: question.id,
    question_number: question.number,
    answer:
      question.type === 'age_years' ? 'Belum menstruasi' : question.options[0],
  }))
}

function makeClient(options: {
  existing?: Record<string, unknown> | null
  rpcError?: unknown
  rpcSessionId?: string
  storedResult?: { result: unknown; contract_version: string | null } | null
} = {}) {
  const eqFilters: string[] = []
  const rpc = vi.fn(async () =>
    options.rpcError
      ? { data: null, error: options.rpcError }
      : { data: options.rpcSessionId ?? 'session-1', error: null },
  )
  const client = {
    from(table: string) {
      const api: Record<string, unknown> = {}
      let filter = ''
      api.select = () => api
      api.eq = (column: string) => {
        filter = column
        eqFilters.push(column)
        return api
      }
      api.maybeSingle = async () => {
        if (table === 'screening_sessions') {
          if (filter === 'client_request_id') {
            return { data: options.existing ?? null, error: null }
          }
          return {
            data: {
              id: 'session-1',
              status: 'submitted',
              questionnaire_code: 'SIRANI',
              questionnaire_version: '2.0',
              ruleset_version: 'siraniv2-rules/1.0',
              submitted_at: '2026-12-20T00:00:00Z',
              created_at: '2026-12-20T00:00:00Z',
            },
            error: null,
          }
        }
        if (table === 'screening_results') {
          return { data: options.storedResult ?? null, error: null }
        }
        return { data: null, error: null }
      }
      return api
    },
    rpc,
  }
  return { client: client as never, rpc, eqFilters }
}

function makeHandler(
  options: Parameters<typeof makeClient>[0] & {
    userError?: unknown
    consent?: boolean
  } = {},
) {
  const { client, rpc } = makeClient(options)
  const requireUser = vi.fn(async () => {
    if (options.userError) throw options.userError
    return { client, userId: ownerId }
  })
  const handler = createScreeningV2PostHandler({
    requireUser: requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    hasHealthConsent: async () => options.consent ?? true,
  })
  return { handler, rpc, requireUser }
}

async function invoke(
  handler: PagesFunction<Env>,
  body: unknown,
): Promise<Response> {
  const request = new Request('http://localhost/api/screenings/v2', {
    method: 'POST',
    headers: { Authorization: 'Bearer token', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const context = {
    request,
    env: {} as Env,
    params: {},
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return handler(context)
}

describe('POST /api/screenings/v2', () => {
  it('menyimpan submit V2 valid via RPC v2', async () => {
    const { handler, rpc } = makeHandler({
      storedResult: {
        contract_version: 'sirani-screening/2.0',
        result: null,
      },
    })
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows: validRows() },
    })
    expect(response.status).toBe(201)
    expect(rpc).toHaveBeenCalledOnce()
    const [name, args] = rpc.mock.calls[0] as unknown as [string, Record<string, unknown>]
    expect(name).toBe('submit_screening_v2')
    expect(args.p_user_id).toBe(ownerId)
    expect(args.p_questionnaire_version).toBe('2.0')
    expect(args.p_contract_version).toBe('sirani-screening/2.0')
    expect((args.p_result as Record<string, unknown>).contract_version).toBe(
      'sirani-screening/2.0',
    )
  })

  it('menolak jawaban kurang dari 30', async () => {
    const { handler, rpc } = makeHandler()
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows: validRows().slice(0, 29) },
    })
    expect(response.status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('menolak question_id duplikat', async () => {
    const rows = validRows()
    rows[1] = { ...rows[0] }
    const { handler, rpc } = makeHandler()
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows },
    })
    expect(response.status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('menolak urutan pertanyaan tidak valid', async () => {
    const rows = validRows()
    rows[4] = { ...rows[4], question_number: 99 }
    const { handler, rpc } = makeHandler()
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows },
    })
    expect(response.status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('menolak jawaban yang tidak sesuai opsi PDF', async () => {
    const rows = validRows()
    rows[0] = { ...rows[0], answer: 'Jawaban karangan' }
    const { handler, rpc } = makeHandler()
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows },
    })
    expect(response.status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('menolak pengguna mencoba mengirim data milik pengguna lain', async () => {
    const { handler, rpc } = makeHandler()
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      user_id: 'user-lain',
      answers: { rows: validRows() },
    })
    expect(response.status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('menolak tanpa autentikasi dengan 401', async () => {
    const { handler } = makeHandler({
      userError: new HttpError(401, 'Token autentikasi diperlukan'),
    })
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows: validRows() },
    })
    expect(response.status).toBe(401)
  })

  it('menolak bila consent health_data belum ada', async () => {
    const { handler, rpc } = makeHandler({ consent: false })
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows: validRows() },
    })
    expect(response.status).toBe(403)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('idempoten: client_request_id yang sama mengembalikan sesi lama tanpa RPC', async () => {
    const { handler, rpc } = makeHandler({
      existing: {
        id: 'session-lama',
        status: 'submitted',
        questionnaire_code: 'SIRANI',
        questionnaire_version: '2.0',
        ruleset_version: 'siraniv2-rules/1.0',
        submitted_at: '2026-12-20T00:00:00Z',
        created_at: '2026-12-20T00:00:00Z',
      },
      storedResult: {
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
    })
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows: validRows() },
    })
    expect(response.status).toBe(200)
    expect(rpc).not.toHaveBeenCalled()
    const body = (await response.json()) as Record<string, unknown>
    expect(body.duplicate).toBe(true)
  })

  it('menangani kegagalan RPC dengan 500', async () => {
    const { handler } = makeHandler({ rpcError: { message: 'db error' } })
    const response = await invoke(handler, {
      client_request_id: clientRequestId,
      answers: { rows: validRows() },
    })
    expect(response.status).toBe(500)
  })

  it('faktor tanpa evidence dianggap hasil tidak tersedia', () => {
    const mapped = mapStoredV2Result({
      contract_version: 'sirani-screening/2.0',
      result: {
        contract_version: 'sirani-screening/2.0',
        scope: 'in_scope',
        factors_to_consider: [
          {
            factor_id: 'x',
            label: 'X',
            indicator_group: 'nutrition',
            source_question_ids: ['q01_animal_iron_frequency'],
            evidence: [],
            education: [],
            follow_up: [],
            notes: [],
          },
        ],
        education: [],
        follow_up: [],
        evidence: [],
        notes: [],
      },
    })
    expect(mapped.result_status).toBe('unavailable')
  })
})