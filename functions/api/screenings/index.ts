import type { PagesFunction } from '@cloudflare/workers-types'
import {
  QUESTIONNAIRE_VERSION,
  RULESET_VERSION_PENDING,
  submissionToAnswerRows,
  validateSubmission,
  type QuestionnaireSubmission,
} from '../../../src/features/screening/questionnaire'
import { requireUser } from '../account/_lib/auth'
import { readJsonObject } from '../account/_lib/validation'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SESSION_COLUMNS =
  'id, status, questionnaire_code, questionnaire_version, ruleset_version, submitted_at, created_at'

function toPositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// POST /api/screenings — simpan jawaban sebagai sesi submitted (idempoten).
export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const { client, userId } = await requireUser(context.request, context.env)
    const body = await readJsonObject(context.request)

    if (
      typeof body.client_request_id !== 'string' ||
      !UUID_PATTERN.test(body.client_request_id)
    ) {
      throw new HttpError(400, 'client_request_id tidak valid')
    }
    if (!isRecord(body.answers)) {
      throw new HttpError(400, 'answers tidak valid')
    }

    const validation = validateSubmission(body.answers)
    if (validation.unknownKeys.length > 0) {
      throw new HttpError(400, 'Field tidak dikenal dalam payload jawaban')
    }
    if (!validation.valid) {
      throw new HttpError(400, 'Jawaban tidak valid')
    }

    const existing = await client
      .from('screening_sessions')
      .select(SESSION_COLUMNS)
      .eq('user_id', userId)
      .eq('client_request_id', body.client_request_id)
      .maybeSingle()
    if (existing.error) throw new HttpError(500, 'Gagal memeriksa pengiriman ulang')
    if (existing.data) {
      return json({ session: existing.data, duplicate: true })
    }

    const rows = submissionToAnswerRows(body.answers as unknown as QuestionnaireSubmission)
    const { data: sessionId, error } = await client.rpc('submit_screening', {
      p_user_id: userId,
      p_questionnaire_version: QUESTIONNAIRE_VERSION,
      p_ruleset_version: RULESET_VERSION_PENDING,
      p_client_request_id: body.client_request_id,
      p_answers: rows,
    })
    if (error || typeof sessionId !== 'string') {
      throw new HttpError(500, 'Gagal menyimpan skrining')
    }

    const session = await client
      .from('screening_sessions')
      .select(SESSION_COLUMNS)
      .eq('id', sessionId)
      .maybeSingle()
    if (session.error || !session.data) {
      throw new HttpError(500, 'Gagal membaca sesi skrining')
    }

    return json({ session: session.data }, 201)
  } catch (error) {
    return errorResponse(error)
  }
}

// GET /api/screenings?page=1&page_size=10 — riwayat milik sendiri.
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

    return json({
      items: sessions ?? [],
      pagination: { page, page_size: pageSize, total: count ?? 0 },
    })
  } catch (error) {
    return errorResponse(error)
  }
}
