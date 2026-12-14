import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '../../admin/_lib/supabase'
import { HttpError } from '../../admin/_lib/authorize'
import type { Env } from '../../admin/_lib/types'

// Reautentikasi dianggap segar maksimal 10 menit. Nilai ini hanya untuk aksi
// destruktif (pengajuan penghapusan akun), bukan untuk semua request.
export const MAX_REAUTH_AGE_SECONDS = 600

export interface UserContext {
  client: SupabaseClient
  userId: string
}

export function bearerToken(request: Request): string {
  const authorization = request.headers.get('Authorization') ?? ''
  return authorization.startsWith('Bearer ')
    ? authorization.slice(7).trim()
    : ''
}

export async function requireUser(
  request: Request,
  env: Env,
  makeClient: (env: Env) => SupabaseClient = createAdminClient,
): Promise<UserContext> {
  const token = bearerToken(request)
  if (!token) throw new HttpError(401, 'Token autentikasi diperlukan')

  const client = makeClient(env)
  const { data, error } = await client.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Token tidak valid')

  return { client, userId: data.user.id }
}

export function parseJwtPayload(token: string): Record<string, unknown> | null {
  const segment = token.split('.')[1]
  if (!segment) return null
  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const parsed: unknown = JSON.parse(atob(padded))
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

// Supabase menandai waktu autentikasi lewat klaim `auth_time` (bila ada) atau
// timestamp pada `amr` (Authentication Methods References). `iat` saja tidak
// cukup karena refresh token juga memperbarui iat tanpa autentikasi ulang.
export function getAuthenticationTime(
  payload: Record<string, unknown> | null,
): number | null {
  if (!payload) return null

  if (typeof payload.auth_time === 'number' && Number.isFinite(payload.auth_time)) {
    return payload.auth_time
  }

  if (Array.isArray(payload.amr)) {
    const timestamps = payload.amr.flatMap((entry) => {
      if (!entry || typeof entry !== 'object') return []
      const timestamp = (entry as Record<string, unknown>).timestamp
      return typeof timestamp === 'number' && Number.isFinite(timestamp)
        ? [timestamp]
        : []
    })
    if (timestamps.length > 0) return Math.max(...timestamps)
  }

  return null
}

export function assertFreshAuthentication(
  token: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): void {
  const authenticatedAt = getAuthenticationTime(parseJwtPayload(token))
  if (authenticatedAt === null) {
    throw new HttpError(403, 'Reautentikasi diperlukan sebelum mengajukan penghapusan akun')
  }
  if (nowSeconds - authenticatedAt > MAX_REAUTH_AGE_SECONDS) {
    throw new HttpError(403, 'Autentikasi sudah lama; lakukan reautentikasi')
  }
}
