import type { PagesFunction } from '@cloudflare/workers-types'
import { enforceRateLimit } from '../_lib/rate-limit'
import { requireUser } from '../account/_lib/auth'
import { readJsonObject } from '../account/_lib/validation'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import {
  isRecord,
  publicLog,
  readActiveSchedule,
  readDate,
  readScheduledLogDate,
  TTD_LOG_COLUMNS,
  type TtdLogRow,
} from './_lib'

const ALLOWED_KEYS = new Set(['logged_date'])

export interface TtdLogsHandlerDeps {
  requireUser?: typeof requireUser
  now?: () => Date
}

// POST /api/ttd/logs — idempotent menandai satu tanggal sebagai sudah diminum.
// Tanggal harus hari ini/lampau (WIB), pada jadwal aktif, dan hari konsumsi.
export function createLogsHandler(
  deps: TtdLogsHandlerDeps = {},
): PagesFunction<Env> {
  const requireUserFn = deps.requireUser ?? requireUser
  const now = deps.now ?? (() => new Date())

  return async (context) => {
    try {
      const { client, userId } = await requireUserFn(
        context.request,
        context.env,
      )
      await enforceRateLimit(context.env, 'ttd_write', userId)
      const body = await readJsonObject(context.request)
      if (!isRecord(body)) throw new HttpError(400, 'Payload tidak valid')
      for (const key of Object.keys(body)) {
        if (!ALLOWED_KEYS.has(key)) {
          throw new HttpError(400, 'Field tidak dikenal dalam payload')
        }
      }

      const schedule = await readActiveSchedule(client, userId)
      if (!schedule) throw new HttpError(400, 'Jadwal TTD belum diatur')
      const loggedDate = readScheduledLogDate(body.logged_date, schedule, now())

      const { data, error } = await client
        .from('ttd_logs')
        .upsert(
          {
            user_id: userId,
            schedule_id: schedule.id,
            logged_date: loggedDate,
            status: 'taken',
          },
          { onConflict: 'user_id,logged_date' },
        )
        .select(TTD_LOG_COLUMNS)
        .single()
      if (error || !data) throw new HttpError(500, 'Gagal menyimpan checklist TTD')

      return json({ log: publicLog(data as TtdLogRow) }, 201)
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export const onRequestPost = createLogsHandler()

// DELETE /api/ttd/logs?date=YYYY-MM-DD — membatalkan tanda konsumsi.
export const onRequestDelete: PagesFunction<Env> = async (context) => {
  try {
    const { client, userId } = await requireUser(context.request, context.env)
    await enforceRateLimit(context.env, 'ttd_write', userId)
    const url = new URL(context.request.url)
    const date = readDate(url.searchParams.get('date'), 'Tanggal konsumsi')

    const { error } = await client
      .from('ttd_logs')
      .delete()
      .eq('user_id', userId)
      .eq('logged_date', date)
    if (error) throw new HttpError(500, 'Gagal membatalkan checklist TTD')

    return json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
