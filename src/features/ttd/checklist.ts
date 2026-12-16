import type { TtdLog, TtdSchedule } from './api'

export const WEEKDAY_COLUMNS = [
  { label: 'Sen', short: 'Senin' },
  { label: 'Sel', short: 'Selasa' },
  { label: 'Rab', short: 'Rabu' },
  { label: 'Kam', short: 'Kamis' },
  { label: 'Jum', short: 'Jumat' },
  { label: 'Sab', short: 'Sabtu' },
  { label: 'Min', short: 'Minggu' },
] as const

export const DAY_OPTIONS = [
  { value: 1, label: 'Senin' },
  { value: 2, label: 'Selasa' },
  { value: 3, label: 'Rabu' },
  { value: 4, label: 'Kamis' },
  { value: 5, label: 'Jumat' },
  { value: 6, label: 'Sabtu' },
  { value: 0, label: 'Minggu' },
] as const

export type ChecklistStatus = 'taken' | 'due' | 'future' | 'not_scheduled'

export interface ChecklistDay {
  date: string
  dayOfMonth: number
  scheduled: boolean
  status: ChecklistStatus
  log: TtdLog | null
}

export interface ChecklistWeek {
  label: string
  days: ChecklistDay[]
}

export interface ChecklistProgress {
  due: number
  taken: number
  pending: number
  percent: number
}

export function parseIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`)
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

export function startOfMondayWeek(date: Date): Date {
  const day = date.getUTCDay()
  const offset = (day + 6) % 7
  return addDays(date, -offset)
}

export function columnForDay(day: number): number {
  return (day + 6) % 7
}

export function buildChecklist(
  schedule: TtdSchedule,
  logs: readonly TtdLog[],
  today: string,
): ChecklistWeek[] {
  const logByDate = new Map(logs.map((log) => [log.logged_date, log]))
  const start = startOfMondayWeek(parseIsoDate(schedule.start_date))

  return Array.from({ length: 4 }, (_, weekIndex) => ({
    label: `Minggu ${weekIndex + 1}`,
    days: Array.from({ length: 7 }, (_, columnIndex) => {
      const date = addDays(start, weekIndex * 7 + columnIndex)
      const iso = toIsoDate(date)
      const scheduled =
        iso >= schedule.start_date && date.getUTCDay() === schedule.preferred_day
      const log = logByDate.get(iso) ?? null
      let status: ChecklistStatus = 'not_scheduled'
      if (scheduled) {
        if (iso > today) status = 'future'
        else if (log?.status === 'taken') status = 'taken'
        else status = 'due'
      }
      return {
        date: iso,
        dayOfMonth: date.getUTCDate(),
        scheduled,
        status,
        log,
      }
    }),
  }))
}

export function computeProgress(
  weeks: readonly ChecklistWeek[],
  today: string,
): ChecklistProgress {
  const dueDays = weeks
    .flatMap((week) => week.days)
    .filter((day) => day.scheduled && day.date <= today)
  const taken = dueDays.filter((day) => day.status === 'taken').length
  const due = dueDays.length
  return {
    due,
    taken,
    pending: due - taken,
    percent: due === 0 ? 0 : Math.round((taken / due) * 100),
  }
}

export function formatDateId(value: string): string {
  const date = parseIsoDate(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatTime(value: string | null): string {
  if (!value) return 'Waktu belum diatur'
  return value.slice(0, 5)
}