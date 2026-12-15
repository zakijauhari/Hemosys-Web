import {
  isValidDateInput,
  normalizeAnswersToSubmission,
  QUESTIONNAIRE_QUESTIONS,
  QUESTION_SECTIONS,
  REQUIRED_MESSAGE,
  validateSubmission,
  type QuestionNumber,
  type QuestionnaireAnswers,
  type SectionId,
} from './questionnaire'

export { isValidDateInput, REQUIRED_MESSAGE }

export type ErrorKey =
  | 'q1'
  | 'q2'
  | 'q3'
  | 'q4'
  | 'q5'
  | 'q6'
  | 'q7'
  | 'q8'
  | 'q9'
  | 'q10'
  | 'q11'
  | 'q12'
  | 'q13'
  | 'q14'
  | 'q15'
  | 'q16'
  | 'q17'
  | 'q18'
  | 'q19Hb'
  | 'q19Date'
  | 'q20Weight'
  | 'q20Height'
  | 'q20Lila'

export type QuestionnaireErrors = Partial<Record<ErrorKey, string>>

export const QUESTION_ERROR_FIELDS: Record<
  QuestionNumber,
  readonly ErrorKey[]
> = {
  1: ['q1'],
  2: ['q2'],
  3: ['q3'],
  4: ['q4'],
  5: ['q5'],
  6: ['q6'],
  7: ['q7'],
  8: ['q8'],
  9: ['q9'],
  10: ['q10'],
  11: ['q11'],
  12: ['q12'],
  13: ['q13'],
  14: ['q14'],
  15: ['q15'],
  16: ['q16'],
  17: ['q17'],
  18: ['q18'],
  19: ['q19Hb', 'q19Date'],
  20: ['q20Weight', 'q20Height', 'q20Lila'],
}

export function validateQuestionnaire(
  answers: QuestionnaireAnswers,
): QuestionnaireErrors {
  const result = validateSubmission(normalizeAnswersToSubmission(answers))
  return result.errors as QuestionnaireErrors
}

export function validateSection(
  sectionId: SectionId,
  answers: QuestionnaireAnswers,
): QuestionnaireErrors {
  const allErrors = validateQuestionnaire(answers)
  const section = QUESTION_SECTIONS.find((item) => item.id === sectionId)
  const errors: QuestionnaireErrors = {}

  section?.questionNumbers.forEach((number) => {
    QUESTION_ERROR_FIELDS[number].forEach((field) => {
      if (allErrors[field]) {
        errors[field] = allErrors[field]
      }
    })
  })

  return errors
}

export function getFirstErrorQuestion(
  errors: QuestionnaireErrors,
): QuestionNumber | null {
  for (const question of QUESTIONNAIRE_QUESTIONS) {
    if (QUESTION_ERROR_FIELDS[question.number].some((field) => errors[field])) {
      return question.number
    }
  }

  return null
}

export function getQuestionErrors(
  questionNumber: QuestionNumber,
  errors: QuestionnaireErrors,
): QuestionnaireErrors {
  const questionErrors: QuestionnaireErrors = {}

  QUESTION_ERROR_FIELDS[questionNumber].forEach((field) => {
    if (errors[field]) {
      questionErrors[field] = errors[field]
    }
  })

  return questionErrors
}

export function hasErrors(errors: QuestionnaireErrors): boolean {
  return Object.keys(errors).length > 0
}

export function clearQuestionErrors(
  errors: QuestionnaireErrors,
  questionNumber: QuestionNumber,
): QuestionnaireErrors {
  const next = { ...errors }

  QUESTION_ERROR_FIELDS[questionNumber].forEach((field) => {
    delete next[field]
  })

  return next
}
