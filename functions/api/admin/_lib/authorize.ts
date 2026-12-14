import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from './supabase'
import type { Env } from './types'

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export interface AdminContext {
  client: SupabaseClient
  userId: string
  role: 'admin' | 'super_admin'
}

// Verifikasi JWT + role untuk setiap request admin. Client memakai service role,
// jadi RLS tidak menyaring; otorisasi ini adalah gerbang satu-satunya.
export async function requireAdmin(
  request: Request,
  env: Env,
  makeClient: (env: Env) => SupabaseClient = createAdminClient,
): Promise<AdminContext> {
  const authorization = request.headers.get('Authorization') ?? ''
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice(7).trim()
    : ''
  if (!token) throw new HttpError(401, 'Token autentikasi diperlukan')

  const client = makeClient(env)
  const { data: userData, error: userError } = await client.auth.getUser(token)
  if (userError || !userData.user) throw new HttpError(401, 'Token tidak valid')

  const { data: rows, error: roleError } = await client
    .from('user_roles')
    .select('role')
    .eq('user_id', userData.user.id)
    .in('role', ['admin', 'super_admin'])
    .limit(1)
  if (roleError) throw new HttpError(500, 'Gagal memverifikasi role')

  const role = rows?.[0]?.role
  if (role !== 'admin' && role !== 'super_admin') {
    throw new HttpError(403, 'Akses ditolak')
  }
  return { client, userId: userData.user.id, role }
}

export interface SuperAdminContext extends AdminContext {
  role: 'super_admin'
}

// Aksi destruktif (persetujuan/penolakan penghapusan akun) hanya super_admin.
export async function requireSuperAdmin(
  request: Request,
  env: Env,
  makeClient: (env: Env) => SupabaseClient = createAdminClient,
): Promise<SuperAdminContext> {
  const context = await requireAdmin(request, env, makeClient)
  if (context.role !== 'super_admin') {
    throw new HttpError(403, 'Hanya super_admin yang diizinkan')
  }
  return { ...context, role: 'super_admin' }
}
