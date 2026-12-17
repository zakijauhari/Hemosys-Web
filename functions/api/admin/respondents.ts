import type { PagesFunction } from '@cloudflare/workers-types'
import { AUDIT_ACTIONS } from './_lib/audit'
import { HttpError } from './_lib/authorize'
import { json, withAdminAudit } from './_lib/guard'
import type { Env } from './_lib/types'
import { mapStoredResult } from '../screenings/_lib/result'

function toPositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

// GET /api/admin/respondents?page=1&page_size=20
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const page = toPositiveInt(url.searchParams.get('page'), 1)
  const pageSize = Math.min(toPositiveInt(url.searchParams.get('page_size'), 20), 50)

  return withAdminAudit(
    context.request,
    context.env,
    {
      action: AUDIT_ACTIONS.listRespondents,
      resourceType: 'screening_session',
      metadata: { page, page_size: pageSize },
    },
    async ({ client }) => {
      const from = (page - 1) * pageSize
      const { data: sessions, count, error } = await client
        .from('screening_sessions')
        .select('id, user_id, status, submitted_at, created_at', { count: 'exact' })
        .order('submitted_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(from, from + pageSize - 1)
      if (error) throw new HttpError(500, 'Gagal membaca daftar responden')

      const userIds = [...new Set((sessions ?? []).map((s) => s.user_id))]
      const profiles = userIds.length
        ? await client
            .from('profiles')
            .select('id, display_name, age_years')
            .in('id', userIds)
        : { data: [], error: null }
      if (profiles.error) throw new HttpError(500, 'Gagal membaca profil responden')

      const profileById = new Map(
        (profiles.data ?? []).map((profile) => [profile.id, profile]),
      )

      const sessionIds = (sessions ?? []).map((session) => session.id)
      const results = sessionIds.length
        ? await client
            .from('screening_results')
            .select('session_id, result, contract_version')
            .in('session_id', sessionIds)
        : { data: [], error: null }
      if (results.error) throw new HttpError(500, 'Gagal membaca ringkasan hasil')

      const resultBySession = new Map(
        (results.data ?? []).map((row) => {
          const mapped = mapStoredResult(
            row as { result: unknown; contract_version: string | null },
          )
          return [
            row.session_id as string,
            {
              result_status: mapped.result_status,
              summary:
                mapped.result && 'screening_summary' in mapped.result
                  ? mapped.result.screening_summary
                  : null,
              scope_status:
                mapped.result && 'scope_status' in mapped.result
                  ? mapped.result.scope_status
                  : null,
            },
          ]
        }),
      )

      return json({
        items: (sessions ?? []).map((session) => {
          const profile = profileById.get(session.user_id)
          const summary = resultBySession.get(session.id)
          return {
            session_id: session.id,
            user_id: session.user_id,
            display_name: profile?.display_name ?? null,
            age_years: profile?.age_years ?? null,
            status: session.status,
            submitted_at: session.submitted_at,
            created_at: session.created_at,
            result_status: summary?.result_status ?? 'not_available',
            screening_summary: summary?.summary ?? null,
            scope_status: summary?.scope_status ?? null,
          }
        }),
        pagination: { page, page_size: pageSize, total: count ?? 0 },
      })
    },
  )
}
