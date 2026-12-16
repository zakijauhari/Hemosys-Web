import { describe, expect, it } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'
import { onRequestGet } from '../../functions/api/health'

function invoke(): Promise<Response> {
  const context = {
    request: new Request('http://localhost/api/health'),
    env: {
      SUPABASE_URL: 'https://rahasia.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-rahasia',
      TOKENHARBOR_API_KEY: 'token-rahasia',
    } as Env,
    params: {},
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return onRequestGet(context)
}

describe('GET /api/health', () => {
  it('mengembalikan liveness minimal 200', async () => {
    const response = await invoke()
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')

    const body = (await response.json()) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual(['service', 'status', 'time'])
    expect(body.status).toBe('ok')
    expect(body.service).toBe('sirani-api')
    expect(Number.isNaN(Date.parse(String(body.time)))).toBe(false)
  })

  it('tidak membocorkan secret, env, atau detail internal', async () => {
    const response = await invoke()
    const text = await response.text()
    for (const forbidden of [
      'SUPABASE',
      'service-role',
      'rahasia',
      'TOKENHARBOR',
      'token',
      'key',
    ]) {
      expect(text.toLowerCase()).not.toContain(forbidden.toLowerCase())
    }
  })
})