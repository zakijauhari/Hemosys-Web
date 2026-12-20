import type { ScreeningV2Result } from './result-contract'
import { SCREENING_V2_QUESTIONS } from './questionnaire'
import type { V2Answers } from './validation'

export type V2ResultStatus = 'available' | 'not_recorded' | 'unavailable'

export class ScreeningV2ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface V2SessionSummary {
  id: string
  status: string
  questionnaire_code: string | null
  questionnaire_version: string | null
  ruleset_version: string | null
  submitted_at: string | null
  created_at: string
}

export interface CreatedScreeningV2Response {
  session: V2SessionSummary
  result: ScreeningV2Result | null
  result_status: V2ResultStatus
  duplicate?: boolean
}

export interface V2AnswerRowPayload {
  question_id: string
  question_number: number
  answer: string | number
}

export function buildV2AnswerRows(answers: V2Answers): V2AnswerRowPayload[] {
  return SCREENING_V2_QUESTIONS.map((question) => ({
    question_id: question.id,
    question_number: question.number,
    answer: answers[question.id] as string | number,
  }))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function createClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16)
    const value = character === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

export async function createScreeningV2(
  token: string,
  clientRequestId: string,
  answers: V2Answers,
): Promise<CreatedScreeningV2Response> {
  let response: Response
  try {
    response = await fetch('/api/screenings/v2', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        client_request_id: clientRequestId,
        answers: { rows: buildV2AnswerRows(answers) },
      }),
    })
  } catch {
    throw new ScreeningV2ApiError(
      'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
      0,
    )
  }

  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.error === 'string'
        ? body.error
        : 'Permintaan gagal diproses'
    throw new ScreeningV2ApiError(message, response.status)
  }

  return body as CreatedScreeningV2Response
}

export interface V2ScreeningListItem extends V2SessionSummary {
  has_result: boolean
}

export interface V2ScreeningListResponse {
  items: V2ScreeningListItem[]
  pagination: { page: number; page_size: number; total: number }
}

export interface V2AnswerRow {
  question_number: number
  question_id: string | null
  sub_field: string
  answer_code: string | null
  answer_text: string | null
  numeric_value: number | null
  unit: string | null
}

export interface V2ScreeningDetailResponse {
  session: V2SessionSummary
  answers: V2AnswerRow[]
  result: ScreeningV2Result | null
  result_status: V2ResultStatus
}

async function getJson<T>(path: string, token: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch {
    throw new ScreeningV2ApiError(
      'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
      0,
    )
  }
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.error === 'string'
        ? body.error
        : 'Permintaan gagal diproses'
    throw new ScreeningV2ApiError(message, response.status)
  }
  return body as T
}

export function listScreeningsV2(
  token: string,
  page = 1,
  pageSize = 10,
): Promise<V2ScreeningListResponse> {
  return getJson<V2ScreeningListResponse>(
    `/api/screenings?page=${page}&page_size=${pageSize}`,
    token,
  )
}

export function getScreeningV2Detail(
  token: string,
  id: string,
): Promise<V2ScreeningDetailResponse> {
  return getJson<V2ScreeningDetailResponse>(
    `/api/screenings/${encodeURIComponent(id)}`,
    token,
  )
}

export interface V2ExplanationFactor {
  factor_id: string
  explanation: string
}

export interface V2ExplanationResponse {
  explanation_source: 'ai' | 'deterministic'
  summary: string
  factors_narrated: V2ExplanationFactor[]
  disclaimer: string
  consent_granted: boolean
}

export async function getScreeningV2Explanation(
  token: string,
  id: string,
): Promise<V2ExplanationResponse> {
  let response: Response
  try {
    response = await fetch(
      `/api/screenings/${encodeURIComponent(id)}/explanation`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      },
    )
  } catch {
    throw new ScreeningV2ApiError(
      'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
      0,
    )
  }
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.error === 'string'
        ? body.error
        : 'Permintaan gagal diproses'
    throw new ScreeningV2ApiError(message, response.status)
  }
  if (
    !isRecord(body) ||
    (body.explanation_source !== 'ai' &&
      body.explanation_source !== 'deterministic') ||
    typeof body.summary !== 'string' ||
    !Array.isArray(body.factors_narrated) ||
    typeof body.disclaimer !== 'string'
  ) {
    throw new ScreeningV2ApiError('Respons penjelasan tidak valid', 500)
  }
  return body as unknown as V2ExplanationResponse
}