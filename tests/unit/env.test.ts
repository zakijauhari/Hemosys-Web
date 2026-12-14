import { describe, expect, it } from 'vitest'
import { createAdminClient } from '../../functions/api/admin/_lib/supabase'

describe('createAdminClient', () => {
  it('menolak konfigurasi server yang tidak lengkap', () => {
    expect(() =>
      createAdminClient({ SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: '' }),
    ).toThrow(/wajib diisi/)
    expect(() =>
      createAdminClient({
        SUPABASE_URL: 'https://contoh.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: '',
      }),
    ).toThrow(/wajib diisi/)
  })

  // Catatan: pembuatan client nyata tidak diuji di Node 20 karena Realtime
  // membutuhkan WebSocket native (Node 22+) atau paket "ws"; ini batasan
  // lingkungan test, bukan business logic.
})
