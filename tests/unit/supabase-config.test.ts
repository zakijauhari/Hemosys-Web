import { describe, expect, it } from 'vitest'
import { resolveSupabaseConfig } from '../../src/lib/supabase/config'

function jwt(payload: Record<string, unknown>): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`
}

describe('resolveSupabaseConfig', () => {
  it('mengutamakan publishable key dibanding anon key', () => {
    const config = resolveSupabaseConfig({
      VITE_SUPABASE_URL: 'https://contoh.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_uji',
      VITE_SUPABASE_ANON_KEY: 'anon-lama',
    })

    expect(config).toEqual({
      url: 'https://contoh.supabase.co',
      key: 'sb_publishable_uji',
    })
  })

  it('memakai anon key sebagai fallback', () => {
    const config = resolveSupabaseConfig({
      VITE_SUPABASE_URL: 'https://contoh.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-lama',
    })

    expect(config.key).toBe('anon-lama')
  })

  it('menolak konfigurasi yang kosong', () => {
    expect(() => resolveSupabaseConfig({})).toThrow(/wajib diisi/)
    expect(() =>
      resolveSupabaseConfig({ VITE_SUPABASE_URL: 'https://contoh.supabase.co' }),
    ).toThrow(/wajib diisi/)
  })

  it('menolak kunci bertipe secret', () => {
    expect(() =>
      resolveSupabaseConfig({
        VITE_SUPABASE_URL: 'https://contoh.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_rahasia',
      }),
    ).toThrow(/secret/i)
  })

  it('menolak JWT service_role', () => {
    expect(() =>
      resolveSupabaseConfig({
        VITE_SUPABASE_URL: 'https://contoh.supabase.co',
        VITE_SUPABASE_ANON_KEY: jwt({ role: 'service_role' }),
      }),
    ).toThrow(/service-role/i)
  })

  it('menerima JWT anon lama', () => {
    const config = resolveSupabaseConfig({
      VITE_SUPABASE_URL: 'https://contoh.supabase.co',
      VITE_SUPABASE_ANON_KEY: jwt({ role: 'anon' }),
    })

    expect(config.url).toBe('https://contoh.supabase.co')
  })
})
