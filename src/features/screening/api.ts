import type { QuestionnaireSubmission } from './questionnaire'
import type { ScreeningResult } from './result-contract'

export type ScreeningResultStatus = 'available' | 'not_recorded' | 'unavailable'

export class ScreeningApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface ScreeningSessionSummary {
  id: string
  status: string
  questionnaire_code: string | null
  questionnaire_version: string | null
  ruleset_version: string | null
  submitted_at: string | null
  created_at: string
}

export interface ScreeningAnswerRow {
  question_number: number
  sub_field: string
  answer_code: string | null
  answer_text: string | null
  numeric_value: number | null
  unit: string | null
}

export interface CreatedScreeningResponse {
  session: ScreeningSessionSummary
  result: ScreeningResult | null
  result_status: ScreeningResultStatus
  duplicate?: boolean
}

export interface ScreeningListItem extends ScreeningSessionSummary {
  has_result: boolean
}

export interface ScreeningListResponse {
  items: ScreeningListItem[]
  pagination: { page: number; page_size: number; total: number }
}

export interface ScreeningDetailResponse {
  session: ScreeningSessionSummary
  answers: ScreeningAnswerRow[]
  result: ScreeningResult | null
  result_status: ScreeningResultStatus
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function request<T>(
  path: string,
  init: RequestInit,
  token: string,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    })
  } catch {
    throw new ScreeningApiError(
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
    throw new ScreeningApiError(message, response.status)
  }

  return body as T
}

export function createScreening(
  token: string,
  clientRequestId: string,
  answers: QuestionnaireSubmission,
): Promise<CreatedScreeningResponse> {
  return request<CreatedScreeningResponse>(
    '/api/screenings',
    {
      method: 'POST',
      body: JSON.stringify({
        client_request_id: clientRequestId,
        answers,
      }),
    },
    token,
  )
}

export function listScreenings(
  token: string,
  page = 1,
  pageSize = 10,
): Promise<ScreeningListResponse> {
  return request<ScreeningListResponse>(
    `/api/screenings?page=${page}&page_size=${pageSize}`,
    {},
    token,
  )
}

export function getScreening(
  token: string,
  id: string,
): Promise<ScreeningDetailResponse> {
  return request<ScreeningDetailResponse>(
    `/api/screenings/${encodeURIComponent(id)}`,
    {},
    token,
  )
}

export type ExplanationSource = 'ai' | 'deterministic'

export interface ScreeningExplanationFinding {
  finding_code: string
  explanation: string
}

export interface ScreeningExplanationResponse {
  explanation_source: ExplanationSource
  summary: string
  findings_explained: ScreeningExplanationFinding[]
  education_links: string[]
  next_steps: string[]
  consistency_notes: string[]
  disclaimer: string
}

export function getScreeningExplanation(
  token: string,
  id: string,
): Promise<ScreeningExplanationResponse> {
  return request<ScreeningExplanationResponse>(
    `/api/screenings/${encodeURIComponent(id)}/explanation`,
    { method: 'POST' },
    token,
  )
}
