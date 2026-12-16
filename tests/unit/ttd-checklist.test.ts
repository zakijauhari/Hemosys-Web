import { describe, expect, it } from 'vitest'
import {
  buildChecklist,
  columnForDay,
  computeProgress,
} from '../../src/features/ttd/checklist'
import { jakartaToday } from '../../src/features/ttd/dates'
import type { TtdLog, TtdSchedule } from '../../src/features/ttd/api'

const schedule: TtdSchedule = {
  id: 'sched-1',
  start_date: '2026-12-14',
  preferred_day: 1,
  preferred_time: '19:00',
  instructions: 'Minum setelah makan.',
  active: true,
  created_at: '2026-12-14T00:00:00.000Z',
  updated_at: '2026-12-14T00:00:00.000Z',
}

const log: TtdLog = {
  id: 'log-1',
  schedule_id: 'sched-1',
  logged_date: '2026-12-14',
  status: 'taken',
  note: null,
  created_at: '2026-12-14T12:00:00.000Z',
}

describe('buildChecklist', () => {
  it('menyusun 4 minggu Senin-Minggu dengan status yang benar', () => {
    const weeks = buildChecklist(schedule, [], '2026-12-16')
    expect(weeks).toHaveLength(4)
    expect(weeks[0]?.days).toHaveLength(7)
    expect(weeks[0]?.days[0]).toMatchObject({
      date: '2026-12-14',
      scheduled: true,
      status: 'due',
    })
    expect(weeks[0]?.days[1]?.scheduled).toBe(false)
    expect(weeks[0]?.days[1]?.status).toBe('not_scheduled')
    expect(weeks[1]?.days[0]?.date).toBe('2026-12-21')
    expect(weeks[1]?.days[0]?.status).toBe('future')
  })

  it('menandai tanggal yang sudah dicatat sebagai taken', () => {
    const weeks = buildChecklist(schedule, [log], '2026-12-16')
    expect(weeks[0]?.days[0]).toMatchObject({
      date: '2026-12-14',
      status: 'taken',
      log,
    })
  })

  it('mendukung jadwal hari Minggu', () => {
    const sunday = { ...schedule, start_date: '2026-12-20', preferred_day: 0 }
    const weeks = buildChecklist(sunday, [], '2026-12-20')
    const firstWeek = weeks[0]?.days ?? []
    expect(firstWeek[6]?.date).toBe('2026-12-20')
    expect(firstWeek[6]?.scheduled).toBe(true)
    expect(firstWeek[6]?.status).toBe('due')
  })
})

describe('computeProgress', () => {
  it('menghitung kelengkapan hanya untuk jadwal yang jatuh tempo', () => {
    const weeks = buildChecklist(schedule, [log], '2026-12-16')
    expect(computeProgress(weeks, '2026-12-16')).toEqual({
      due: 1,
      taken: 1,
      pending: 0,
      percent: 100,
    })
  })

  it('menghitung pending saat belum ditandai', () => {
    const weeks = buildChecklist(schedule, [], '2026-12-16')
    expect(computeProgress(weeks, '2026-12-16')).toEqual({
      due: 1,
      taken: 0,
      pending: 1,
      percent: 0,
    })
  })

  it('tidak menghitung tanggal mendatang', () => {
    const weeks = buildChecklist(schedule, [], '2026-12-13')
    expect(computeProgress(weeks, '2026-12-13').due).toBe(0)
  })
})

describe('columnForDay', () => {
  it('memetakan hari JS ke kolom Senin-Minggu', () => {
    expect(columnForDay(1)).toBe(0)
    expect(columnForDay(6)).toBe(5)
    expect(columnForDay(0)).toBe(6)
  })
})

describe('jakartaToday', () => {
  it('pukul 23:59 WIB masih tanggal yang sama', () => {
    expect(jakartaToday(new Date('2026-12-16T16:59:00Z'))).toBe('2026-12-16')
  })

  it('pukul 00:01 WIB sudah tanggal berikutnya', () => {
    expect(jakartaToday(new Date('2026-12-16T17:01:00Z'))).toBe('2026-12-17')
  })

  it('UTC masih kemarin tetapi kalender WIB sudah berganti', () => {
    const now = new Date('2026-12-16T17:30:00Z')
    expect(now.toISOString().slice(0, 10)).toBe('2026-12-16')
    expect(jakartaToday(now)).toBe('2026-12-17')
  })

  it('zona yang lebih maju dari WIB tidak menggeser kalender WIB', () => {
    // 16:30 UTC = 23:30 WIB (masih 16 Des) tetapi 01:30 di UTC+9 (17 Des).
    const now = new Date('2026-12-16T16:30:00Z')
    const ahead = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Etc/GMT-9',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now)
    expect(ahead).toBe('2026-12-17')
    expect(jakartaToday(now)).toBe('2026-12-16')
  })
})

describe('pergantian hari WIB', () => {
  it('Senin ke Selasa tetap menghitung jatuh tempo dengan benar', () => {
    const monday = buildChecklist(schedule, [], '2026-12-14')
    expect(computeProgress(monday, '2026-12-14')).toEqual({
      due: 1,
      taken: 0,
      pending: 1,
      percent: 0,
    })

    const tuesday = buildChecklist(schedule, [], '2026-12-15')
    expect(tuesday[0]?.days[0]?.status).toBe('due')
    expect(tuesday[1]?.days[0]?.status).toBe('future')
    expect(computeProgress(tuesday, '2026-12-15')).toEqual({
      due: 1,
      taken: 0,
      pending: 1,
      percent: 0,
    })
  })

  it('Minggu ke Senin tetap menghitung jatuh tempo dengan benar', () => {
    const sunday = { ...schedule, preferred_day: 0 }
    const onSunday = buildChecklist(sunday, [], '2026-12-20')
    expect(computeProgress(onSunday, '2026-12-20')).toEqual({
      due: 1,
      taken: 0,
      pending: 1,
      percent: 0,
    })

    const onMonday = buildChecklist(sunday, [], '2026-12-21')
    expect(onMonday[0]?.days[6]?.status).toBe('due')
    expect(onMonday[1]?.days[6]?.status).toBe('future')
    expect(computeProgress(onMonday, '2026-12-21')).toEqual({
      due: 1,
      taken: 0,
      pending: 1,
      percent: 0,
    })
  })

  it('tidak menjadwalkan hari sebelum tanggal mulai', () => {
    const midWeek = { ...schedule, start_date: '2026-12-16' }
    const weeks = buildChecklist(midWeek, [], '2026-12-16')
    expect(weeks[0]?.days[0]).toMatchObject({
      date: '2026-12-14',
      scheduled: false,
      status: 'not_scheduled',
    })
    expect(weeks[1]?.days[0]).toMatchObject({
      date: '2026-12-21',
      scheduled: true,
      status: 'future',
    })
    expect(computeProgress(weeks, '2026-12-16').due).toBe(0)
  })

  it('perubahan jadwal tidak mengubah riwayat konsumsi', () => {
    const changed = { ...schedule, preferred_day: 2 }
    const weeks = buildChecklist(changed, [log], '2026-12-16')
    expect(weeks[0]?.days[0]?.log).toBe(log)
    expect(weeks[0]?.days[0]?.log?.logged_date).toBe('2026-12-14')
    expect(log.logged_date).toBe('2026-12-14')
  })
})