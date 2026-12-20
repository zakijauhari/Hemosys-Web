import type { PagesFunction } from '@cloudflare/workers-types'
import { requireUser } from '../account/_lib/auth'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import { mapStoredV2Result } from './v2'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SESSION_COLUMNS =
  'id, user_id, status, questionnaire_code, questionnaire_version, ruleset_version, submitted_at, created_at'

// GET /api/screenings/:id — detail satu catatan milik sendiri (404 bila bukan miliknya).
export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const id = context.params.id
    if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
      throw new HttpError(400, 'ID sesi tidak valid')
    }

    const { client, userId } = await requireUser(context.request, context.env)
    const session = await client
      .from('screening_sessions')
      .select(SESSION_COLUMNS)
      .eq('id', id)
      .maybeSingle()
    if (session.error) throw new HttpError(500, 'Gagal membaca sesi skrining')
    if (!session.data || session.data.user_id !== userId) {
      throw new HttpError(404, 'Sesi skrining tidak ditemukan')
    }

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
    const mapped = mapStoredV2Result(resultRow.data as { result: unknown; contract_version: string | null } | null)

    const publicSession = {
      id: session.data.id,
      status: session.data.status,
      questionnaire_code: session.data.questionnaire_code,
      questionnaire_version: session.data.questionnaire_version,
      ruleset_version: session.data.ruleset_version,
      submitted_at: session.data.submitted_at,
      created_at: session.data.created_at,
    }
    return json({
      session: publicSession,
      answers: answers.data ?? [],
      result: mapped.result,
      result_status: mapped.result_status,
    })
  } catch (error) {
    return errorResponse(error)
  }
}
