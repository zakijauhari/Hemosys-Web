import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Env } from '../../functions/api/admin/_lib/types'
import { createConsentHandlers } from '../../functions/api/account/consent'

const ownerId = '00000000-0000-4000-8000-00000000000a'
const notice = {
  version: 'sirani-privacy-2026-12-draft',
  title: 'Kebijakan Privasi SIRANI (draft)',
  content_url: '/privacy',
  effective_from: '2026-12-01T00:00:00Z',
}

function fakeClient(options: {
  notice?: typeof notice | null
  ageBand?: string | null
  records?: Record<string, unknown>[]
}) {
  const records = [...(options.records ?? [])]
  const inserted: Record<string, unknown>[] = []

  function builder(table: string) {
    const api: Record<string, unknown> = {}
    api.select = () => api
    api.eq = () => api
    api.order = () => api
    api.limit = () => api
    api.maybeSingle = async () => {
      if (table === 'consent_notices') {
        return {
          data: options.notice === undefined ? notice : options.notice,
          error: null,
        }
      }
      if (table === 'profile_age_bands') {
        return {
          data:
            options.ageBand === undefined
              ? { age_band: '16_17' }
              : options.ageBand === null
                ? null
                : { age_band: options.ageBand },
          error: null,
        }
      }
      return { data: null, error: null }
    }
    api.insert = (rows: Record<string, unknown> | Record<string, unknown>[]) => {
      const list = Array.isArray(rows) ? rows : [rows]
      inserted.push(...list)
      for (const row of list) {
        records.push({
          ...row,
          status: (row.status as string) ?? 'granted',
          decided_at: '2026-12-05T00:00:00Z',
        })
      }
      return { error: null }
    }
    api.then = (
      resolve: (value: unknown) => unknown,
      reject?: (error: unknown) => unknown,
    ) => {
      const result =
        table === 'consent_records'
          ? { data: records, error: null }
          : { data: null, error: null }
      return Promise.resolve(result).then(resolve, reject)
    }
    return api
  }

  const client = { from: (table: string) => builder(table) }
  return { client: client as unknown as SupabaseClient, inserted, records }
}

function makeHandler(options: Parameters<typeof fakeClient>[0]) {
  const { client, inserted, records } = fakeClient(options)
  const requireUser = vi.fn(async () => ({ client, userId: ownerId }))
  const handlers = createConsentHandlers({
    requireUser: requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
  })
  return { ...handlers, inserted, records }
}

async function invoke(
  handler: PagesFunction<Env>,
  init: RequestInit = {},
  env: Env = {} as Env,
): Promise<Response> {
  const request = new Request('http://localhost/api/account/consent', {
    headers: { Authorization: 'Bearer token', 'content-type': 'application/json' },
    ...init,
  })
  const context = {
    request,
    env,
    params: {},
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return handler(context)
}

describe('GET /api/account/consent', () => {
  it('mengembalikan status belum setuju untuk pengguna baru', async () => {
    const { onRequestGet } = makeHandler({ records: [] })
    const response = await invoke(onRequestGet)
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.can_use_health_data).toBe(false)
    expect(body.notice).toMatchObject({ version: notice.version })
  })
})

describe('POST /api/account/consent', () => {
  it('mencatat persetujuan dengan field yang ditentukan server', async () => {
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: true,
      }),
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.can_use_health_data).toBe(true)
    expect(inserted.map((row) => row.purpose)).toEqual([
      'service',
      'health_data',
    ])
    for (const row of inserted) {
      expect(row.user_id).toBe(ownerId)
      expect(row.actor_type).toBe('self')
      expect(row.consent_method).toBe('digital')
      expect(row.notice_version).toBe(notice.version)
    }
  })

  it('tetap memproses consent normal saat Service Binding mengizinkan', async () => {
    const fetch = vi.fn(async (input: RequestInfo | URL) => {
      const request = input instanceof Request ? input : new Request(input)
      const body = (await request.json()) as { category: string }
      expect(['auth', 'consent']).toContain(body.category)
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    })
    const env = {
      SUPABASE_URL: 'https://contoh.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'uji',
      RATE_LIMIT_ENFORCEMENT: 'required',
      RATE_LIMIT_SERVICE: { fetch },
    } as Env
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(
      onRequestPost,
      {
        method: 'POST',
        body: JSON.stringify({
          notice_version: notice.version,
          service: true,
          health_data: true,
        }),
      },
      env,
    )
    expect(response.status).toBe(200)
    expect(inserted.map((row) => row.purpose)).toEqual([
      'service',
      'health_data',
    ])
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('menolak field yang memalsukan aktor atau pemilik', async () => {
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: true,
        actor_type: 'guardian',
        user_id: 'orang-lain',
      }),
    })
    expect(response.status).toBe(400)
    expect(inserted).toHaveLength(0)
  })

  it('menolak bila salah satu persetujuan wajib tidak dicentang', async () => {
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: false,
      }),
    })
    expect(response.status).toBe(400)
    expect(inserted).toHaveLength(0)
  })

  it('menolak versi notis yang sudah berubah', async () => {
    const { onRequestPost } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: 'versi-lama',
        service: true,
        health_data: true,
      }),
    })
    expect(response.status).toBe(409)
  })

  it('menolak tanpa kelompok usia agar tidak menebak usia', async () => {
    const { onRequestPost, inserted } = makeHandler({ ageBand: null })
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: true,
      }),
    })
    expect(response.status).toBe(400)
    expect(inserted).toHaveLength(0)
  })

  it('mencatat persetujuan AI opsional bila diminta, tanpa memblokir skrining', async () => {
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: true,
        ai_explanation: true,
      }),
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.can_use_health_data).toBe(true)
    expect(inserted.map((row) => `${row.purpose}:${row.status}`)).toEqual([
      'service:granted',
      'health_data:granted',
      'ai_explanation:granted',
    ])
  })

  it('tidak mencatat purpose AI bila field tidak dikirim', async () => {
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: true,
      }),
    })
    expect(response.status).toBe(200)
    expect(inserted.map((row) => row.purpose)).toEqual([
      'service',
      'health_data',
    ])
  })

  it('mencatat penarikan persetujuan AI sebagai withdrawn', async () => {
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: true,
        ai_explanation: false,
      }),
    })
    expect(response.status).toBe(200)
    const aiRow = inserted.find((row) => row.purpose === 'ai_explanation')
    expect(aiRow?.status).toBe('withdrawn')
  })

  it('menolak nilai ai_explanation yang bukan boolean', async () => {
    const { onRequestPost, inserted } = makeHandler({})
    const response = await invoke(onRequestPost, {
      method: 'POST',
      body: JSON.stringify({
        notice_version: notice.version,
        service: true,
        health_data: true,
        ai_explanation: 'ya',
      }),
    })
    expect(response.status).toBe(400)
    expect(inserted).toHaveLength(0)
  })
})