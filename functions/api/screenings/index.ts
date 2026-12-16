import type { SupabaseClient } from '@supabase/supabase-js'
import type { PagesFunction } from '@cloudflare/workers-types'
import {
  answersFromRows,
  submissionToAnswerRows,
  validateSubmission,
  type QuestionnaireSubmission,
} from '../../../src/features/screening/questionnaire'
import { evaluateScreening } from '../../../src/features/screening/rule-engine'
import {
  isSupportedResultContractVersion,
  validateScreeningResult,
} from '../../../src/features/screening/result-contract'
import {
  ENGINE_VERSION,
  QUESTIONNAIRE_VERSION,
  RESULT_CONTRACT_VERSION,
  RULESET_VERSION,
} from '../../../src/features/screening/version'
import { enforceRateLimit } from '../_lib/rate-limit'
import { requireUser } from '../account/_lib/auth'
import { hasGrantedHealthConsent } from '../account/_lib/consent'
import { readJsonObject } from '../account/_lib/validation'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'
import { mapStoredResult } from './_lib/result'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const REQUEST_KEYS = new Set(['client_request_id', 'answers'])

const SESSION_COLUMNS =
  'id, status, questionnaire_code, questionnaire_version, ruleset_version, submitted_at, created_at'

function toPositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function readResult(client: SupabaseClient, sessionId: string) {
  const row = await client
    .from('screening_results')
    .select('result, contract_version')
    .eq('session_id', sessionId)
    .maybeSingle()
  if (row.error) throw new HttpError(500, 'Gagal membaca hasil skrining')
  return mapStoredResult(row.data)
}

export interface ScreeningHandlerDeps {
  requireUser?: typeof requireUser
  hasHealthConsent?: typeof hasGrantedHealthConsent
}

// POST /api/screenings — evaluasi server-side + simpan atomik (idempoten).
export function createScreeningPostHandler(
  deps: ScreeningHandlerDeps = {},
): PagesFunction<Env> {
  const requireUserFn = deps.requireUser ?? requireUser
  const hasConsentFn = deps.hasHealthConsent ?? hasGrantedHealthConsent

  return async (context) => {
  try {
    const { client, userId } = await requireUserFn(context.request, context.env)

    await enforceRateLimit(context.env, 'screening_submit', userId)

    // Consent dibaca dari database server, bukan dari body. Manipulasi
    // frontend tidak dapat melewati pemeriksaan ini.
    if (!(await hasConsentFn(client, userId))) {
      throw new HttpError(
        403,
        'Persetujuan privasi dan pemrosesan data kesehatan diperlukan',
      )
    }

    const body = await readJsonObject(context.request)

    for (const key of Object.keys(body)) {
      if (!REQUEST_KEYS.has(key)) {
        throw new HttpError(400, 'Field tidak dikenal dalam payload')
      }
    }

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

    // Jalankan engine server-side; hasil dari klien tidak pernah dipercaya.
    const submission = body.answers as unknown as QuestionnaireSubmission
    const rows = submissionToAnswerRows(submission)
    const evaluated = evaluateScreening(answersFromRows(rows))
    const resultValidation = validateScreeningResult(
      evaluated,
      RESULT_CONTRACT_VERSION,
    )
    if (resultValidation.status !== 'valid') {
      throw new HttpError(500, 'Gagal memproses skrining')
    }
    const result = resultValidation.result

    // Pre-check untuk mempertahankan flag duplicate dan sesi lama tanpa hasil.
    const existing = await client
      .from('screening_sessions')
      .select(SESSION_COLUMNS)
      .eq('user_id', userId)
      .eq('client_request_id', body.client_request_id)
      .maybeSingle()
    if (existing.error) throw new HttpError(500, 'Gagal memeriksa pengiriman ulang')
    if (existing.data) {
      const mapped = await readResult(client, existing.data.id)
      return json({
        session: existing.data,
        result: mapped.result,
        result_status: mapped.result_status,
        duplicate: true,
      })
    }

    const { data: sessionId, error } = await client.rpc(
      'submit_screening_with_result',
      {
        p_user_id: userId,
        p_questionnaire_version: QUESTIONNAIRE_VERSION,
        p_ruleset_version: RULESET_VERSION,
        p_client_request_id: body.client_request_id,
        p_answers: { rows },
        p_engine_version: ENGINE_VERSION,
        p_contract_version: RESULT_CONTRACT_VERSION,
        p_result: result,
      },
    )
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

    const mapped = await readResult(client, sessionId)
    return json(
      {
        session: session.data,
        result: mapped.result,
        result_status: mapped.result_status,
      },
      201,
    )
  } catch (error) {
    return errorResponse(error)
  }
  }
}

export const onRequestPost = createScreeningPostHandler()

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
        has_result: isSupportedResultContractVersion(
          contractVersions.get(session.id) ?? null,
        ),
      })),
      pagination: { page, page_size: pageSize, total: count ?? 0 },
    })
  } catch (error) {
    return errorResponse(error)
  }
}
