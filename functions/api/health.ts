import type { PagesFunction } from '@cloudflare/workers-types'
import { json } from './admin/_lib/guard'
import type { Env } from './admin/_lib/types'

// Liveness probe untuk monitoring eksternal. Tidak menyentuh database,
// autentikasi, atau environment; tidak memuat versi/commit/secret.
// Untuk readiness (DB/Auth) gunakan dashboard provider, bukan endpoint publik.
export const onRequestGet: PagesFunction<Env> = async () =>
  json({
    status: 'ok',
    service: 'sirani-api',
    time: new Date().toISOString(),
  })