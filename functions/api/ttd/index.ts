import type { PagesFunction } from '@cloudflare/workers-types'
import { requireUser } from '../account/_lib/auth'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import {
  publicLog,
  publicSchedule,
  readActiveSchedule,
  TTD_LOG_COLUMNS,
  type TtdLogRow,
} from './_lib'

// GET /api/ttd — jadwal aktif dan riwayat checklist milik sendiri.
export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const { client, userId } = await requireUser(context.request, context.env)
    const schedule = await readActiveSchedule(client, userId)

    const { data: logs, error } = await client
      .from('ttd_logs')
      .select(TTD_LOG_COLUMNS)
      .eq('user_id', userId)
      .order('logged_date', { ascending: false })
      .limit(200)
    if (error) throw new HttpError(500, 'Gagal membaca riwayat TTD')

    return json({
      schedule: schedule ? publicSchedule(schedule) : null,
      logs: ((logs ?? []) as TtdLogRow[]).map(publicLog),
    })
  } catch (error) {
    return errorResponse(error)
  }
}