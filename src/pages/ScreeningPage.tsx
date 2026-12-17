import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button, buttonStyles } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClipboardCheckIcon,
  ShieldCheckIcon,
} from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import {
  createClientRequestId,
  createScreening,
  ScreeningApiError,
  type CreatedScreeningResponse,
} from '../features/screening/api'
import { ScreeningExplanationView } from '../features/screening/ScreeningExplanationView'
import {
  ScreeningResultStatusNotice,
  ScreeningResultView,
} from '../features/screening/ScreeningResultView'
import {
  createEmptyAnswers,
  EMPTY_ANSWER_LABEL,
  formatQuestionAnswer,
  getConsistencyNotice,
  normalizeAnswersToSubmission,
  QUESTION_SECTIONS,
  QUESTIONNAIRE_QUESTIONS,
  type FirstMenstruationQuestion,
  type HbQuestion,
  type MeasurementQuestion,
  type QuestionNumber,
  type QuestionnaireAnswers,
  type QuestionnaireQuestion,
  type SectionId,
  type SingleAnswerKey,
  type SingleQuestion,
} from '../features/screening/questionnaire'
import {
  clearQuestionErrors,
  getFirstErrorQuestion,
  getQuestionErrors,
  hasErrors,
  REQUIRED_MESSAGE,
  validateQuestionnaire,
  validateSection,
  type QuestionnaireErrors,
} from '../features/screening/validation'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cx } from '../lib/cx'

const reviewStep = {
  id: 'review' as const,
  shortLabel: 'Tinjau',
  title: 'Tinjau Jawaban',
}

const steps = [
  ...QUESTION_SECTIONS.map((section) => ({
    id: section.id,
    shortLabel: section.shortLabel,
    title: section.title,
  })),
  reviewStep,
]

type FocusTarget = QuestionNumber | 'heading' | null

function parseNumber(value: string): number | null {
  if (value.trim() === '') {
    return null
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function formatScreeningDate(value: string | null): string {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function QuestionCard({
  question,
  error,
  children,
}: {
  question: QuestionnaireQuestion
  error?: string
  children: ReactNode
}) {
  const helperId = question.helper ? `q${question.number}-helper` : undefined
  const errorId = error ? `q${question.number}-error` : undefined

  return (
    <Card
      id={`question-${question.number}`}
      tabIndex={-1}
      className={cx(
        'scroll-mt-28 p-5 focus:outline-none sm:p-6',
        error ? 'border-red-300' : undefined,
      )}
    >
      <fieldset
        className="min-w-0"
        aria-required={question.required}
        aria-describedby={[helperId, errorId].filter(Boolean).join(' ') || undefined}
      >
        <legend className="w-full">
          <span className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-800">
              {question.number}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold leading-relaxed text-ink">
                {question.text}
              </span>
              <span className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={question.required ? 'brand' : 'neutral'}>
                  {question.required ? 'Wajib' : 'Opsional'}
                </Badge>
              </span>
            </span>
          </span>
        </legend>

        {question.helper ? (
          <p
            id={helperId}
            className="mt-4 rounded-xl bg-surface-muted px-3.5 py-3 text-sm leading-relaxed text-muted"
          >
            {question.helper}
          </p>
        ) : null}

        <div className="mt-4">{children}</div>
        {error ? (
          <p
            id={errorId}
            role="alert"
            className="mt-3 text-sm font-medium text-red-700"
          >
            {error}
          </p>
        ) : null}
      </fieldset>
    </Card>
  )
}

function SingleQuestionCard({
  question,
  value,
  error,
  onChange,
}: {
  question: SingleQuestion
  value: string | null
  error?: string
  onChange: (value: string) => void
}) {
  return (
    <QuestionCard question={question} error={error}>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {question.options.map((option) => {
          const checked = value === option.value

          return (
            <label
              key={option.value}
              className={cx(
                'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium transition-colors',
                checked
                  ? 'border-brand-400 bg-brand-50 text-brand-950'
                  : 'border-line bg-white text-ink hover:border-brand-200 hover:bg-brand-50/60',
              )}
            >
              <input
                type="radio"
                name={`q${question.number}`}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
                required={question.required}
                aria-invalid={error ? true : undefined}
              />
              <span
                aria-hidden="true"
                className={cx(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600',
                  checked ? 'border-brand-700' : 'border-line',
                )}
              >
                {checked ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-700" />
                ) : null}
              </span>
              <span>{option.label}</span>
            </label>
          )
        })}
      </div>
    </QuestionCard>
  )
}

function WholeNumberField({
  id,
  label,
  value,
  required,
  error,
  onChange,
}: {
  id: string
  label: string
  value: number | null
  required?: boolean
  error?: string
  onChange: (value: number | null) => void
}) {
  return (
    <FormField
      id={id}
      label={label}
      type="number"
      inputMode="numeric"
      step={1}
      autoComplete="off"
      required={required}
      value={value ?? ''}
      error={error}
      onChange={(event) => onChange(parseNumber(event.target.value))}
    />
  )
}

function DecimalField({
  id,
  label,
  value,
  error,
  onChange,
}: {
  id: string
  label: string
  value: number | null
  error?: string
  onChange: (value: number | null) => void
}) {
  return (
    <FormField
      id={id}
      label={label}
      type="number"
      inputMode="decimal"
      step="0.1"
      autoComplete="off"
      value={value ?? ''}
      error={error}
      onChange={(event) => onChange(parseNumber(event.target.value))}
    />
  )
}

function AgeQuestionCard({
  question,
  answers,
  errors,
  onChange,
}: {
  question: QuestionnaireQuestion & { kind: 'age' }
  answers: QuestionnaireAnswers
  errors: QuestionnaireErrors
  onChange: (value: number | null) => void
}) {
  return (
    <QuestionCard question={question}>
      <WholeNumberField
        id="q1-age"
        label="Usia (tahun)"
        value={answers.q1}
        required
        error={errors.q1}
        onChange={onChange}
      />
    </QuestionCard>
  )
}

function FirstMenstruationQuestionCard({
  question,
  answers,
  error,
  onChange,
}: {
  question: FirstMenstruationQuestion
  answers: QuestionnaireAnswers
  error?: string
  onChange: (value: QuestionnaireAnswers['q3']) => void
}) {
  const consistencyNotice = getConsistencyNotice(answers)

  return (
    <QuestionCard question={question} error={error}>
      <div className="space-y-3">
        <label
          className={cx(
            'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium transition-colors',
            answers.q3 === 'belum_menstruasi'
              ? 'border-brand-400 bg-brand-50 text-brand-950'
              : 'border-line bg-white text-ink hover:border-brand-200 hover:bg-brand-50/60',
          )}
        >
          <input
            type="radio"
            name="q3"
            value="belum_menstruasi"
            checked={answers.q3 === 'belum_menstruasi'}
            onChange={() => onChange('belum_menstruasi')}
            className="peer sr-only"
            aria-invalid={error ? true : undefined}
          />
          <span
            aria-hidden="true"
            className={cx(
              'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600',
              answers.q3 === 'belum_menstruasi'
                ? 'border-brand-700'
                : 'border-line',
            )}
          >
            {answers.q3 === 'belum_menstruasi' ? (
              <span className="h-2.5 w-2.5 rounded-full bg-brand-700" />
            ) : null}
          </span>
          <span>Belum menstruasi</span>
        </label>

        <div className="rounded-xl border border-line bg-surface-muted p-4">
          <p className="mb-3 text-sm font-medium text-ink">
            Atau isi usia pertama menstruasi:
          </p>
          <WholeNumberField
            id="q3-age"
            label="Usia pertama menstruasi (tahun)"
            value={typeof answers.q3 === 'number' ? answers.q3 : null}
            error={undefined}
            onChange={onChange}
          />
        </div>

        {consistencyNotice ? (
          <p
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-950"
          >
            {consistencyNotice}
          </p>
        ) : null}
      </div>
    </QuestionCard>
  )
}

function HbQuestionCard({
  question,
  answers,
  errors,
  onHbChange,
  onDateChange,
}: {
  question: HbQuestion
  answers: QuestionnaireAnswers
  errors: QuestionnaireErrors
  onHbChange: (value: number | null) => void
  onDateChange: (value: string) => void
}) {
  return (
    <QuestionCard question={question}>
      <div className="grid gap-4 sm:grid-cols-2">
        <DecimalField
          id="q19-hb"
          label="Hasil Hb (g/dL)"
          value={answers.q19.hb}
          error={errors.q19Hb}
          onChange={onHbChange}
        />
        <FormField
          id="q19-date"
          label="Tanggal pemeriksaan"
          type="date"
          value={answers.q19.examinationDate}
          error={errors.q19Date}
          onChange={(event) => onDateChange(event.target.value)}
        />
      </div>
    </QuestionCard>
  )
}

function MeasurementQuestionCard({
  question,
  answers,
  errors,
  onChange,
}: {
  question: MeasurementQuestion
  answers: QuestionnaireAnswers
  errors: QuestionnaireErrors
  onChange: (
    field: keyof QuestionnaireAnswers['q20'],
    value: number | null,
  ) => void
}) {
  return (
    <QuestionCard question={question}>
      <div className="grid gap-4 sm:grid-cols-3">
        <DecimalField
          id="q20-weight"
          label="Berat badan (kg)"
          value={answers.q20.weightKg}
          error={errors.q20Weight}
          onChange={(value) => onChange('weightKg', value)}
        />
        <DecimalField
          id="q20-height"
          label="Tinggi badan (cm)"
          value={answers.q20.heightCm}
          error={errors.q20Height}
          onChange={(value) => onChange('heightCm', value)}
        />
        <DecimalField
          id="q20-lila"
          label="Lingkar lengan atas (LILA) (cm)"
          value={answers.q20.lilaCm}
          error={errors.q20Lila}
          onChange={(value) => onChange('lilaCm', value)}
        />
      </div>
    </QuestionCard>
  )
}

function ReviewStep({
  answers,
  errors,
  onEdit,
}: {
  answers: QuestionnaireAnswers
  errors: QuestionnaireErrors
  onEdit: (sectionId: SectionId) => void
}) {
  const consistencyNotice = getConsistencyNotice(answers)
  const incomplete = hasErrors(errors)

  return (
    <div className="space-y-5">
      <div>
        <h2
          id="questionnaire-step-heading"
          tabIndex={-1}
          className="scroll-mt-28 text-2xl font-extrabold tracking-tight text-ink focus:outline-none"
        >
          Tinjau Jawaban
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Periksa kembali seluruh jawaban. Gunakan tombol Ubah untuk memperbaiki
          bagian yang diperlukan.
        </p>
      </div>

      {consistencyNotice ? (
        <div
          role="status"
          className="rounded-card border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950"
        >
          {consistencyNotice}
        </div>
      ) : null}

      {incomplete ? (
        <div
          role="alert"
          className="rounded-card border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-800"
        >
          {REQUIRED_MESSAGE} Masih ada jawaban wajib yang belum lengkap atau
          perlu diperiksa sebelum peninjauan dapat diselesaikan.
        </div>
      ) : null}

      {QUESTION_SECTIONS.map((section) => (
        <Card key={section.id} className="overflow-hidden">
          <div className="border-b border-line bg-surface-muted px-5 py-4">
            <h3 className="text-lg font-bold text-ink">
              Bagian {section.id}: {section.title}
            </h3>
          </div>
          <dl className="divide-y divide-line">
            {section.questionNumbers.map((number) => {
              const question = QUESTIONNAIRE_QUESTIONS.find(
                (item) => item.number === number,
              )

              if (!question) return null

              const answer = formatQuestionAnswer(question, answers)
              const questionErrors = getQuestionErrors(number, errors)
              const errorMessages = Object.values(questionErrors)
              const missingRequired =
                question.required && answer === EMPTY_ANSWER_LABEL

              return (
                <div
                  key={number}
                  className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
                >
                  <div className="min-w-0">
                    <dt className="text-sm font-medium leading-relaxed text-ink">
                      {number}. {question.text}
                    </dt>
                    <dd
                      className={cx(
                        'mt-1.5 text-sm leading-relaxed',
                        missingRequired
                          ? 'font-semibold text-red-700'
                          : 'text-muted',
                      )}
                    >
                      {missingRequired ? 'Wajib belum diisi' : answer}
                    </dd>
                    {!missingRequired && errorMessages.length > 0 ? (
                      <div className="mt-1.5 space-y-1">
                        {errorMessages.map((message) => (
                          <p
                            key={message}
                            role="alert"
                            className="text-xs font-medium text-red-700"
                          >
                            {message}
                          </p>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`Ubah jawaban ${number}`}
                    onClick={() => onEdit(section.id)}
                  >
                    Ubah
                  </Button>
                </div>
              )
            })}
          </dl>
        </Card>
      ))}
    </div>
  )
}

function CompletionView({
  onReview,
  response,
  token,
}: {
  onReview: () => void
  response: CreatedScreeningResponse | null
  token: string | null
}) {
  const result = response?.result ?? null
  const resultStatus = response?.result_status ?? 'not_recorded'

  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          eyebrow="Skrining SIRANI"
          title="Peninjauan selesai"
          description="Jawaban berhasil disimpan ke akunmu. Hasil ini adalah skrining awal, bukan diagnosis."
          badge={<Badge tone="brand">Tersimpan</Badge>}
        />
        <p role="status" className="sr-only">
          Peninjauan selesai. Jawaban berhasil disimpan dan hasil skrining
          ditampilkan di halaman ini.
        </p>

        <Card className="mt-8 p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <CheckIcon className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">
            Skrining berhasil disimpan
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {response?.session.submitted_at
              ? `Disimpan pada ${formatScreeningDate(response.session.submitted_at)}.`
              : 'Data tersimpan di akun ini.'}{' '}
            {response?.duplicate
              ? 'Karena pengiriman ini sudah pernah tersimpan, yang ditampilkan adalah hasil yang tersimpan sebelumnya.'
              : 'Jawaban dapat dilihat kembali di halaman riwayat.'}
          </p>
        </Card>

        <div className="mt-6 space-y-5">
          {resultStatus === 'available' && result ? (
            <>
              {token && response && result.scope_status !== 'out_of_scope' ? (
                <ScreeningExplanationView
                  token={token}
                  screeningId={response.session.id}
                />
              ) : null}
              <ScreeningResultView result={result} />
            </>
          ) : (
            <ScreeningResultStatusNotice
              status={resultStatus === 'unavailable' ? 'unavailable' : 'not_recorded'}
            />
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button variant="secondary" onClick={onReview}>
            Tinjau kembali
          </Button>
          <Link to="/screening/history" className={buttonStyles({ variant: 'secondary' })}>
            Lihat riwayat skrining
          </Link>
          <Link to="/dashboard" className={buttonStyles()}>
            Kembali ke dashboard
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Container>
  )
}

export function ScreeningPage() {
  useDocumentTitle('Kuesioner Skrining — SIRANI')

  const [answers, setAnswers] = useState<QuestionnaireAnswers>(createEmptyAnswers)
  const [stepIndex, setStepIndex] = useState(0)
  const [errors, setErrors] = useState<QuestionnaireErrors>({})
  const [focusTarget, setFocusTarget] = useState<FocusTarget>(null)
  const [completed, setCompleted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [consentRequired, setConsentRequired] = useState(false)
  const [savedResponse, setSavedResponse] = useState<CreatedScreeningResponse | null>(null)
  const clientRequestIdRef = useRef<string | null>(null)
  const submittingRef = useRef(false)
  const { session } = useAuth()

  const isReview = stepIndex === QUESTION_SECTIONS.length
  const currentSection = isReview ? null : QUESTION_SECTIONS[stepIndex]
  const currentStep = steps[stepIndex]
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100)
  const completionErrors = validateQuestionnaire(answers)
  const completionBlocked = hasErrors(completionErrors)

  useEffect(() => {
    if (focusTarget === null) return

    const elementId =
      focusTarget === 'heading'
        ? 'questionnaire-step-heading'
        : `question-${focusTarget}`
    const element = document.getElementById(elementId)
    element?.focus()
    element?.scrollIntoView?.({ block: 'start' })
    setFocusTarget(null)
  }, [focusTarget, stepIndex])

  function clearErrorsFor(questionNumber: QuestionNumber) {
    setErrors((current) => clearQuestionErrors(current, questionNumber))
  }

  function setSingleAnswer(field: SingleAnswerKey, value: string) {
    const questionNumber = Number(field.slice(1)) as QuestionNumber
    setAnswers(
      (current) =>
        ({ ...current, [field]: value }) as QuestionnaireAnswers,
    )
    clearErrorsFor(questionNumber)
  }

  function navigateToStep(target: number) {
    if (target > stepIndex) {
      for (let index = 0; index < target; index += 1) {
        const section = QUESTION_SECTIONS[index]

        if (!section) continue

        const sectionErrors = validateSection(section.id, answers)

        if (hasErrors(sectionErrors)) {
          setStepIndex(index)
          setErrors(sectionErrors)
          setFocusTarget(getFirstErrorQuestion(sectionErrors))
          return
        }
      }
    }

    setErrors({})
    setStepIndex(target)
    setFocusTarget('heading')
  }

  async function submitScreening() {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitError(null)
    setConsentRequired(false)

    const token = session?.access_token
    if (!token) {
      setSubmitError(
        'Sesi autentikasi tidak tersedia. Muat ulang halaman lalu coba lagi.',
      )
      return
    }

    setSubmitting(true)
    try {
      if (!clientRequestIdRef.current) {
        clientRequestIdRef.current = createClientRequestId()
      }
      const created = await createScreening(
        token,
        clientRequestIdRef.current,
        normalizeAnswersToSubmission(answers),
      )
      setSavedResponse(created)
      setCompleted(true)
    } catch (error) {
      if (error instanceof ScreeningApiError && error.status === 403) {
        setConsentRequired(true)
      }
      setSubmitError(
        error instanceof ScreeningApiError
          ? error.message
          : 'Jawaban gagal disimpan. Coba lagi.',
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isReview) {
      navigateToStep(stepIndex + 1)
      return
    }

    if (completionBlocked) {
      const firstQuestion = getFirstErrorQuestion(completionErrors)

      if (firstQuestion) {
        const question = QUESTIONNAIRE_QUESTIONS.find(
          (item) => item.number === firstQuestion,
        )
        const sectionIndex = question
          ? QUESTION_SECTIONS.findIndex(
              (section) => section.id === question.section,
            )
          : -1

        if (question && sectionIndex >= 0) {
          setStepIndex(sectionIndex)
          setErrors(validateSection(question.section, answers))
          setFocusTarget(firstQuestion)
        }
      }

      return
    }

    void submitScreening()
  }

  function handleReviewAgain() {
    setCompleted(false)
    setStepIndex(QUESTION_SECTIONS.length)
    setFocusTarget('heading')
  }

  if (completed) {
    return (
      <CompletionView
        onReview={handleReviewAgain}
        response={savedResponse}
        token={session?.access_token ?? null}
      />
    )
  }

  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <PageHeader
          eyebrow="Skrining SIRANI"
          title="Kuesioner Skrining Awal"
          description="Jawab pertanyaan sesuai keadaanmu. Jawaban disimpan ke akunmu setelah peninjauan selesai."
          badge={<Badge tone="warning">Bukan diagnosis</Badge>}
        />

        <Card className="mt-8 border-brand-200 bg-brand-50/60 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-soft">
              <ShieldCheckIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Petunjuk pengisian
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Kuesioner ini diisi oleh remaja putri. Pilih jawaban yang paling
                sesuai dengan keadaan kamu. Untuk pertanyaan dengan pilihan
                lebih dari satu, ikuti petunjuk pada pertanyaan. Kuesioner ini
                bukan alat diagnosis anemia.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Jawaban hanya berada di halaman ini selama sesi berlangsung.
                Memuat ulang halaman akan menghapus jawaban yang belum dikirim.
              </p>
            </div>
          </div>
        </Card>

        <Card className="mt-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              Langkah {stepIndex + 1} dari {steps.length}
            </p>
            <p className="text-xs font-medium text-muted">{progress}%</p>
          </div>
          <div
            role="progressbar"
            aria-label="Progres kuesioner"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={stepIndex + 1}
            aria-valuetext={`Langkah ${stepIndex + 1} dari ${steps.length}`}
            className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted"
          >
            <div
              className="h-full rounded-full bg-brand-700 transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <nav aria-label="Langkah kuesioner" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {steps.map((step, index) => {
              const active = stepIndex === index
              const passed = index < stepIndex

              return (
                <button
                  key={step.id}
                  type="button"
                  aria-current={active ? 'step' : undefined}
                  aria-label={
                    step.id === 'review'
                      ? 'Langkah 6: Tinjau Jawaban'
                      : `Bagian ${step.id}: ${step.title}`
                  }
                  onClick={() => navigateToStep(index)}
                  className={cx(
                    'flex min-h-14 items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
                    active
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : passed
                        ? 'border-brand-200 bg-brand-50 text-brand-900 hover:bg-brand-100'
                        : 'border-line bg-white text-muted hover:border-brand-200 hover:bg-brand-50',
                  )}
                >
                  <span
                    className={cx(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.7rem]',
                      active
                        ? 'bg-white/20 text-white'
                        : passed
                          ? 'bg-brand-200 text-brand-900'
                          : 'bg-surface-muted text-muted',
                    )}
                  >
                    {index + 1}
                  </span>
                  <span>{step.shortLabel}</span>
                </button>
              )
            })}
          </nav>
        </Card>

        <form noValidate onSubmit={handleSubmit} className="mt-6">
          {isReview ? (
            <ReviewStep
              answers={answers}
              errors={completionErrors}
              onEdit={(sectionId) => {
                const index = QUESTION_SECTIONS.findIndex(
                  (section) => section.id === sectionId,
                )

                if (index >= 0) {
                  navigateToStep(index)
                }
              }}
            />
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  Bagian {currentSection?.id}
                </p>
                <h2
                  id="questionnaire-step-heading"
                  tabIndex={-1}
                  className="mt-1 scroll-mt-28 text-2xl font-extrabold tracking-tight text-ink focus:outline-none"
                >
                  {currentStep?.title}
                </h2>
                {currentSection?.instruction ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {currentSection.instruction}
                  </p>
                ) : null}
              </div>

              {QUESTIONNAIRE_QUESTIONS.filter(
                (question) => question.section === currentSection?.id,
              ).map((question) => {
                if (question.kind === 'single') {
                  return (
                    <SingleQuestionCard
                      key={question.number}
                      question={question}
                      value={answers[question.field]}
                      error={getQuestionErrors(question.number, errors)[
                        question.field
                      ]}
                      onChange={(value) =>
                        setSingleAnswer(question.field, value)
                      }
                    />
                  )
                }

                if (question.kind === 'age') {
                  return (
                    <AgeQuestionCard
                      key={question.number}
                      question={question}
                      answers={answers}
                      errors={errors}
                      onChange={(value) => {
                        setAnswers((current) => ({ ...current, q1: value }))
                        clearErrorsFor(1)
                      }}
                    />
                  )
                }

                if (question.kind === 'firstMenstruation') {
                  return (
                    <FirstMenstruationQuestionCard
                      key={question.number}
                      question={question}
                      answers={answers}
                      error={errors.q3}
                      onChange={(value) => {
                        setAnswers((current) => ({ ...current, q3: value }))
                        clearErrorsFor(3)
                      }}
                    />
                  )
                }

                if (question.kind === 'hb') {
                  return (
                    <HbQuestionCard
                      key={question.number}
                      question={question}
                      answers={answers}
                      errors={errors}
                      onHbChange={(value) => {
                        setAnswers((current) => ({
                          ...current,
                          q19: { ...current.q19, hb: value },
                        }))
                        clearErrorsFor(19)
                      }}
                      onDateChange={(value) => {
                        setAnswers((current) => ({
                          ...current,
                          q19: { ...current.q19, examinationDate: value },
                        }))
                        clearErrorsFor(19)
                      }}
                    />
                  )
                }

                return (
                  <MeasurementQuestionCard
                    key={question.number}
                    question={question}
                    answers={answers}
                    errors={errors}
                    onChange={(field, value) => {
                      setAnswers((current) => ({
                        ...current,
                        q20: { ...current.q20, [field]: value },
                      }))
                      clearErrorsFor(20)
                    }}
                  />
                )
              })}

              {currentSection ? (
                <Card className="border-brand-100 bg-white p-4">
                  <div className="flex items-start gap-3">
                    <ClipboardCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                    <p className="text-xs leading-relaxed text-muted">
                      Pertanyaan bertanda Wajib harus dijawab sebelum bagian
                      berikutnya. Pengiriman ke akunmu terjadi setelah kamu
                      menekan tombol penyelesaian di halaman tinjauan.
                    </p>
                  </div>
                </Card>
              ) : null}
            </div>
          )}

          {isReview && submitError ? (
            <div
              role="alert"
              className="mt-6 flex flex-col gap-3 rounded-card border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-red-800">
                  Jawaban belum tersimpan
                </p>
                <p className="mt-1 text-sm leading-relaxed text-red-800/80">
                  {submitError}
                </p>
                {consentRequired ? (
                  <Link
                    to="/consent?next=/screening"
                    className="mt-2 inline-flex text-sm font-semibold text-red-800 underline"
                  >
                    Buka halaman persetujuan
                  </Link>
                ) : null}
              </div>
              <Button
                variant="secondary"
                disabled={submitting}
                onClick={() => void submitScreening()}
              >
                Coba kirim lagi
              </Button>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="secondary"
              disabled={stepIndex === 0 || submitting}
              onClick={() => navigateToStep(stepIndex - 1)}
            >
              <ArrowLeftIcon className="h-4 w-4" />
              Sebelumnya
            </Button>
            <Button
              type="submit"
              disabled={isReview ? (completionBlocked || submitting) : false}
            >
              {isReview
                ? submitting
                  ? 'Menyimpan...'
                  : 'Selesaikan peninjauan'
                : stepIndex === QUESTION_SECTIONS.length - 1
                  ? 'Tinjau jawaban'
                  : 'Lanjut'}
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </Container>
  )
}
