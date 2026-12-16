import type { PagesFunction } from '@cloudflare/workers-types'
import { enforceRateLimit } from '../_lib/rate-limit'
import { requireUser } from '../account/_lib/auth'
import { readJsonObject } from '../account/_lib/validation'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import {
  isRecord,
  publicSchedule,
  readActiveSchedule,
  readDate,
  readDay,
  readInstructions,
  readTime,
  TTD_SCHEDULE_COLUMNS,
  type TtdScheduleRow,
} from './_lib'

const ALLOWED_KEYS = new Set([
  'start_date',
  'preferred_day',
  'preferred_time',
  'instructions',
])

// PUT /api/ttd/schedule — membuat atau mengubah jadwal aktif milik sendiri.
export const onRequestPut: PagesFunction<Env> = async (context) => {
  try {
    const { client, userId } = await requireUser(context.request, context.env)
    await enforceRateLimit(context.env, 'ttd_write', userId)
    const body = await readJsonObject(context.request)
    if (!isRecord(body)) throw new HttpError(400, 'Payload tidak valid')
    for (const key of Object.keys(body)) {
      if (!ALLOWED_KEYS.has(key)) {
        throw new HttpError(400, 'Field tidak dikenal dalam payload')
      }
    }

    const values = {
      start_date: readDate(body.start_date, 'Tanggal mulai'),
      preferred_day: readDay(body.preferred_day),
      preferred_time: readTime(body.preferred_time),
      instructions: readInstructions(body.instructions),
      active: true,
    }

    const existing = await readActiveSchedule(client, userId)
    if (existing) {
      const { data, error } = await client
        .from('ttd_schedules')
        .update(values)
        .eq('id', existing.id)
        .eq('user_id', userId)
        .select(TTD_SCHEDULE_COLUMNS)
        .single()
      if (error || !data) throw new HttpError(500, 'Gagal menyimpan jadwal TTD')
      return json({ schedule: publicSchedule(data as TtdScheduleRow) })
    }

    const { data, error } = await client
      .from('ttd_schedules')
      .insert({ ...values, user_id: userId })
      .select(TTD_SCHEDULE_COLUMNS)
      .single()
    if (error || !data) throw new HttpError(500, 'Gagal menyimpan jadwal TTD')
    return json({ schedule: publicSchedule(data as TtdScheduleRow) }, 201)
  } catch (error) {
    return errorResponse(error)
  }
}