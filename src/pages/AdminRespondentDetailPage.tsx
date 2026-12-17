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
  type RespondentDetail,
} from '../features/admin/api'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

function formatDate(value: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID')
}

function answerValue(answer: RespondentDetail['answers'][number]): string {
  if (answer.answer_text) return answer.answer_text
  if (answer.numeric_value !== null && answer.numeric_value !== undefined) {
    return `${answer.numeric_value}${answer.unit ? ` ${answer.unit}` : ''}`
  }
  return answer.answer_code ?? '-'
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

  const result =
    detail.result && typeof detail.result === 'object'
      ? (detail.result as Record<string, unknown>)
      : null
  const findings = Array.isArray(result?.findings)
    ? (result?.findings as unknown[]).map(String)
    : []

  return (
    <Container className="py-10 sm:py-12">
      <PageHeader
        eyebrow="Admin · Detail"
        title={detail.session.user_id ? 'Data Siswi' : 'Detail'}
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
                {formatDate(
                  detail.session.submitted_at ?? detail.session.created_at,
                )}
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

        <Card className="p-5">
          <h2 className="text-lg font-semibold text-ink">Hasil skrining</h2>
          {detail.result_status === 'available' && result ? (
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Ringkasan</dt>
                <dd className="font-medium text-ink">
                  {String(result.screening_summary ?? '-')}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Scope</dt>
                <dd className="font-medium text-ink">
                  {String(result.scope_status ?? '-')}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Assessment Hb</dt>
                <dd className="font-medium text-ink">
                  {String(result.hb_assessment ?? '-')}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Tindak lanjut</dt>
                <dd className="font-medium text-ink">
                  {String(result.follow_up ?? '-')}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">Temuan</dt>
                <dd className="font-medium text-ink">
                  {findings.length ? findings.join(', ') : 'Tidak ada'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-muted">
              {detail.result_status === 'unavailable'
                ? 'Hasil tidak tersedia atau tidak didukung.'
                : 'Belum ada hasil tersimpan.'}
            </p>
          )}
        </Card>

        <Card className="overflow-x-auto p-0">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-lg font-semibold text-ink">
              Jawaban kuesioner ({detail.answers.length})
            </h2>
          </div>
          {detail.answers.length === 0 ? (
            <p className="p-5 text-sm text-muted">Belum ada jawaban tersimpan.</p>
          ) : (
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">No</th>
                  <th className="px-4 py-3">Sub-field</th>
                  <th className="px-4 py-3">Jawaban</th>
                </tr>
              </thead>
              <tbody>
                {detail.answers.map((answer, index) => (
                  <tr
                    key={`${answer.question_number}-${answer.sub_field ?? ''}-${index}`}
                    className="border-b border-line/60"
                  >
                    <td className="px-4 py-3 text-muted">
                      {answer.question_number}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {answer.sub_field ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {answerValue(answer)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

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
