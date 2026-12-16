import type { SupabaseClient } from '@supabase/supabase-js'
import { jakartaToday } from '../../../src/features/ttd/dates'
import { HttpError } from '../admin/_lib/authorize'

export const TTD_SCHEDULE_COLUMNS =
  'id, user_id, start_date, preferred_day, preferred_time, instructions, active, created_at, updated_at'
export const TTD_LOG_COLUMNS =
  'id, user_id, schedule_id, logged_date, status, note, created_at'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export interface TtdScheduleRow {
  id: string
  user_id: string
  start_date: string
  preferred_day: number
  preferred_time: string | null
  instructions: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export interface TtdLogRow {
  id: string
  user_id: string
  schedule_id: string | null
  logged_date: string
  status: 'taken' | 'skipped'
  note: string | null
  created_at: string
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function todayIso(now: Date = new Date()): string {
  return jakartaToday(now)
}

export function readDate(value: unknown, field: string): string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    throw new HttpError(400, `${field} tidak valid`)
  }
  const parsed = new Date(`${value}T00:00:00Z`)
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new HttpError(400, `${field} tidak valid`)
  }
  return value
}

export function readPastOrTodayDate(
  value: unknown,
  field: string,
  now: Date = new Date(),
): string {
  const date = readDate(value, field)
  if (date > todayIso(now)) {
    throw new HttpError(400, 'Tanggal mendatang tidak dapat dicatat')
  }
  return date
}

// Tanggal konsumsi harus hari ini/lampau (WIB), pada/atau setelah start_date,
// dan tepat pada hari jadwal. Dipakai backend agar konsisten dengan frontend.
export function readScheduledLogDate(
  value: unknown,
  schedule: TtdScheduleRow,
  now: Date = new Date(),
): string {
  const date = readPastOrTodayDate(value, 'Tanggal konsumsi', now)
  if (date < schedule.start_date) {
    throw new HttpError(400, 'Tanggal konsumsi sebelum jadwal dimulai')
  }
  if (new Date(`${date}T00:00:00Z`).getUTCDay() !== schedule.preferred_day) {
    throw new HttpError(400, 'Tanggal konsumsi bukan hari jadwal')
  }
  return date
}

export function readDay(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > 6) {
    throw new HttpError(400, 'Hari konsumsi tidak valid')
  }
  return value as number
}

export function readTime(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || !TIME_PATTERN.test(value)) {
    throw new HttpError(400, 'Waktu konsumsi tidak valid')
  }
  return value
}

export function readInstructions(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') {
    throw new HttpError(400, 'Instruksi tidak valid')
  }
  const trimmed = value.trim()
  if (trimmed === '') return null
  if (trimmed.length > 280) {
    throw new HttpError(400, 'Instruksi maksimal 280 karakter')
  }
  return trimmed
}

export async function readActiveSchedule(
  client: SupabaseClient,
  userId: string,
): Promise<TtdScheduleRow | null> {
  const { data, error } = await client
    .from('ttd_schedules')
    .select(TTD_SCHEDULE_COLUMNS)
    .eq('user_id', userId)
    .eq('active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new HttpError(500, 'Gagal membaca jadwal TTD')
  return (data as TtdScheduleRow | null) ?? null
}

export function publicSchedule(row: TtdScheduleRow) {
  return {
    id: row.id,
    start_date: row.start_date,
    preferred_day: row.preferred_day,
    preferred_time: row.preferred_time,
    instructions: row.instructions,
    active: row.active,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function publicLog(row: TtdLogRow) {
  return {
    id: row.id,
    schedule_id: row.schedule_id,
    logged_date: row.logged_date,
    status: row.status,
    note: row.note,
    created_at: row.created_at,
  }
}