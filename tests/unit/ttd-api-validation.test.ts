import { describe, expect, it } from 'vitest'
import { HttpError } from '../../functions/api/admin/_lib/authorize'
import {
  readDate,
  readDay,
  readInstructions,
  readPastOrTodayDate,
  readScheduledLogDate,
  readTime,
  todayIso,
  type TtdScheduleRow,
} from '../../functions/api/ttd/_lib'

const scheduleRow: TtdScheduleRow = {
  id: 'sched-1',
  user_id: 'user-a',
  start_date: '2026-12-14',
  preferred_day: 1,
  preferred_time: null,
  instructions: null,
  active: true,
  created_at: '2026-12-14T00:00:00.000Z',
  updated_at: '2026-12-14T00:00:00.000Z',
}

function expectBad(fn: () => unknown) {
  try {
    fn()
    throw new Error('expected HttpError')
  } catch (error) {
    expect(error).toBeInstanceOf(HttpError)
    expect((error as HttpError).status).toBe(400)
  }
}

describe('validasi TTD backend', () => {
  it('menerima tanggal ISO yang valid', () => {
    expect(readDate('2026-12-16', 'Tanggal')).toBe('2026-12-16')
  })

  it('menolak tanggal tidak valid', () => {
    expectBad(() => readDate('2026-02-31', 'Tanggal'))
    expectBad(() => readDate('16-12-2026', 'Tanggal'))
  })

  it('menolak tanggal mendatang untuk konsumsi', () => {
    const now = new Date('2026-12-16T03:00:00Z')
    expectBad(() =>
      readPastOrTodayDate('2026-12-17', 'Tanggal konsumsi', now),
    )
    expect(
      readPastOrTodayDate('2026-12-16', 'Tanggal konsumsi', now),
    ).toBe('2026-12-16')
  })

  it('menerima tanggal yang sudah berganti di WIB tetapi masih UTC kemarin', () => {
    // 17:30 UTC = 00:30 WIB keesokan harinya.
    const now = new Date('2026-12-16T17:30:00Z')
    expect(todayIso(now)).toBe('2026-12-17')
    expect(
      readPastOrTodayDate('2026-12-17', 'Tanggal konsumsi', now),
    ).toBe('2026-12-17')
    expectBad(() =>
      readPastOrTodayDate('2026-12-18', 'Tanggal konsumsi', now),
    )
  })


  it('memvalidasi hari konsumsi', () => {
    expect(readDay(0)).toBe(0)
    expect(readDay(6)).toBe(6)
    expectBad(() => readDay(7))
    expectBad(() => readDay(-1))
  })

  it('memvalidasi waktu opsional', () => {
    expect(readTime(null)).toBeNull()
    expect(readTime('19:30')).toBe('19:30')
    expectBad(() => readTime('24:00'))
  })

  it('membatasi panjang instruksi', () => {
    expect(readInstructions('  minum setelah makan  ')).toBe('minum setelah makan')
    expectBad(() => readInstructions('x'.repeat(281)))
  })
})

describe('validasi tanggal konsumsi terhadap jadwal', () => {
  it('menolak tanggal sebelum start_date', () => {
    // 2026-12-07 adalah Senin (hari jadwal) tetapi sebelum program dimulai.
    expectBad(() =>
      readScheduledLogDate('2026-12-07', scheduleRow, new Date('2026-12-16T03:00:00Z')),
    )
  })

  it('menerima tepat tanggal start_date bila hari jadwal', () => {
    expect(
      readScheduledLogDate('2026-12-14', scheduleRow, new Date('2026-12-14T03:00:00Z')),
    ).toBe('2026-12-14')
  })

  it('menolak tanggal setelah start_date yang bukan hari jadwal', () => {
    // 2026-12-15 Selasa, jadwal hari Senin.
    expectBad(() =>
      readScheduledLogDate('2026-12-15', scheduleRow, new Date('2026-12-16T03:00:00Z')),
    )
  })

  it('menerima tanggal hari ini (WIB) bila terjadwal', () => {
    // 18:00 UTC 20 Des = 01:00 WIB 21 Des (Senin, hari jadwal).
    const now = new Date('2026-12-20T18:00:00Z')
    expect(todayIso(now)).toBe('2026-12-21')
    expect(readScheduledLogDate('2026-12-21', scheduleRow, now)).toBe('2026-12-21')
  })

  it('menolak tanggal mendatang', () => {
    expectBad(() =>
      readScheduledLogDate('2026-12-21', scheduleRow, new Date('2026-12-14T03:00:00Z')),
    )
  })
})
