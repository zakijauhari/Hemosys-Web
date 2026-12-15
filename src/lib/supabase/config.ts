export type SupabaseEnv = Record<string, string | undefined>

export interface SupabaseConfig {
  url: string
  key: string
}

function decodeJwtPayload(segment: string): Record<string, unknown> | null {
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

// Kunci rahasia/service-role tidak boleh ada di bundle frontend.
function assertPublicKey(key: string) {
  if (key.startsWith('sb_secret_')) {
    throw new Error('Kunci secret Supabase tidak boleh dipakai di frontend')
  }

  const parts = key.split('.')
  if (parts.length === 3) {
    const payload = decodeJwtPayload(parts[1] ?? '')
    if (payload?.role === 'service_role') {
      throw new Error('Kunci service-role tidak boleh dipakai di frontend')
    }
  }
}

export function resolveSupabaseConfig(env: SupabaseEnv): SupabaseConfig {
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const key = (
    env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    env.VITE_SUPABASE_ANON_KEY ??
    ''
  ).trim()

  if (!url || !key) {
    throw new Error(
      'VITE_SUPABASE_URL dan kunci publik Supabase (publishable/anon) wajib diisi',
    )
  }

  assertPublicKey(key)
  return { url, key }
}
