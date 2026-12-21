import type { PagesFunction } from '@cloudflare/workers-types'
import { AUDIT_ACTIONS } from '../_lib/audit'
import { HttpError } from '../_lib/authorize'
import { json, withAdminAudit } from '../_lib/guard'
import type { Env } from '../_lib/types'
import { parseStoredV2Explanation } from '../../ai/_lib/v2-output'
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
        .select('id, result, contract_version')
        .eq('session_id', id)
        .maybeSingle()
      if (resultRow.error) throw new HttpError(500, 'Gagal membaca hasil')
      const mapped = mapStoredV2Result(
        resultRow.data as { result: unknown; contract_version: string | null } | null,
      )

      let explanation: Record<string, unknown> | null = null
      const resultId =
        resultRow.data &&
        typeof resultRow.data === 'object' &&
        typeof (resultRow.data as { id?: unknown }).id === 'string'
          ? (resultRow.data as { id: string }).id
          : null
      if (resultId) {
        const explanationRow = await client
          .from('screening_explanations')
          .select(
            'provider, model_id, prompt_version, explanation, status, created_at',
          )
          .eq('result_id', resultId)
          .eq('status', 'success')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (explanationRow.error) {
          throw new HttpError(500, 'Gagal membaca penjelasan')
        }
        if (explanationRow.data && typeof explanationRow.data === 'object') {
          const row = explanationRow.data as Record<string, unknown>
          const parsed = parseStoredV2Explanation(row.explanation)
          if (parsed) explanation = { ...row, explanation: parsed }
        }
      }

      return json({
        session: session.data,
        answers: answers.data ?? [],
        result: mapped.result,
        result_status: mapped.result_status,
        explanation,
      })
    },
  )
}
