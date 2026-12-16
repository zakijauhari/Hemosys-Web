import type { SupabaseClient } from '@supabase/supabase-js'
import { logServerEvent } from '../../_lib/log'
import type { AdminContext, SuperAdminContext } from './authorize'
import { HttpError, requireAdmin, requireSuperAdmin } from './authorize'
import { writeAudit, type AuditEntry } from './audit'
import type { Env } from './types'

export type AuditOperation = Omit<AuditEntry, 'adminUserId'>

export interface AdminGuardDeps {
  requireAdmin: (request: Request, env: Env) => Promise<AdminContext>
  writeAudit: (client: SupabaseClient, entry: AuditEntry) => Promise<void>
}

export interface SuperAdminGuardDeps {
  requireSuperAdmin: (request: Request, env: Env) => Promise<SuperAdminContext>
  writeAudit: (client: SupabaseClient, entry: AuditEntry) => Promise<void>
}

const defaultDeps: AdminGuardDeps = { requireAdmin, writeAudit }
const defaultSuperDeps: SuperAdminGuardDeps = { requireSuperAdmin, writeAudit }

// Fail closed: audit ditulis SEBELUM operasi. Jika audit gagal, tidak ada data
// yang diambil/dikembalikan dan operasi tidak dijalankan.
export async function withAdminAudit(
  request: Request,
  env: Env,
  operation: AuditOperation,
  handler: (context: AdminContext) => Promise<Response>,
  deps: AdminGuardDeps = defaultDeps,
): Promise<Response> {
  try {
    const context = await deps.requireAdmin(request, env)
    await deps.writeAudit(context.client, {
      adminUserId: context.userId,
      ...operation,
    })
    return await handler(context)
  } catch (error) {
    return errorResponse(error)
  }
}

// Sama seperti withAdminAudit, tetapi hanya super_admin yang lolos.
export async function withSuperAdminAudit(
  request: Request,
  env: Env,
  operation: AuditOperation,
  handler: (context: SuperAdminContext) => Promise<Response>,
  deps: SuperAdminGuardDeps = defaultSuperDeps,
): Promise<Response> {
  try {
    const context = await deps.requireSuperAdmin(request, env)
    await deps.writeAudit(context.client, {
      adminUserId: context.userId,
      ...operation,
    })
    return await handler(context)
  } catch (error) {
    return errorResponse(error)
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return json({ error: error.message }, error.status)
  }
  // Hanya tipe error yang dicatat; pesan bisa memuat detail DB/PII.
  logServerEvent('api_error', {
    status: 500,
    errorType: error instanceof Error ? error.name : typeof error,
  })
  // Jangan bocorkan detail internal.
  return json({ error: 'Permintaan gagal diproses' }, 500)
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      // `_headers` hanya mengatur aset statis; response Functions perlu
      // menetapkan sendiri header keamanan yang relevan untuk JSON.
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  })
}
