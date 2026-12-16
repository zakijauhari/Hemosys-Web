import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  hasGrantedAiExplanationConsent,
  hasGrantedHealthConsent,
  latestConsentByPurpose,
  type ConsentRecordRow,
} from '../../functions/api/account/_lib/consent'

const ownerId = '00000000-0000-4000-8000-00000000000a'

interface FakeData {
  notice?: { version: string } | null
  records?: ConsentRecordRow[]
}

function fakeClient(data: FakeData) {
  const eqCalls: Array<{ table: string; column: string; value: unknown }> = []

  function builder(table: string) {
    const api: Record<string, unknown> = {}
    api.select = () => api
    api.eq = (column: string, value: unknown) => {
      eqCalls.push({ table, column, value })
      return api
    }
    api.order = () => api
    api.limit = () => api
    api.maybeSingle = async () =>
      table === 'consent_notices'
        ? { data: data.notice === undefined ? { version: 'v1' } : data.notice, error: null }
        : { data: null, error: null }
    api.then = (resolve: (value: unknown) => unknown, reject?: (error: unknown) => unknown) => {
      const result =
        table === 'consent_records'
          ? { data: data.records ?? [], error: null }
          : { data: null, error: null }
      return Promise.resolve(result).then(resolve, reject)
    }
    return api
  }

  const client = {
    from: (table: string) => builder(table),
  }
  return { client: client as unknown as SupabaseClient, eqCalls }
}

function record(
  purpose: string,
  status: 'granted' | 'withdrawn',
  decidedAt: string,
): ConsentRecordRow {
  return {
    purpose,
    status,
    notice_version: 'v1',
    decided_at: decidedAt,
    actor_type: 'self',
    age_band_at_consent: '16_17',
  }
}

describe('latestConsentByPurpose', () => {
  it('mengambil keputusan terbaru per tujuan', () => {
    const latest = latestConsentByPurpose([
      record('health_data', 'withdrawn', '2026-12-02T00:00:00Z'),
      record('health_data', 'granted', '2026-12-01T00:00:00Z'),
    ])
    expect(latest.health_data?.status).toBe('withdrawn')
  })
})

describe('hasGrantedHealthConsent', () => {
  it('menolak saat belum ada notis aktif', async () => {
    const { client } = fakeClient({ notice: null })
    await expect(hasGrantedHealthConsent(client, ownerId)).resolves.toBe(false)
  })

  it('menolak bila hanya sebagian tujuan disetujui', async () => {
    const { client } = fakeClient({
      notice: { version: 'v1' },
      records: [record('service', 'granted', '2026-12-01T00:00:00Z')],
    })
    await expect(hasGrantedHealthConsent(client, ownerId)).resolves.toBe(false)
  })

  it('menerima hanya bila layanan dan data kesehatan disetujui', async () => {
    const { client } = fakeClient({
      notice: { version: 'v1' },
      records: [
        record('service', 'granted', '2026-12-01T00:00:00Z'),
        record('health_data', 'granted', '2026-12-01T00:00:00Z'),
      ],
    })
    await expect(hasGrantedHealthConsent(client, ownerId)).resolves.toBe(true)
  })

  it('menolak bila persetujuan terbaru dicabut', async () => {
    const { client } = fakeClient({
      notice: { version: 'v1' },
      records: [
        record('service', 'granted', '2026-12-01T00:00:00Z'),
        record('health_data', 'granted', '2026-12-01T00:00:00Z'),
        record('health_data', 'withdrawn', '2026-12-03T00:00:00Z'),
      ],
    })
    await expect(hasGrantedHealthConsent(client, ownerId)).resolves.toBe(false)
  })

  it('selalu memfilter per user dan versi notis (tidak lintas akun)', async () => {
    const { client, eqCalls } = fakeClient({
      notice: { version: 'v1' },
      records: [],
    })
    await hasGrantedHealthConsent(client, ownerId)
    const recordFilters = eqCalls.filter((call) => call.table === 'consent_records')
    expect(recordFilters).toContainEqual({
      table: 'consent_records',
      column: 'user_id',
      value: ownerId,
    })
    expect(recordFilters).toContainEqual({
      table: 'consent_records',
      column: 'notice_version',
      value: 'v1',
    })
  })
})

describe('hasGrantedAiExplanationConsent', () => {
  it('fail-closed saat tidak ada notis aktif', async () => {
    const { client } = fakeClient({ notice: null })
    await expect(
      hasGrantedAiExplanationConsent(client, ownerId),
    ).resolves.toBe(false)
  })

  it('menolak bila purpose ai_explanation belum ada', async () => {
    const { client } = fakeClient({
      notice: { version: 'v1' },
      records: [
        record('service', 'granted', '2026-12-01T00:00:00Z'),
        record('health_data', 'granted', '2026-12-01T00:00:00Z'),
      ],
    })
    await expect(
      hasGrantedAiExplanationConsent(client, ownerId),
    ).resolves.toBe(false)
  })

  it('menerima hanya bila ai_explanation granted', async () => {
    const { client } = fakeClient({
      notice: { version: 'v1' },
      records: [record('ai_explanation', 'granted', '2026-12-01T00:00:00Z')],
    })
    await expect(
      hasGrantedAiExplanationConsent(client, ownerId),
    ).resolves.toBe(true)
  })

  it('menolak bila ai_explanation terbaru dicabut', async () => {
    const { client } = fakeClient({
      notice: { version: 'v1' },
      records: [
        record('ai_explanation', 'granted', '2026-12-01T00:00:00Z'),
        record('ai_explanation', 'withdrawn', '2026-12-03T00:00:00Z'),
      ],
    })
    await expect(
      hasGrantedAiExplanationConsent(client, ownerId),
    ).resolves.toBe(false)
  })

  it('memfilter per user dan versi notis aktif', async () => {
    const { client, eqCalls } = fakeClient({
      notice: { version: 'v1' },
      records: [],
    })
    await hasGrantedAiExplanationConsent(client, ownerId)
    const recordFilters = eqCalls.filter((call) => call.table === 'consent_records')
    expect(recordFilters).toContainEqual({
      table: 'consent_records',
      column: 'user_id',
      value: ownerId,
    })
    expect(recordFilters).toContainEqual({
      table: 'consent_records',
      column: 'notice_version',
      value: 'v1',
    })
  })
})