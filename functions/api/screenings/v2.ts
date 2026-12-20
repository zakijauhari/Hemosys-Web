import type { SupabaseClient } from '@supabase/supabase-js'
import type { PagesFunction } from '@cloudflare/workers-types'
import {
  SCREENING_V2_QUESTIONS,
  SCREENING_V2_QUESTION_BY_ID,
  SCREENING_V2_AGE_OPTION_NOT_YET,
  type ScreeningV2Question,
} from '../../../src/features/screening/v2/questionnaire'
import { evaluateScreeningV2 } from '../../../src/features/screening/v2/rule-engine'
import {
  validateScreeningV2Result,
  type ScreeningV2Result,
} from '../../../src/features/screening/v2/result-contract'
import {
  ENGINE_V2_VERSION,
  QUESTIONNAIRE_V2_VERSION,
  RESULT_V2_CONTRACT_VERSION,
  RULESET_V2_VERSION,
} from '../../../src/features/screening/v2/version'
import { enforceRateLimit } from '../_lib/rate-limit'
import { requireUser } from '../account/_lib/auth'
import { hasGrantedHealthConsent } from '../account/_lib/consent'
import { readJsonObject } from '../account/_lib/validation'
import { HttpError } from '../admin/_lib/authorize'
import { errorResponse, json } from '../admin/_lib/guard'
import type { Env } from '../admin/_lib/types'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const REQUEST_KEYS = new Set(['client_request_id', 'answers'])
const ROW_KEYS = new Set(['question_id', 'question_number', 'answer'])
const SESSION_COLUMNS =
  'id, status, questionnaire_code, questionnaire_version, ruleset_version, submitted_at, created_at'

export type V2AnswerValue = string | number

interface V2AnswerRow {
  question_id: string
  question_number: number
  answer: V2AnswerValue
}

export interface ParsedV2Submission {
  answers: Record<string, V2AnswerValue>
  rpcRows: Record<string, unknown>[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidAnswer(
  question: ScreeningV2Question,
  answer: unknown,
): answer is V2AnswerValue {
  if (question.type === 'age_years') {
    if (answer === SCREENING_V2_AGE_OPTION_NOT_YET) return true
    return typeof answer === 'number' && Number.isInteger(answer) && answer >= 0
  }
  return typeof answer === 'string' && question.options.includes(answer)
}

// Validasi ketat: tepat 30 baris, question_id & urutan unik/valid, jawaban
// sesuai opsi PDF. Jawaban kosong/absen ditolak (bukan dianggap negatif).
export function parseV2Submission(value: unknown): ParsedV2Submission {
  if (!isRecord(value) || !Array.isArray(value.rows)) {
    throw new HttpError(400, 'answers.rows harus array')
  }
  const rows = value.rows
  if (rows.length !== SCREENING_V2_QUESTIONS.length) {
    throw new HttpError(400, 'Jawaban harus berisi tepat 30 pertanyaan')
  }

  const answers: Record<string, V2AnswerValue> = {}
  const rpcRows: Record<string, unknown>[] = []
  const seenIds = new Set<string>()
  const seenNumbers = new Set<number>()

  for (const raw of rows) {
    if (!isRecord(raw)) throw new HttpError(400, 'Baris jawaban tidak valid')
    for (const key of Object.keys(raw)) {
      if (!ROW_KEYS.has(key)) {
        throw new HttpError(400, 'Field tidak dikenal dalam baris jawaban')
      }
    }
    const row = raw as unknown as V2AnswerRow
    const question =
      typeof row.question_id === 'string'
        ? SCREENING_V2_QUESTION_BY_ID.get(row.question_id)
        : undefined
    if (!question) throw new HttpError(400, 'question_id tidak dikenal')
    if (
      typeof row.question_number !== 'number' ||
      !Number.isInteger(row.question_number) ||
      row.question_number !== question.number
    ) {
      throw new HttpError(400, 'Urutan pertanyaan tidak valid')
    }
    if (seenIds.has(row.question_id)) {
      throw new HttpError(400, 'question_id duplikat')
    }
    if (seenNumbers.has(row.question_number)) {
      throw new HttpError(400, 'question_number duplikat')
    }
    if (!isValidAnswer(question, row.answer)) {
      throw new HttpError(400, 'Jawaban tidak valid')
    }
    seenIds.add(row.question_id)
    seenNumbers.add(row.question_number)
    answers[row.question_id] = row.answer

    if (question.type === 'age_years' && typeof row.answer === 'number') {
      rpcRows.push({
        question_id: row.question_id,
        question_number: row.question_number,
        numeric_value: row.answer,
        unit: 'tahun',
      })
    } else {
      rpcRows.push({
        question_id: row.question_id,
        question_number: row.question_number,
        answer_text: String(row.answer),
      })
    }
  }

  if (seenIds.size !== SCREENING_V2_QUESTIONS.length) {
    throw new HttpError(400, 'Daftar pertanyaan tidak lengkap')
  }

  return { answers, rpcRows }
}

export function mapStoredV2Result(row: {
  result: unknown
  contract_version: string | null
} | null): {
  result: ScreeningV2Result | null
  result_status: 'available' | 'not_recorded' | 'unavailable'
} {
  if (!row || row.result === null || row.result === undefined) {
    return { result: null, result_status: 'not_recorded' }
  }
  if (row.contract_version !== RESULT_V2_CONTRACT_VERSION) {
    return { result: null, result_status: 'unavailable' }
  }
  const validation = validateScreeningV2Result(row.result)
  if (!validation.ok) return { result: null, result_status: 'unavailable' }
  return { result: validation.value, result_status: 'available' }
}

async function readResult(client: SupabaseClient, sessionId: string) {
  const row = await client
    .from('screening_results')
    .select('result, contract_version')
    .eq('session_id', sessionId)
    .maybeSingle()
  if (row.error) throw new HttpError(500, 'Gagal membaca hasil skrining')
  return mapStoredV2Result(row.data as { result: unknown; contract_version: string | null } | null)
}

export interface ScreeningV2HandlerDeps {
  requireUser?: typeof requireUser
  hasHealthConsent?: typeof hasGrantedHealthConsent
}

// POST /api/screenings/v2 — evaluasi Rule Engine V2 server-side + simpan atomik.
export function createScreeningV2PostHandler(
  deps: ScreeningV2HandlerDeps = {},
): PagesFunction<Env> {
  const requireUserFn = deps.requireUser ?? requireUser
  const hasConsentFn = deps.hasHealthConsent ?? hasGrantedHealthConsent

  return async (context) => {
    try {
      const { client, userId } = await requireUserFn(context.request, context.env)
      await enforceRateLimit(context.env, 'screening_submit', userId)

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

      const parsed = parseV2Submission(body.answers)

      // Hasil selalu dihitung server-side dari jawaban tervalidasi.
      const evaluated = evaluateScreeningV2(parsed.answers)
      const resultValidation = validateScreeningV2Result(evaluated)
      if (!resultValidation.ok) {
        throw new HttpError(500, 'Gagal memproses skrining')
      }
      const result = resultValidation.value

      const existing = await client
        .from('screening_sessions')
        .select(SESSION_COLUMNS)
        .eq('user_id', userId)
        .eq('client_request_id', body.client_request_id)
        .maybeSingle()
      if (existing.error) {
        throw new HttpError(500, 'Gagal memeriksa pengiriman ulang')
      }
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
        'submit_screening_v2',
        {
          p_user_id: userId,
          p_questionnaire_version: QUESTIONNAIRE_V2_VERSION,
          p_ruleset_version: RULESET_V2_VERSION,
          p_client_request_id: body.client_request_id,
          p_answers: { rows: parsed.rpcRows },
          p_engine_version: ENGINE_V2_VERSION,
          p_contract_version: RESULT_V2_CONTRACT_VERSION,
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

export const onRequestPost = createScreeningV2PostHandler()