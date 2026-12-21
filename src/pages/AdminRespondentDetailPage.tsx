import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { PageHeader } from '../components/ui/PageHeader'
import { PageLoading } from '../components/layout/PageLoading'
import { useAuth } from '../features/auth/auth-context'
import {
  AdminApiError,
  getRespondentDetail,
  type RespondentAnswer,
  type RespondentDetail,
} from '../features/admin/api'
import { ScreeningV2ResultView } from '../features/screening/v2/ScreeningV2ResultView'
import { FACTOR_RULES } from '../features/screening/v2/rule-engine'
import {
  SCREENING_V2_GROUPS,
  SCREENING_V2_QUESTION_BY_NUMBER,
} from '../features/screening/v2/questionnaire'
import type { ScreeningV2Result } from '../features/screening/v2/result-contract'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const FACTOR_LABELS = new Map(
  FACTOR_RULES.map((rule) => [rule.factor_id, rule.label]),
)

function formatDate(value: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID')
}

function answerValue(answer: RespondentAnswer | undefined): string {
  if (!answer) return 'Tidak diisi'
  if (answer.answer_text && answer.answer_text.trim()) return answer.answer_text
  if (answer.numeric_value !== null && answer.numeric_value !== undefined) {
    return `${answer.numeric_value}${answer.unit ? ` ${answer.unit}` : ''}`
  }
  if (answer.answer_code) return answer.answer_code
  return 'Tidak diisi'
}

export function AdminRespondentDetailPage() {
  useDocumentTitle('Detail Siswi - Dashboard Admin SIRANI')

  const { sessionId = '' } = useParams()
  const { session } = useAuth()
  const token = session?.access_token ?? ''
  const [detail, setDetail] = useState<RespondentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!token || !sessionId) return
    setLoading(true)
    setError('')
    try {
      setDetail(await getRespondentDetail(token, sessionId))
    } catch (caught) {
      setError(
        caught instanceof AdminApiError
          ? caught.message
          : 'Gagal memuat detail siswi',
      )
    } finally {
      setLoading(false)
    }
  }, [token, sessionId])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) return <PageLoading />

  if (error || !detail) {
    return (
      <Container className="py-10 sm:py-12">
        <Card role="alert" className="p-5 text-sm text-red-800">
          {error || 'Data tidak ditemukan'}
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Coba lagi
            </Button>
            <Link
              to="/admin"
              className="inline-flex items-center text-sm font-semibold text-brand-700 underline"
            >
              Kembali ke daftar
            </Link>
          </div>
        </Card>
      </Container>
    )
  }

  const byId = new Map<string, RespondentAnswer>()
  const byNumber = new Map<number, RespondentAnswer>()
  for (const answer of detail.answers) {
    if (answer.question_id) byId.set(answer.question_id, answer)
    byNumber.set(answer.question_number, answer)
  }
  const resultV2 =
    detail.result_status === 'available' && detail.result
      ? (detail.result as ScreeningV2Result)
      : null

  return (
    <Container className="py-10 sm:py-12">
      <PageHeader
        eyebrow="Admin · Detail"
        title="Data Siswi"
        description="Tampilan baca-saja. Jawaban dan hasil ditampilkan apa adanya tanpa perhitungan ulang."
      />

      <div className="mt-8 space-y-6">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-muted">
            ID sesi {detail.session.id}
          </p>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Status</dt>
              <dd className="font-medium text-ink">{detail.session.status}</dd>
            </div>
            <div>
              <dt className="text-muted">Waktu pengisian</dt>
              <dd className="font-medium text-ink">
                {formatDate(detail.session.submitted_at ?? detail.session.created_at)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Versi kuesioner</dt>
              <dd className="font-medium text-ink">
                {detail.session.questionnaire_version ?? '-'}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Versi ruleset</dt>
              <dd className="font-medium text-ink">
                {detail.session.ruleset_version ?? '-'}
              </dd>
            </div>
          </dl>
        </Card>

        {detail.explanation ? (
          <Card className="p-5">
            <h2 className="text-lg font-bold text-ink">
              Narasi penjelasan AI tersimpan
            </h2>
            {detail.explanation.explanation.summary ? (
              <p className="mt-2 text-sm leading-relaxed text-ink">
                {detail.explanation.explanation.summary}
              </p>
            ) : null}
            {detail.explanation.explanation.factors_narrated?.length ? (
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
                {detail.explanation.explanation.factors_narrated.map((item) => (
                  <li key={item.factor_id}>
                    <p className="font-semibold text-ink">
                      {FACTOR_LABELS.get(item.factor_id) ?? item.factor_id}
                    </p>
                    <p className="mt-1">{item.explanation}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            {detail.explanation.explanation.disclaimer ? (
              <p className="mt-4 rounded-card bg-surface-muted px-3.5 py-3 text-xs leading-relaxed text-muted">
                {detail.explanation.explanation.disclaimer}
              </p>
            ) : null}
          </Card>
        ) : null}

        {resultV2 ? (
          <ScreeningV2ResultView result={resultV2} />
        ) : (
          <Card role="status" className="p-5 text-sm text-muted">
            {detail.result_status === 'unavailable'
              ? 'Hasil untuk sesi ini tidak tersedia atau tidak didukung.'
              : 'Hasil belum tercatat untuk sesi ini.'}
          </Card>
        )}

        {SCREENING_V2_GROUPS.map((group) => (
          <Card key={group.id} className="overflow-x-auto p-0">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-lg font-semibold text-ink">{group.label}</h2>
            </div>
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">No</th>
                  <th className="px-4 py-3">Pertanyaan</th>
                  <th className="px-4 py-3">Jawaban</th>
                </tr>
              </thead>
              <tbody>
                {group.questionNumbers.map((number) => {
                  const question = SCREENING_V2_QUESTION_BY_NUMBER.get(number)
                  if (!question) return null
                  const answer =
                    byId.get(question.id) ?? byNumber.get(question.number)
                  return (
                    <tr key={question.id} className="border-b border-line/60">
                      <td className="px-4 py-3 text-muted">{question.number}</td>
                      <td className="px-4 py-3 text-ink">{question.prompt}</td>
                      <td className="px-4 py-3 text-ink">{answerValue(answer)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
        ))}

        <Link
          to="/admin"
          className="inline-flex text-sm font-semibold text-brand-700 underline"
        >
          Kembali ke daftar
        </Link>
      </div>
    </Container>
  )
}