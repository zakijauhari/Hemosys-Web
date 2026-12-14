import type { PagesFunction } from '@cloudflare/workers-types'
import { json } from './admin/_lib/guard'
import type { Env } from './admin/_lib/types'

// Catch-all API: tanpa ini Pages menyajikan index.html (200) untuk path API
// yang tidak dikenal, menyesatkan klien. Rute yang cocok tetap menang.
export const onRequest: PagesFunction<Env> = async () =>
  json({ error: 'Endpoint tidak ditemukan' }, 404)
