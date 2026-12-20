import type { PagesFunction } from '@cloudflare/workers-types'
import { AUDIT_ACTIONS } from './_lib/audit'
import { HttpError } from './_lib/authorize'
import { json, withAdminAudit } from './_lib/guard'
import type { Env } from './_lib/types'
import { mapStoredV2Result } from '../screenings/v2'

// GET /api/admin/stats — statistik agregat screening V2 (faktor matriks, usia,
// tren waktu). Hanya menghitung faktor dari Rule Engine V2; jawaban kosong /
// "Tidak ingin menjawab" tidak pernah dihitung sebagai negatif.
export const onRequestGet: PagesFunction<Env> = async (context) => {
  return withAdminAudit(
    context.request,
    context.env,
    {
      action: AUDIT_ACTIONS.viewScreeningStats,
      resourceType: 'screening_session',
      metadata: {},
    },
    async ({ client }) => {
      const sessions = await client
        .from('screening_sessions')
        .select('id, user_id, submitted_at, created_at')
        .eq('status', 'submitted')
      if (sessions.error) throw new HttpError(500, 'Gagal membaca sesi')

      const results = await client
        .from('screening_results')
        .select('session_id, result, contract_version')
      if (results.error) throw new HttpError(500, 'Gagal membaca hasil')

      const ageBands = await client
        .from('profile_age_bands')
        .select('user_id, age_band')
      if (ageBands.error) throw new HttpError(500, 'Gagal membaca kelompok usia')

      const sessionRows = sessions.data ?? []
      const sessionIds = new Set(sessionRows.map((s) => s.id))
      const userIds = new Set(sessionRows.map((s) => s.user_id))

      const factorCounts = new Map<string, { factor_id: string; label: string; count: number }>()
      for (const row of results.data ?? []) {
        if (!sessionIds.has(row.session_id)) continue
        const mapped = mapStoredV2Result(
          row as { result: unknown; contract_version: string | null },
        )
        if (mapped.result_status !== 'available' || !mapped.result) continue
        for (const factor of mapped.result.factors_to_consider) {
          const current = factorCounts.get(factor.factor_id)
          if (current) current.count += 1
          else
            factorCounts.set(factor.factor_id, {
              factor_id: factor.factor_id,
              label: factor.label,
              count: 1,
            })
        }
      }

      const ageCounts = new Map<string, number>()
      for (const row of ageBands.data ?? []) {
        if (!userIds.has(row.user_id)) continue
        const key = row.age_band ?? 'tidak_diketahui'
        ageCounts.set(key, (ageCounts.get(key) ?? 0) + 1)
      }
      for (const userId of userIds) {
        const band = (ageBands.data ?? []).find((row) => row.user_id === userId)
        if (!band) ageCounts.set('tidak_diketahui', (ageCounts.get('tidak_diketahui') ?? 0) + 1)
      }

      const trendCounts = new Map<string, number>()
      for (const session of sessionRows) {
        const date = session.submitted_at ?? session.created_at
        if (!date) continue
        const month = date.slice(0, 7)
        trendCounts.set(month, (trendCounts.get(month) ?? 0) + 1)
      }

      return json({
        total_sessions: sessionRows.length,
        total_respondents: userIds.size,
        factor_distribution: [...factorCounts.values()].sort(
          (a, b) => b.count - a.count,
        ),
        age_distribution: [...ageCounts.entries()]
          .map(([age_band, count]) => ({ age_band, count }))
          .sort((a, b) => b.count - a.count),
        trend: [...trendCounts.entries()]
          .map(([month, count]) => ({ month, count }))
          .sort((a, b) => a.month.localeCompare(b.month)),
      })
    },
  )
}