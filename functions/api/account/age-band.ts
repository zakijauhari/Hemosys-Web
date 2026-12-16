import type { PagesFunction } from '@cloudflare/workers-types'
import { clientIp, enforceRateLimit } from '../_lib/rate-limit'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import { requireUser } from './_lib/auth'
import { isAgeBand, readJsonObject } from './_lib/validation'

// GET /api/account/age-band
// Kelompok usia adalah deklarasi mandiri, bukan verifikasi identitas.
export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    await enforceRateLimit(context.env, 'auth', clientIp(context.request))
    const { client, userId } = await requireUser(context.request, context.env)
    const { data, error } = await client
      .from('profile_age_bands')
      .select('age_band, declared_at')
      .eq('user_id', userId)
      .maybeSingle()
    if (error) throw new HttpError(500, 'Gagal membaca age band')
    return json({
      age_band: data?.age_band ?? null,
      declared_at: data?.declared_at ?? null,
    })
  } catch (error) {
    return errorResponse(error)
  }
}

// PUT /api/account/age-band — tulis hanya lewat backend (service role).
export const onRequestPut: PagesFunction<Env> = async (context) => {
  try {
    await enforceRateLimit(context.env, 'auth', clientIp(context.request))
    const { client, userId } = await requireUser(context.request, context.env)
    const body = await readJsonObject(context.request)
    if (!isAgeBand(body.age_band)) {
      throw new HttpError(400, 'age_band tidak valid')
    }

    const { data, error } = await client
      .from('profile_age_bands')
      .upsert(
        { user_id: userId, age_band: body.age_band },
        { onConflict: 'user_id' },
      )
      .select('age_band, declared_at')
      .single()
    if (error) throw new HttpError(500, 'Gagal menyimpan age band')

    return json({ age_band: data.age_band, declared_at: data.declared_at })
  } catch (error) {
    return errorResponse(error)
  }
}
