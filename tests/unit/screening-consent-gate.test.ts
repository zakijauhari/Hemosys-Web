import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Env } from '../../functions/api/admin/_lib/types'
import { createScreeningPostHandler } from '../../functions/api/screenings/index'

const ownerId = '00000000-0000-4000-8000-00000000000a'

function makeHandler(consentGranted: boolean) {
  const rpc = vi.fn(async () => ({ data: null, error: null }))
  const client = { rpc } as unknown as SupabaseClient
  const hasHealthConsent = vi.fn(async () => consentGranted)
  const requireUser = vi.fn(async () => ({ client, userId: ownerId }))
  const handler = createScreeningPostHandler({
    requireUser: requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    hasHealthConsent: hasHealthConsent as unknown as typeof import('../../functions/api/account/_lib/consent').hasGrantedHealthConsent,
  })
  return { handler, rpc, hasHealthConsent }
}

async function invoke(
  handler: PagesFunction<Env>,
  body: string,
): Promise<Response> {
  const request = new Request('http://localhost/api/screenings', {
    method: 'POST',
    headers: { Authorization: 'Bearer token', 'content-type': 'application/json' },
    body,
  })
  const context = {
    request,
    env: {} as Env,
    params: {},
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return handler(context)
}

describe('POST /api/screenings consent gate', () => {
  it('menolak 403 dan tidak menyimpan bila persetujuan belum ada', async () => {
    const { handler, rpc } = makeHandler(false)
    const response = await invoke(
      handler,
      JSON.stringify({
        client_request_id: '00000000-0000-4000-8000-0000000000bb',
        answers: [],
        consent: true,
        notice_version: 'apa pun',
      }),
    )
    expect(response.status).toBe(403)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('pemeriksaan consent berjalan sebelum body diproses', async () => {
    const { handler } = makeHandler(false)
    const response = await invoke(handler, '{ body tidak valid')
    expect(response.status).toBe(403)
  })

  it('melanjutkan validasi body setelah consent diberikan', async () => {
    const { handler } = makeHandler(true)
    const response = await invoke(
      handler,
      JSON.stringify({
        client_request_id: '00000000-0000-4000-8000-0000000000bb',
        answers: [],
      }),
    )
    expect(response.status).not.toBe(403)
  })
})