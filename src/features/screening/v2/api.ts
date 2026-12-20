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