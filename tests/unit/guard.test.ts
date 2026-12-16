import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { HttpError } from '../../functions/api/admin/_lib/authorize'
import {
  errorResponse,
  withAdminAudit,
  withSuperAdminAudit,
  type AdminGuardDeps,
  type SuperAdminGuardDeps,
} from '../../functions/api/admin/_lib/guard'
import type { Env } from '../../functions/api/admin/_lib/types'

const env: Env = {
  SUPABASE_URL: 'https://contoh.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'uji',
}

const operation = {
  action: 'view_screening_detail',
  resourceType: 'screening_session',
  resourceId: 'sesi-1',
}

let logSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('errorResponse', () => {
  it('500 mencatat tipe error tanpa pesan atau PII', async () => {
    const response = errorResponse(
      new Error('koneksi database internal untuk uji@contoh.test'),
    )

    expect(response.status).toBe(500)
    const payload = JSON.parse(String(logSpy.mock.calls.at(-1)?.[0])) as Record<
      string,
      unknown
    >
    expect(payload.event).toBe('api_error')
    expect(payload.status).toBe(500)
    expect(payload.errorType).toBe('Error')
    const serialized = JSON.stringify(payload)
    expect(serialized).not.toContain('uji@contoh.test')
    expect(serialized).not.toContain('koneksi database')
  })

  it('HttpError tidak dicatat sebagai kegagalan internal', () => {
    const response = errorResponse(new HttpError(403, 'Akses ditolak'))
    expect(response.status).toBe(403)
    expect(logSpy).not.toHaveBeenCalled()
  })
})

function adminContext() {
  return {
    client: {} as SupabaseClient,
    userId: 'user-c',
    role: 'admin' as const,
  }
}

function request(): Request {
  return new Request('https://sirani.test/api/admin/respondents', {
    headers: { Authorization: 'Bearer token' },
  })
}

describe('withAdminAudit', () => {
  it('FAIL CLOSED: audit gagal => 500 dan handler tidak dieksekusi', async () => {
    const handler = vi.fn(async () => new Response('rahasia'))
    const deps: AdminGuardDeps = {
      requireAdmin: vi.fn(async () => adminContext()),
      writeAudit: vi.fn(async () => {
        throw new Error('audit db down')
      }),
    }

    const response = await withAdminAudit(request(), env, operation, handler, deps)
    const body = (await response.json()) as { error: string }

    expect(response.status).toBe(500)
    expect(handler).not.toHaveBeenCalled()
    expect(body.error).toBe('Permintaan gagal diproses')
  })

  it('otorisasi gagal => tidak ada audit dan tidak ada data', async () => {
    const handler = vi.fn(async () => new Response('rahasia'))
    const writeAudit = vi.fn(async () => undefined)
    const deps: AdminGuardDeps = {
      requireAdmin: vi.fn(async () => {
        throw new HttpError(403, 'Akses ditolak')
      }),
      writeAudit,
    }

    const response = await withAdminAudit(request(), env, operation, handler, deps)
    expect(response.status).toBe(403)
    expect(writeAudit).not.toHaveBeenCalled()
    expect(handler).not.toHaveBeenCalled()
  })

  it('urutan: otorisasi -> audit -> handler', async () => {
    const order: string[] = []
    const context = adminContext()
    const deps: AdminGuardDeps = {
      requireAdmin: vi.fn(async () => {
        order.push('auth')
        return context
      }),
      writeAudit: vi.fn(async (_client, entry) => {
        order.push('audit')
        expect(entry.adminUserId).toBe('user-c')
        expect(entry.action).toBe('view_screening_detail')
        expect(entry.resourceId).toBe('sesi-1')
      }),
    }
    const handler = vi.fn(async (passed: typeof context) => {
      order.push('handler')
      expect(passed).toBe(context)
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    })

    const response = await withAdminAudit(request(), env, operation, handler, deps)
    expect(response.status).toBe(200)
    expect(order).toEqual(['auth', 'audit', 'handler'])
  })

  it('error internal handler tidak membocorkan detail', async () => {
    const deps: AdminGuardDeps = {
      requireAdmin: vi.fn(async () => adminContext()),
      writeAudit: vi.fn(async () => undefined),
    }
    const handler = vi.fn(async () => {
      throw new Error('koneksi database internal: host rahasia')
    })

    const response = await withAdminAudit(request(), env, operation, handler, deps)
    const body = (await response.json()) as { error: string }
    expect(response.status).toBe(500)
    expect(body.error).not.toContain('rahasia')
  })
})

describe('withSuperAdminAudit', () => {
  function superContext() {
    return {
      client: {} as SupabaseClient,
      userId: 'user-d',
      role: 'super_admin' as const,
    }
  }

  it('admin biasa ditolak: tanpa audit, handler tidak jalan', async () => {
    const writeAudit = vi.fn(async () => undefined)
    const handler = vi.fn(async () => new Response('rahasia'))
    const deps: SuperAdminGuardDeps = {
      requireSuperAdmin: vi.fn(async () => {
        throw new HttpError(403, 'Hanya super_admin yang diizinkan')
      }),
      writeAudit,
    }

    const response = await withSuperAdminAudit(request(), env, operation, handler, deps)
    expect(response.status).toBe(403)
    expect(writeAudit).not.toHaveBeenCalled()
    expect(handler).not.toHaveBeenCalled()
  })

  it('audit gagal => operasi tidak dilanjutkan', async () => {
    const handler = vi.fn(async () => new Response('ok'))
    const deps: SuperAdminGuardDeps = {
      requireSuperAdmin: vi.fn(async () => superContext()),
      writeAudit: vi.fn(async () => {
        throw new Error('audit db down')
      }),
    }

    const response = await withSuperAdminAudit(request(), env, operation, handler, deps)
    expect(response.status).toBe(500)
    expect(handler).not.toHaveBeenCalled()
  })

  it('urutan: otorisasi -> audit -> handler', async () => {
    const order: string[] = []
    const context = superContext()
    const deps: SuperAdminGuardDeps = {
      requireSuperAdmin: vi.fn(async () => {
        order.push('auth')
        return context
      }),
      writeAudit: vi.fn(async (_client, entry) => {
        order.push('audit')
        expect(entry.adminUserId).toBe('user-d')
      }),
    }
    const handler = vi.fn(async () => {
      order.push('handler')
      return new Response(JSON.stringify({ ok: true }))
    })

    const response = await withSuperAdminAudit(request(), env, operation, handler, deps)
    expect(response.status).toBe(200)
    expect(order).toEqual(['auth', 'audit', 'handler'])
  })
})
