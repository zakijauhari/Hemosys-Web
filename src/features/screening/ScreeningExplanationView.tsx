import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import {
  getScreeningExplanation,
  ScreeningApiError,
  type ScreeningExplanationResponse,
} from './api'
import { educationLinkFor, nextStepLabel } from './explanation-display'

interface ExplanationError {
  message: string
  status: number
}

function errorFrom(error: unknown): ExplanationError {
  if (error instanceof ScreeningApiError) {
    if (error.status === 409) {
      return {
        message: 'Penjelasan belum tersedia untuk sesi skrining ini.',
        status: error.status,
      }
    }
    if (error.status === 401 || error.status === 404) {
      return {
        message: 'Penjelasan tidak dapat dimuat untuk sesi ini.',
        status: error.status,
      }
    }
    return {
      message:
        'Penjelasan belum dapat dimuat. Hasil skrining tetap dapat dilihat di atas.',
      status: error.status,
    }
  }
  return {
    message:
      'Penjelasan belum dapat dimuat. Hasil skrining tetap dapat dilihat di atas.',
    status: 0,
  }
}

function canRetry(status: number): boolean {
  return status === 0 || status >= 500
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isExplanationResponse(
  value: unknown,
): value is ScreeningExplanationResponse {
  if (!isRecord(value)) return false
  if (
    value.explanation_source !== 'ai' &&
    value.explanation_source !== 'deterministic'
  ) {
    return false
  }
  if (typeof value.summary !== 'string') return false
  if (
    !Array.isArray(value.findings_explained) ||
    !value.findings_explained.every(
      (finding) =>
        isRecord(finding) &&
        typeof finding.finding_code === 'string' &&
        typeof finding.explanation === 'string',
    )
  ) {
    return false
  }
  if (
    !Array.isArray(value.education_links) ||
    !value.education_links.every((link) => typeof link === 'string')
  ) {
    return false
  }
  if (
    !Array.isArray(value.next_steps) ||
    !value.next_steps.every((step) => typeof step === 'string')
  ) {
    return false
  }
  if (
    !Array.isArray(value.consistency_notes) ||
    !value.consistency_notes.every((note) => typeof note === 'string')
  ) {
    return false
  }
  return typeof value.disclaimer === 'string'
}

export function ScreeningExplanationView({
  token,
  screeningId,
}: {
  token: string
  screeningId: string
}) {
  const [data, setData] = useState<ScreeningExplanationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ExplanationError | null>(null)

  const load = useCallback(
    async (isActive: () => boolean = () => true) => {
      setLoading(true)
      setError(null)
      try {
        const response = await getScreeningExplanation(token, screeningId)
        if (!isExplanationResponse(response)) {
          throw new ScreeningApiError('Respons penjelasan tidak valid', 500)
        }
        if (isActive()) setData(response)
      } catch (loadError) {
        if (isActive()) setError(errorFrom(loadError))
      } finally {
        if (isActive()) setLoading(false)
      }
    },
    [token, screeningId],
  )

  useEffect(() => {
    let active = true
    void load(() => active)
    return () => {
      active = false
    }
  }, [load])

  if (loading) {
    return (
      <Card role="status" className="p-5 text-sm text-muted">
        Menyiapkan penjelasan hasil skrining. Hasil skrining tetap tersedia.
      </Card>
    )
  }

  if (error) {
    return (
      <Card role="alert" className="p-5">
        <p className="text-sm font-semibold text-red-800">{error.message}</p>
        {canRetry(error.status) ? (
          <Button className="mt-4" onClick={() => void load()}>
            Coba muat ulang penjelasan
          </Button>
        ) : null}
      </Card>
    )
  }

  if (!data) return null

  const educationLinks = data.education_links
    .map((slug) => educationLinkFor(slug))
    .filter((link): link is { slug: string; title: string } => link !== null)
  const nextSteps = data.next_steps
    .map((id) => nextStepLabel(id))
    .filter((label): label is string => label !== null)
  const isAi = data.explanation_source === 'ai'

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={isAi ? 'brand' : 'neutral'}>
          {isAi ? 'Dibuat dengan bantuan AI' : 'Penjelasan otomatis'}
        </Badge>
        {!isAi ? (
          <span className="text-xs leading-relaxed text-muted">
            Dibuat langsung dari hasil skrining tanpa AI.
          </span>
        ) : null}
      </div>

      <h2 className="mt-3 text-lg font-bold text-ink">
        Penjelasan hasil skrining
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{data.summary}</p>

      {data.findings_explained.length > 0 ? (
        <div className="mt-4">
          <h3 className="text-base font-bold text-ink">Penjelasan temuan</h3>
          <ul className="mt-2 space-y-3 text-sm leading-relaxed text-muted">
            {data.findings_explained.map((finding) => (
              <li key={finding.finding_code}>{finding.explanation}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {educationLinks.length > 0 ? (
        <div className="mt-4">
          <h3 className="text-base font-bold text-ink">Materi edukasi</h3>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed">
            {educationLinks.map((link) => (
              <li key={link.slug}>
                <Link
                  to={`/education/${link.slug}`}
                  className="font-semibold text-brand-700 hover:text-brand-800"
                >
                  {link.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {nextSteps.length > 0 ? (
        <div className="mt-4">
          <h3 className="text-base font-bold text-ink">Langkah berikutnya</h3>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
            {nextSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.consistency_notes.length > 0 ? (
        <div className="mt-4">
          <h3 className="text-base font-bold text-ink">
            Catatan konsistensi jawaban
          </h3>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
            {data.consistency_notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 rounded-card bg-surface-muted px-3.5 py-3 text-xs leading-relaxed text-muted">
        {data.disclaimer}
      </p>
    </Card>
  )
}