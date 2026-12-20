import {
  SCREENING_V2_AGE_OPTION_NOT_YET,
  SCREENING_V2_GROUPS,
  SCREENING_V2_QUESTIONS,
  type ScreeningV2GroupId,
  type ScreeningV2Question,
} from './questionnaire'

export type V2Answers = Record<string, string | number | undefined>
export type V2Errors = Record<string, string>

export const V2_REQUIRED_MESSAGE = 'Pilih jawaban untuk pertanyaan ini.'

export function hasV2Errors(errors: V2Errors): boolean {
  return Object.keys(errors).length > 0
}

export function validateV2Answer(
  question: ScreeningV2Question,
  value: string | number | undefined,
): string | null {
  if (value === undefined || value === null || value === '') {
    return V2_REQUIRED_MESSAGE
  }
  if (question.type === 'age_years') {
    if (value === SCREENING_V2_AGE_OPTION_NOT_YET) return null
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
      return null
    }
    return 'Usia tidak valid.'
  }
  if (typeof value === 'string' && question.options.includes(value)) {
    return null
  }
  return 'Jawaban tidak valid.'
}

export function validateV2Questions(
  questions: readonly ScreeningV2Question[],
  answers: V2Answers,
): V2Errors {
  const errors: V2Errors = {}
  for (const question of questions) {
    const error = validateV2Answer(question, answers[question.id])
    if (error) errors[question.id] = error
  }
  return errors
}

export function validateV2Group(
  groupId: ScreeningV2GroupId,
  answers: V2Answers,
): V2Errors {
  const questions = SCREENING_V2_QUESTIONS.filter((q) => q.group === groupId)
  return validateV2Questions(questions, answers)
}

export function validateV2All(answers: V2Answers): V2Errors {
  return validateV2Questions(SCREENING_V2_QUESTIONS, answers)
}

export function firstGroupWithErrors(errors: V2Errors): number {
  for (let index = 0; index < SCREENING_V2_GROUPS.length; index += 1) {
    const group = SCREENING_V2_GROUPS[index]
    if (!group) continue
    if (
      group.questionNumbers.some(
        (number) =>
          errors[SCREENING_V2_QUESTIONS[number - 1]?.id ?? ''] !== undefined,
      )
    ) {
      return index
    }
  }
  return 0
}