import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import {
  createClientRequestId,
  createScreeningV2,
  getScreeningV2Detail,
  ScreeningV2ApiError,
  type CreatedScreeningV2Response,
} from '../features/screening/v2/api'
import {
  clearLastResult,
  clearV2Draft,
  loadLastResult,
  loadV2Draft,
  saveLastResult,
  saveV2Draft,
} from '../features/screening/v2/draft'
import { ScreeningV2ExplanationView } from '../features/screening/v2/ScreeningV2ExplanationView'
import { ScreeningV2ResultView } from '../features/screening/v2/ScreeningV2ResultView'
import {
  SCREENING_V2_AGE_OPTION_NOT_YET,
  SCREENING_V2_GROUPS,
  SCREENING_V2_QUESTIONS,
  type ScreeningV2Question,
} from '../features/screening/v2/questionnaire'
import {
  firstGroupWithErrors,
  hasV2Errors,
  validateV2All,
  validateV2Group,
  type V2Answers,
  type V2Errors,
} from '../features/screening/v2/validation'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const FIELD_CLASS =
  'mt-2 flex items-start gap-3 rounded-card border border-line bg-white px-3 py-2.5 text-sm text-ink'

function QuestionField({
  question,
  value,
  error,
  onChange,
}: {
  question: ScreeningV2Question
  value: string | number | undefined
  error: string | undefined
  onChange: (value: string | number | undefined) => void
}) {
  if (question.type === 'age_years') {
    return (
      <fieldset id={question.id} tabIndex={-1} className="scroll-mt-24">
        <legend className="text-sm font-semibold leading-relaxed text-ink">
          {question.number}. {question.prompt}
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <label htmlFor={`${question.id}-age`} className={FIELD_CLASS}>
            <span className="shrink-0">Usia (tahun)</span>
            <input
              id={`${question.id}-age`}
              type="number"
              inputMode="numeric"
              min={0}
              value={typeof value === 'number' ? String(value) : ''}
              onChange={(event) => {
                const raw = event.target.value
                if (raw === '') {
                  onChange(undefined)
                  return
                }
                const parsed = Number(raw)
                onChange(Number.isFinite(parsed) ? parsed : undefined)
              }}
              className="h-9 w-full rounded-card border border-line px-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            />
          </label>
          <label
            htmlFor={`${question.id}-not-yet`}
            className={FIELD_CLASS}
          >
            <input
              id={`${question.id}-not-yet`}
              type="checkbox"
              checked={value === SCREENING_V2_AGE_OPTION_NOT_YET}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? SCREENING_V2_AGE_OPTION_NOT_YET
                    : undefined,
                )
              }
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-line text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500"
            />
            <span>{SCREENING_V2_AGE_OPTION_NOT_YET}</span>
          </label>
        </div>
        {error ? (
          <p role="alert" className="mt-2 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </fieldset>
    )
  }

  return (
    <fieldset id={question.id} tabIndex={-1} className="scroll-mt-24">
      <legend className="text-sm font-semibold leading-relaxed text-ink">
        {question.number}. {question.prompt}
      </legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {question.options.map((option, index) => {
          const optionId = `${question.id}-opt-${index}`
          return (
            <label key={option} htmlFor={optionId} className={FIELD_CLASS}>
              <input
                id={optionId}
                type="radio"
                name={question.id}
                value={option}
                checked={value === option}
                onChange={() => onChange(option)}
                className="mt-0.5 h-5 w-5 shrink-0 border-line text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500"
              />
              <span>{option}</span>
            </label>
          )
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}

export function ScreeningV2Page() {
  useDocumentTitle('Kuesioner Skrining — SIRANI')

  const { session } = useAuth()
  const userId = session?.user.id ?? ''

  const [answers, setAnswers] = useState<V2Answers>({})
  const [stepIndex, setStepIndex] = useState(0)
  const [errors, setErrors] = useState<V2Errors>({})
  const [hydratedFor, setHydratedFor] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [consentRequired, setConsentRequired] = useState(false)
  const [savedResponse, setSavedResponse] =
    useState<CreatedScreeningV2Response | null>(null)
  const clientRequestIdRef = useRef<string | null>(null)
  const submittingRef = useRef(false)
  const previousUserIdRef = useRef<string | null>(null)
  const hydrated = hydratedFor === userId

  useEffect(() => {
    let active = true
    async function hydrate() {
      if (!userId) {
        if (active) setHydratedFor('')
        return
      }
      setHydratedFor(null)
      // Isolasi antar-akun: saat userId berubah, bersihkan state pengguna
      // sebelumnya sebelum memuat draft/hasil milik pengguna baru.
      if (previousUserIdRef.current !== userId) {
        previousUserIdRef.current = userId
        clientRequestIdRef.current = null
        setAnswers({})
        setStepIndex(0)
        setErrors({})
        setSavedResponse(null)
        setSubmitError(null)
        setConsentRequired(false)
      }
      const draft = loadV2Draft(userId)
      if (draft) {
        if (active) {
          setAnswers(draft.answers)
          setStepIndex(
            Math.min(
              Math.max(0, draft.stepIndex),
              SCREENING_V2_GROUPS.length - 1,
            ),
          )
          clientRequestIdRef.current = draft.clientRequestId
          setHydratedFor(userId)
        }
        return
      }
      // Pulihkan hasil terakhir setelah reload (tanpa memanggil AI di sini;
      // narasi dimuat oleh komponen penjelasan setelah hasil tersimpan).
      const lastSessionId = loadLastResult(userId)
      const token = session?.access_token
      if (lastSessionId && token) {
        try {
          const detail = await getScreeningV2Detail(token, lastSessionId)
          if (active) {
            setSavedResponse({
              session: detail.session,
              result: detail.result,
              result_status: detail.result_status,
            })
          }
        } catch {
          clearLastResult(userId)
        }
      }
      if (active) setHydratedFor(userId)
    }
    void hydrate()
    return () => {
      active = false
    }
  }, [userId, session?.access_token])

  useEffect(() => {
    if (!hydrated || !userId || savedResponse) return
    if (!clientRequestIdRef.current) {
      clientRequestIdRef.current = createClientRequestId()
    }
    saveV2Draft(userId, {
      answers,
      stepIndex,
      clientRequestId: clientRequestIdRef.current,
    })
  }, [hydrated, userId, answers, stepIndex, savedResponse])

  function setAnswer(id: string, value: string | number | undefined) {
    setAnswers((current) => ({ ...current, [id]: value }))
    setErrors((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  async function submitScreening() {
    if (submittingRef.current) return
    const token = session?.access_token
    if (!token) {
      setSubmitError(
        'Sesi autentikasi tidak tersedia. Muat ulang halaman lalu coba lagi.',
      )
      return
    }
    const allErrors = validateV2All(answers)
    if (hasV2Errors(allErrors)) {
      setErrors(allErrors)
      setStepIndex(firstGroupWithErrors(allErrors))
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setSubmitError(null)
    setConsentRequired(false)
    try {
      if (!clientRequestIdRef.current) {
        clientRequestIdRef.current = createClientRequestId()
      }
      const created = await createScreeningV2(
        token,
        clientRequestIdRef.current,
        answers,
      )
      setSavedResponse(created)
      clearV2Draft(userId)
      if (userId) saveLastResult(userId, created.session.id)
    } catch (error) {
      if (error instanceof ScreeningV2ApiError && error.status === 403) {
        setConsentRequired(true)
      }
      setSubmitError(
        error instanceof ScreeningV2ApiError
          ? error.message
          : 'Jawaban gagal disimpan. Coba lagi.',
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  function handleNext() {
    const group = SCREENING_V2_GROUPS[stepIndex] ?? SCREENING_V2_GROUPS[0]!
    const groupErrors = validateV2Group(group.id, answers)
    if (hasV2Errors(groupErrors)) {
      setErrors(groupErrors)
      return
    }
    if (stepIndex < SCREENING_V2_GROUPS.length - 1) {
      setErrors({})
      setStepIndex(stepIndex + 1)
      return
    }
    const allErrors = validateV2All(answers)
    if (hasV2Errors(allErrors)) {
      setErrors(allErrors)
      setStepIndex(firstGroupWithErrors(allErrors))
      return
    }
    void submitScreening()
  }

  function handleBack() {
    if (stepIndex === 0) return
    setErrors({})
    setStepIndex(stepIndex - 1)
  }

  function handleNewScreening() {
    if (userId) {
      clearLastResult(userId)
      clearV2Draft(userId)
    }
    clientRequestIdRef.current = createClientRequestId()
    setSavedResponse(null)
    setAnswers({})
    setStepIndex(0)
    setErrors({})
    setSubmitError(null)
    setConsentRequired(false)
  }

  if (savedResponse) {
    const result = savedResponse.result
    return (
      <Container className="py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <PageHeader
            eyebrow="Skrining SIRANI"
            title="Peninjauan selesai"
            description="Jawaban berhasil disimpan ke akunmu. Hasil ini bukan diagnosis."
          />
          <Card className="mt-8 p-6">
            <h2 className="text-xl font-bold text-ink">
              Skrining berhasil disimpan
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {savedResponse.duplicate
                ? 'Karena pengiriman ini sudah pernah tersimpan, yang ditampilkan adalah hasil yang tersimpan sebelumnya.'
                : 'Jawaban dapat dilihat kembali di halaman riwayat.'}
            </p>
          </Card>
          <div className="mt-6 space-y-5">
            {savedResponse.result_status === 'available' && result ? (
              <>
                {session?.access_token ? (
                  <ScreeningV2ExplanationView
                    token={session.access_token}
                    screeningId={savedResponse.session.id}
                  />
                ) : null}
                <ScreeningV2ResultView result={result} />
              </>
            ) : (
              <Card role="status" className="p-5 text-sm text-muted">
                Hasil belum tersedia untuk sesi ini.
              </Card>
            )}
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button variant="secondary" onClick={handleNewScreening}>
              Isi skrining baru
            </Button>
            <Link
              to="/screening/history"
              className="inline-flex h-11 items-center justify-center rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink"
            >
              Lihat riwayat skrining
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex h-11 items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white"
            >
              Kembali ke dashboard
            </Link>
          </div>
        </div>
      </Container>
    )
  }

  if (!hydrated) {
    return (
      <Container className="py-10 sm:py-14">
        <p role="status" className="text-sm text-muted">
          Memuat kuesioner...
        </p>
      </Container>
    )
  }

  const group = SCREENING_V2_GROUPS[stepIndex] ?? SCREENING_V2_GROUPS[0]!
  const questions = SCREENING_V2_QUESTIONS.filter(
    (question) => question.group === group.id,
  )
  const progress = Math.round(
    ((stepIndex + 1) / SCREENING_V2_GROUPS.length) * 100,
  )
  const isLast = stepIndex === SCREENING_V2_GROUPS.length - 1

  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          eyebrow="Skrining SIRANI"
          title="Kuesioner Skrining Awal"
          description="Pilih jawaban yang paling sesuai. Ini skrining awal untuk mengenali faktor yang perlu diperhatikan, bukan diagnosis."
        />

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>
              Kelompok {stepIndex + 1} dari {SCREENING_V2_GROUPS.length}
            </span>
            <span>{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
          >
            <div
              className="h-full rounded-full bg-brand-600"
              style={{ width: `${progress}%` }}
            />
          </div>
          <ol className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {SCREENING_V2_GROUPS.map((item, index) => (
              <li
                key={item.id}
                className={
                  index === stepIndex
                    ? 'rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-800'
                    : 'rounded-full bg-surface-muted px-2.5 py-1 text-muted'
                }
              >
                {index + 1}. {item.label}
              </li>
            ))}
          </ol>
        </div>

        <Card className="mt-6 p-5 sm:p-6">
          <h2 id="questionnaire-step-heading" tabIndex={-1} className="text-lg font-bold text-ink">
            {group.label}
          </h2>
          <form
            noValidate
            className="mt-5 space-y-6"
            onSubmit={(event) => {
              event.preventDefault()
              handleNext()
            }}
          >
            {questions.map((question) => (
              <QuestionField
                key={question.id}
                question={question}
                value={answers[question.id]}
                error={errors[question.id]}
                onChange={(value) => setAnswer(question.id, value)}
              />
            ))}

            {submitError ? (
              <div
                role="alert"
                className="rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                {submitError}
                {consentRequired ? (
                  <div className="mt-2">
                    <Link
                      to="/consent?next=/screening"
                      className="font-semibold underline"
                    >
                      Buka halaman persetujuan
                    </Link>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="secondary"
                disabled={stepIndex === 0 || submitting}
                onClick={handleBack}
              >
                Sebelumnya
              </Button>
              <Button type="submit" disabled={submitting} aria-busy={submitting}>
                {submitting
                  ? 'Menyimpan...'
                  : isLast
                    ? 'Kirim jawaban'
                    : 'Berikutnya'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </Container>
  )
}