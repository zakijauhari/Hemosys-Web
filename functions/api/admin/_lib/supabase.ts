import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Env } from './types'

export function createAdminClient(env: Env): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      'Konfigurasi server Supabase belum lengkap: SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi',
    )
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
