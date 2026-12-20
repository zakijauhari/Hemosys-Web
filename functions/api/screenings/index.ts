import type { PagesFunction } from '@cloudflare/workers-types'
import { RESULT_V2_CONTRACT_VERSION } from '../../../src/features/screening/v2/version'
import { requireUser } from '../account/_lib/auth'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'

const SESSION_COLUMNS =
  'id, status, questionnaire_code, questionnaire_version, ruleset_version, submitted_at, created_at'

function toPositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

// GET /api/screenings?page=1&page_size=10 — riwayat milik sendiri (V2).
export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const { client, userId } = await requireUser(context.request, context.env)
    const url = new URL(context.request.url)
    const page = toPositiveInt(url.searchParams.get('page'), 1)
    const pageSize = Math.min(
      toPositiveInt(url.searchParams.get('page_size'), 10),
      50,
    )
    const from = (page - 1) * pageSize

    const { data: sessions, count, error } = await client
      .from('screening_sessions')
      .select(SESSION_COLUMNS, { count: 'exact' })
      .eq('user_id', userId)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1)
    if (error) throw new HttpError(500, 'Gagal membaca riwayat skrining')

    const items = sessions ?? []
    const sessionIds = items.map((session) => session.id)
    const contractVersions = new Map<string, string | null>()

    if (sessionIds.length > 0) {
      const { data: resultRows, error: resultError } = await client
        .from('screening_results')
        .select('session_id, contract_version')
        .in('session_id', sessionIds)
      if (resultError) throw new HttpError(500, 'Gagal membaca hasil skrining')
      for (const row of resultRows ?? []) {
        contractVersions.set(row.session_id, row.contract_version)
      }
    }

    return json({
      items: items.map((session) => ({
        ...session,
        has_result:
          contractVersions.get(session.id) === RESULT_V2_CONTRACT_VERSION,
      })),
      pagination: { page, page_size: pageSize, total: count ?? 0 },
    })
  } catch (error) {
    return errorResponse(error)
  }
}