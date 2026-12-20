import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import {
  getScreeningV2Detail,
  ScreeningV2ApiError,
  type V2AnswerRow,
  type V2ScreeningDetailResponse,
} from '../features/screening/v2/api'
import { ScreeningV2ExplanationView } from '../features/screening/v2/ScreeningV2ExplanationView'
import { ScreeningV2ResultView } from '../features/screening/v2/ScreeningV2ResultView'
import {
  SCREENING_V2_GROUPS,
  SCREENING_V2_QUESTION_BY_NUMBER,
} from '../features/screening/v2/questionnaire'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

function formatDate(value: string | null): string {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function answerValue(row: V2AnswerRow | undefined): string {
  if (!row) return 'Tidak diisi'
  if (row.answer_text && row.answer_text.trim()) return row.answer_text
  if (row.numeric_value !== null && row.numeric_value !== undefined) {
    return `${row.numeric_value}${row.unit ? ` ${row.unit}` : ''}`
  }
  if (row.answer_code) return row.answer_code
  return 'Tidak diisi'
}

function AnswerSection({ detail }: { detail: V2ScreeningDetailResponse }) {
  const byId = new Map<string, V2AnswerRow>()
  const byNumber = new Map<number, V2AnswerRow>()
  for (const row of detail.answers) {
    if (row.question_id) byId.set(row.question_id, row)
    byNumber.set(row.question_number, row)
  }

  return (
    <div className="space-y-5">
      {SCREENING_V2_GROUPS.map((group) => (
        <Card key={group.id} className="overflow-hidden">
          <div className="border-b border-line bg-surface-muted px-5 py-4">
            <h2 className="text-lg font-bold text-ink">{group.label}</h2>
          </div>
          <dl className="divide-y divide-line">
            {group.questionNumbers.map((number) => {
              const question = SCREENING_V2_QUESTION_BY_NUMBER.get(number)
              if (!question) return null
              const row =
                byId.get(question.id) ?? byNumber.get(question.number)
              return (
                <div
                  key={question.id}
                  className="grid gap-1 px-5 py-4 sm:grid-cols-[minmax(12rem,20rem)_minmax(0,1fr)] sm:gap-4"
                >
                  <dt className="text-sm leading-relaxed text-ink">
                    <span className="font-semibold">{question.number}.</span>{' '}
                    {question.prompt}
                  </dt>
                  <dd className="text-sm leading-relaxed text-muted">
                    {answerValue(row)}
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

  const [detail, setDetail] = useState<V2ScreeningDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token || !id) return
    setLoading(true)
    setError(null)
    try {
      setDetail(await getScreeningV2Detail(token, id))
    } catch (loadError) {
      setError(
        loadError instanceof ScreeningV2ApiError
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
            description={`Disimpan pada ${formatDate(detail.session.submitted_at)}. Hasil ini bukan diagnosis.`}
            badge={<Badge tone="neutral">Hanya milikmu</Badge>}
          />

          {detail.result_status === 'available' && detail.result ? (
            <>
              {token ? (
                <ScreeningV2ExplanationView
                  token={token}
                  screeningId={detail.session.id}
                />
              ) : null}
              <ScreeningV2ResultView result={detail.result} />
            </>
          ) : (
            <Card role="status" className="p-5 text-sm text-muted">
              {detail.result_status === 'unavailable'
                ? 'Hasil untuk sesi ini tidak tersedia atau tidak didukung.'
                : 'Hasil belum tercatat untuk sesi ini.'}
            </Card>
          )}

          <AnswerSection detail={detail} />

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