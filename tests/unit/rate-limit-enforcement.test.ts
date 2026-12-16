import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Env } from '../../functions/api/admin/_lib/types'
import { createConsentHandlers } from '../../functions/api/account/consent'
import { createScreeningPostHandler } from '../../functions/api/screenings/index'
import { createExplanationHandler } from '../../functions/api/screenings/[id]/explanation'

const ownerId = '00000000-0000-4000-8000-00000000000a'
const sessionId = '00000000-0000-4000-8000-0000000000aa'

function deniedEnv(bindingName: keyof Env): Env {
  return {
    SUPABASE_URL: 'https://contoh.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'uji',
    [bindingName]: { limit: async () => ({ success: false }) },
  } as Env
}

function invoke(
  handler: PagesFunction<Env>,
  path: string,
  env: Env,
  init: RequestInit = {},
): Promise<Response> {
  const request = new Request(`http://localhost${path}`, {
    headers: {
      Authorization: 'Bearer token',
      'content-type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7',
    },
    ...init,
  })
  const context = {
    request,
    env,
    params: { id: sessionId },
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return handler(context)
}

describe('rate limit pada endpoint sensitif', () => {
  it('screening POST 429 sebelum consent/RPC saat limit tercapai', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: null }))
    const hasHealthConsent = vi.fn(async () => true)
    const handler = createScreeningPostHandler({
      requireUser: (async () => ({
        client: { rpc } as unknown as SupabaseClient,
        userId: ownerId,
      })) as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
      hasHealthConsent:
        hasHealthConsent as unknown as typeof import('../../functions/api/account/_lib/consent').hasGrantedHealthConsent,
    })

    const response = await invoke(
      handler,
      '/api/screenings',
      deniedEnv('RATE_LIMIT_SCREENING'),
      { method: 'POST', body: JSON.stringify({ client_request_id: sessionId }) },
    )

    expect(response.status).toBe(429)
    expect(hasHealthConsent).not.toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('consent POST 429 tanpa menulis consent saat limit tercapai', async () => {
    const insert = vi.fn(() => ({ error: null }))
    const client = {
      from: () => ({ insert }),
    } as unknown as SupabaseClient
    const handler = createConsentHandlers({
      requireUser: (async () => ({ client, userId: ownerId })) as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    })

    const response = await invoke(
      handler.onRequestPost,
      '/api/account/consent',
      deniedEnv('RATE_LIMIT_CONSENT'),
      { method: 'POST', body: JSON.stringify({}) },
    )

    expect(response.status).toBe(429)
    expect(insert).not.toHaveBeenCalled()
  })

  it('explanation POST 429 sebelum membaca sesi saat limit tercapai', async () => {
    const from = vi.fn()
    const client = { from } as unknown as SupabaseClient
    const createOrchestrator = vi.fn()
    const handler = createExplanationHandler({
      requireUser: (async () => ({ client, userId: ownerId })) as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
      createOrchestrator:
        createOrchestrator as unknown as typeof import('../../functions/api/ai/_lib/orchestrator').createExplanationOrchestrator,
      privacyGate: () => false,
    })

    const response = await invoke(
      handler,
      `/api/screenings/${sessionId}/explanation`,
      deniedEnv('RATE_LIMIT_AI'),
      { method: 'POST' },
    )

    expect(response.status).toBe(429)
    expect(from).not.toHaveBeenCalled()
    expect(createOrchestrator).not.toHaveBeenCalled()
  })

  it('mode wajib: screening 503 bila limiter tidak tersedia (tidak diam-diam lolos)', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: null }))
    const hasHealthConsent = vi.fn(async () => true)
    const handler = createScreeningPostHandler({
      requireUser: (async () => ({
        client: { rpc } as unknown as SupabaseClient,
        userId: ownerId,
      })) as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
      hasHealthConsent:
        hasHealthConsent as unknown as typeof import('../../functions/api/account/_lib/consent').hasGrantedHealthConsent,
    })

    const response = await invoke(handler, '/api/screenings', {
      SUPABASE_URL: 'https://contoh.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'uji',
      RATE_LIMIT_ENFORCEMENT: 'required',
    }, { method: 'POST', body: JSON.stringify({ client_request_id: sessionId }) })

    expect(response.status).toBe(503)
    expect(hasHealthConsent).not.toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('mode wajib: consent 503 bila limiter tidak tersedia', async () => {
    const insert = vi.fn(() => ({ error: null }))
    const client = { from: () => ({ insert }) } as unknown as SupabaseClient
    const handler = createConsentHandlers({
      requireUser: (async () => ({ client, userId: ownerId })) as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    })

    const response = await invoke(
      handler.onRequestPost,
      '/api/account/consent',
      {
        SUPABASE_URL: 'https://contoh.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'uji',
        RATE_LIMIT_ENFORCEMENT: 'required',
      },
      { method: 'POST', body: JSON.stringify({}) },
    )

    expect(response.status).toBe(503)
    expect(insert).not.toHaveBeenCalled()
  })

  it('mode wajib: explanation 503 bila limiter tidak tersedia', async () => {
    const from = vi.fn()
    const createOrchestrator = vi.fn()
    const handler = createExplanationHandler({
      requireUser: (async () => ({
        client: { from } as unknown as SupabaseClient,
        userId: ownerId,
      })) as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
      createOrchestrator:
        createOrchestrator as unknown as typeof import('../../functions/api/ai/_lib/orchestrator').createExplanationOrchestrator,
      privacyGate: () => false,
    })

    const response = await invoke(
      handler,
      `/api/screenings/${sessionId}/explanation`,
      {
        SUPABASE_URL: 'https://contoh.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'uji',
        RATE_LIMIT_ENFORCEMENT: 'required',
      },
      { method: 'POST' },
    )

    expect(response.status).toBe(503)
    expect(from).not.toHaveBeenCalled()
    expect(createOrchestrator).not.toHaveBeenCalled()
  })

  it('tidak menerapkan limit ke endpoint saat binding tidak tersedia', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: null }))
    const hasHealthConsent = vi.fn(async () => false)
    const handler = createScreeningPostHandler({
      requireUser: (async () => ({
        client: { rpc } as unknown as SupabaseClient,
        userId: ownerId,
      })) as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
      hasHealthConsent:
        hasHealthConsent as unknown as typeof import('../../functions/api/account/_lib/consent').hasGrantedHealthConsent,
    })

    const env: Env = {
      SUPABASE_URL: 'https://contoh.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'uji',
    }
    const response = await invoke(handler, '/api/screenings', env, {
      method: 'POST',
      body: JSON.stringify({ client_request_id: sessionId }),
    })

    // Fail open: lanjut ke pemeriksaan consent (403 karena consent false).
    expect(response.status).toBe(403)
    expect(hasHealthConsent).toHaveBeenCalledTimes(1)
    expect(rpc).not.toHaveBeenCalled()
  })
})