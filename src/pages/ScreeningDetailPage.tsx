import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { ShieldCheckIcon } from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import {
  getScreening,
  ScreeningApiError,
  type ScreeningAnswerRow,
  type ScreeningDetailResponse,
} from '../features/screening/api'
import { ScreeningExplanationView } from '../features/screening/ScreeningExplanationView'
import {
  ScreeningResultStatusNotice,
  ScreeningResultView,
} from '../features/screening/ScreeningResultView'
import {
  answersFromRows,
  formatQuestionAnswer,
  getQuestion,
  QUESTIONNAIRE_VERSION,
  QUESTION_SECTIONS,
} from '../features/screening/questionnaire'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

function legacyAnswerValue(row: ScreeningAnswerRow): string {
  if (row.answer_text?.trim()) return row.answer_text
  if (row.answer_code) return row.answer_code
  if (row.numeric_value !== null) {
    return `${row.numeric_value}${row.unit ? ` ${row.unit}` : ''}`
  }
  return 'Tidak diisi'
}

function LegacyAnswerList({ answers }: { answers: readonly ScreeningAnswerRow[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line bg-surface-muted px-5 py-4">
        <h2 className="text-lg font-bold text-ink">Jawaban versi lama</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Sesi ini disimpan dengan versi kuesioner lama. Jawaban ditampilkan apa
          adanya tanpa dipetakan ke pertanyaan versi saat ini.
        </p>
      </div>
      {answers.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted">Tidak ada jawaban tersimpan.</p>
      ) : (
        <dl className="divide-y divide-line">
          {answers.map((row, index) => (
            <div
              key={`${row.question_number}-${row.sub_field}-${index}`}
              className="grid gap-1 px-5 py-4 sm:grid-cols-[minmax(10rem,18rem)_minmax(0,1fr)] sm:gap-4"
            >
              <dt className="text-sm leading-relaxed text-ink">
                Pertanyaan {row.question_number}
                {row.sub_field ? ` (${row.sub_field})` : ''}
              </dt>
              <dd className="text-sm leading-relaxed text-muted">
                {legacyAnswerValue(row)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  )
}

function formatDate(value: string | null): string {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function AnswerList({ detail }: { detail: ScreeningDetailResponse }) {
  const answers = answersFromRows(detail.answers)

  return (
    <div className="space-y-5">
      {QUESTION_SECTIONS.map((section) => (
        <Card key={section.id} className="overflow-hidden">
          <div className="border-b border-line bg-surface-muted px-5 py-4">
            <h2 className="text-lg font-bold text-ink">
              Bagian {section.id}: {section.title}
            </h2>
          </div>
          <dl className="divide-y divide-line">
            {section.questionNumbers.map((number) => {
              const question = getQuestion(number)
              if (!question) return null

              const answer = formatQuestionAnswer(question, answers)
              const content: ReactNode =
                answer === 'Tidak diisi' ? (
                  <span className="font-medium text-muted">Tidak diisi</span>
                ) : (
                  answer
                )

              return (
                <div
                  key={number}
                  className="grid gap-1 px-5 py-4 sm:grid-cols-[minmax(10rem,18rem)_minmax(0,1fr)] sm:gap-4"
                >
                  <dt className="text-sm leading-relaxed text-ink">
                    <span className="font-semibold">{number}.</span>{' '}
                    {question.text}
                  </dt>
                  <dd className="text-sm leading-relaxed text-muted">
                    {content}
                  </dd>
                </div>
              )
            })}
          </dl>
        </Card>
      ))}
    </div>
  )
}

export function ScreeningDetailPage() {
  useDocumentTitle('Detail Skrining — SIRANI')

  const { id } = useParams<{ id: string }>()
  const { session } = useAuth()
  const token = session?.access_token

  const [detail, setDetail] = useState<ScreeningDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token || !id) return
    setLoading(true)
    setError(null)
    try {
      const response = await getScreening(token, id)
      setDetail(response)
    } catch (loadError) {
      setError(
        loadError instanceof ScreeningApiError
          ? loadError.message
          : 'Gagal memuat detail skrining.',
      )
    } finally {
      setLoading(false)
    }
  }, [token, id])

  useEffect(() => {
    void load()
  }, [load])

  const backLabel = '← Kembali ke riwayat'

  return (
    <Container className="py-10 sm:py-14">
      <Link
        to="/screening/history"
        className="inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
      >
        {backLabel}
      </Link>

      {loading ? (
        <div className="mt-6">
          <Card role="status" className="p-6 text-sm text-muted">
            Memuat detail...
          </Card>
        </div>
      ) : error ? (
        <div className="mt-6">
          <Card role="alert" className="p-6">
            <p className="text-sm font-semibold text-red-800">{error}</p>
            <Button className="mt-4" onClick={() => void load()}>
              Coba muat ulang
            </Button>
          </Card>
        </div>
      ) : detail ? (
        <div className="mt-6 space-y-5">
          <PageHeader
            eyebrow="Skrining SIRANI"
            title="Detail Skrining"
            description={`Disimpan pada ${formatDate(detail.session.submitted_at)}. SIRANI tidak menampilkan interpretasi atau kategori risiko.`}
            badge={<Badge tone="neutral">Hanya milikmu</Badge>}
          />

          {detail.result_status === 'available' && detail.result ? (
            <>
              {token && detail.result.scope_status !== 'out_of_scope' ? (
                <ScreeningExplanationView
                  token={token}
                  screeningId={detail.session.id}
                />
              ) : null}
              <ScreeningResultView result={detail.result} />
            </>
          ) : (
            <ScreeningResultStatusNotice
              status={
                detail.result_status === 'unavailable'
                  ? 'unavailable'
                  : 'not_recorded'
              }
            />
          )}

          <Card className="flex items-start gap-4 border-brand-200 bg-brand-50/60 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-soft">
              <ShieldCheckIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Jawaban yang pernah kamu berikan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Ini adalah catatan jawaban mentah, bukan hasil diagnosis. Jika
                kamu perlu interpretasi, konsultasikan dengan tenaga kesehatan.
              </p>
            </div>
          </Card>

          {detail.session.questionnaire_version === QUESTIONNAIRE_VERSION ? (
            <AnswerList detail={detail} />
          ) : (
            <LegacyAnswerList answers={detail.answers} />
          )}

          <div className="pt-1">
            <Link
              to="/screening/history"
              className="inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              {backLabel}
            </Link>
          </div>
        </div>
      ) : null}
    </Container>
  )
}