import type { PagesFunction } from '@cloudflare/workers-types'
import { AUDIT_ACTIONS } from '../_lib/audit'
import { HttpError } from '../_lib/authorize'
import { json, withAdminAudit } from '../_lib/guard'
import type { Env } from '../_lib/types'
import { mapStoredV2Result } from '../../screenings/v2'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// GET /api/admin/screenings/:id
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const id = context.params.id
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
    return json({ error: 'ID sesi tidak valid' }, 400)
  }

  return withAdminAudit(
    context.request,
    context.env,
    {
      action: AUDIT_ACTIONS.viewScreeningDetail,
      resourceType: 'screening_session',
      resourceId: id,
    },
    async ({ client }) => {
      const session = await client
        .from('screening_sessions')
        .select(
          'id, user_id, status, questionnaire_code, questionnaire_version, ruleset_version, submitted_at, created_at',
        )
        .eq('id', id)
        .maybeSingle()
      if (session.error) throw new HttpError(500, 'Gagal membaca sesi')
      if (!session.data) throw new HttpError(404, 'Sesi tidak ditemukan')

      const answers = await client
        .from('screening_answers')
        .select(
          'question_number, question_id, sub_field, answer_code, answer_text, numeric_value, unit',
        )
        .eq('session_id', id)
        .order('question_number', { ascending: true })
        .order('sub_field', { ascending: true })
      if (answers.error) throw new HttpError(500, 'Gagal membaca jawaban')

      const resultRow = await client
        .from('screening_results')
        .select('result, contract_version')
        .eq('session_id', id)
        .maybeSingle()
      if (resultRow.error) throw new HttpError(500, 'Gagal membaca hasil')
      const mapped = mapStoredV2Result(
        resultRow.data as { result: unknown; contract_version: string | null } | null,
      )

      return json({
        session: session.data,
        answers: answers.data ?? [],
        result: mapped.result,
        result_status: mapped.result_status,
        explanation: null,
      })
    },
  )
}
