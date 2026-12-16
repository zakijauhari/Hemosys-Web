import { describe, expect, it, vi } from 'vitest'
import type { PagesFunction } from '@cloudflare/workers-types'
import type { Env } from '../../functions/api/admin/_lib/types'
import { createLogsHandler } from '../../functions/api/ttd/logs'

const scheduleRow = {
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

function makeClient(schedule: typeof scheduleRow | null) {
  const upserts: Array<{ payload: Record<string, unknown>; opts: unknown }> = []
  const client = {
    from(table: string) {
      if (table === 'ttd_schedules') {
        const c = {
          select: () => c,
          eq: () => c,
          order: () => c,
          limit: () => c,
          maybeSingle: async () => ({ data: schedule, error: null }),
        }
        return c
      }
      const c = {
        upsert: (payload: Record<string, unknown>, opts: unknown) => {
          upserts.push({ payload, opts })
          return c
        },
        select: () => c,
        single: async () => ({
          data: {
            id: 'log-1',
            schedule_id: schedule?.id ?? null,
            logged_date: upserts[upserts.length - 1]?.payload.logged_date,
            status: 'taken',
            note: null,
            created_at: '2026-12-14T00:00:00.000Z',
          },
          error: null,
        }),
      }
      return c
    },
  }
  return { client, upserts }
}

function handlerFor(
  options: { schedule?: typeof scheduleRow | null; now?: Date } = {},
) {
  const { client, upserts } = makeClient(
    options.schedule === undefined ? scheduleRow : options.schedule,
  )
  const requireUser = vi.fn(async () => ({ client, userId: 'user-a' }))
  const handler = createLogsHandler({
    requireUser: requireUser as unknown as typeof import('../../functions/api/account/_lib/auth').requireUser,
    now: () => options.now ?? new Date('2026-12-14T03:00:00Z'),
  })
  return { handler, upserts, requireUser }
}

async function invoke(
  handler: PagesFunction<Env>,
  date: string,
): Promise<Response> {
  const request = new Request('http://localhost/api/ttd/logs', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ logged_date: date }),
  })
  const context = {
    request,
    env: {} as Env,
  } as unknown as Parameters<PagesFunction<Env>>[0]
  return handler(context)
}

describe('POST /api/ttd/logs', () => {
  it('menerima tanggal start_date yang memang hari jadwal', async () => {
    const { handler, upserts } = handlerFor()
    const response = await invoke(handler, '2026-12-14')
    expect(response.status).toBe(201)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.log).toMatchObject({ logged_date: '2026-12-14', status: 'taken' })
    expect(upserts).toHaveLength(1)
    expect(upserts[0]?.payload.schedule_id).toBe('sched-1')
  })

  it('menolak tanggal sebelum start_date dengan 400', async () => {
    const { handler, upserts } = handlerFor()
    const response = await invoke(handler, '2026-12-07')
    expect(response.status).toBe(400)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.error).toBe('Tanggal konsumsi sebelum jadwal dimulai')
    expect(upserts).toHaveLength(0)
  })

  it('menolak tanggal bukan hari jadwal dengan 400', async () => {
    const { handler, upserts } = handlerFor({
      now: new Date('2026-12-16T03:00:00Z'),
    })
    const response = await invoke(handler, '2026-12-15')
    expect(response.status).toBe(400)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.error).toBe('Tanggal konsumsi bukan hari jadwal')
    expect(upserts).toHaveLength(0)
  })

  it('menolak tanggal mendatang dengan 400', async () => {
    const { handler, upserts } = handlerFor()
    const response = await invoke(handler, '2026-12-21')
    expect(response.status).toBe(400)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.error).toBe('Tanggal mendatang tidak dapat dicatat')
    expect(upserts).toHaveLength(0)
  })

  it('menolak bila jadwal aktif belum ada dengan 400', async () => {
    const { handler, upserts } = handlerFor({ schedule: null })
    const response = await invoke(handler, '2026-12-14')
    expect(response.status).toBe(400)
    const body = (await response.json()) as Record<string, unknown>
    expect(body.error).toBe('Jadwal TTD belum diatur')
    expect(upserts).toHaveLength(0)
  })

  it('idempoten: menandai tanggal yang sama dua kali tetap 201', async () => {
    const { handler, upserts } = handlerFor()
    const first = await invoke(handler, '2026-12-14')
    const second = await invoke(handler, '2026-12-14')
    expect(first.status).toBe(201)
    expect(second.status).toBe(201)
    expect(upserts).toHaveLength(2)
    expect(upserts[0]?.opts).toMatchObject({ onConflict: 'user_id,logged_date' })
    expect(upserts[1]?.opts).toMatchObject({ onConflict: 'user_id,logged_date' })
    expect(upserts[0]?.payload.logged_date).toBe('2026-12-14')
    expect(upserts[1]?.payload.logged_date).toBe('2026-12-14')
  })
})
