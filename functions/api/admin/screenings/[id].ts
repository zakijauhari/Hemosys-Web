import type { PagesFunction } from '@cloudflare/workers-types'
import { AUDIT_ACTIONS } from '../_lib/audit'
import { HttpError } from '../_lib/authorize'
import { json, withAdminAudit } from '../_lib/guard'
import type { Env } from '../_lib/types'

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
          'question_number, sub_field, answer_code, answer_text, numeric_value, unit',
        )
        .eq('session_id', id)
        .order('question_number', { ascending: true })
        .order('sub_field', { ascending: true })
      if (answers.error) throw new HttpError(500, 'Gagal membaca jawaban')

      const results = await client
        .from('screening_results')
        .select('id, engine_version, findings, hb_assessment, follow_up, created_at')
        .eq('session_id', id)
        .maybeSingle()
      if (results.error) throw new HttpError(500, 'Gagal membaca hasil')

      let explanation: unknown = null
      if (results.data) {
        const latest = await client
          .from('screening_explanations')
          .select('provider, model_id, prompt_version, explanation, status, created_at')
          .eq('result_id', results.data.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (latest.error) throw new HttpError(500, 'Gagal membaca penjelasan')
        explanation = latest.data
      }

      return json({
        session: session.data,
        answers: answers.data ?? [],
        result: results.data,
        explanation,
      })
    },
  )
}
