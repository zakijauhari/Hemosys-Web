import { useCallback, useEffect, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import {
  getScreeningV2Explanation,
  ScreeningV2ApiError,
  type V2ExplanationResponse,
} from './api'
import { FACTOR_RULES } from './rule-engine'

const LABELS = new Map(FACTOR_RULES.map((rule) => [rule.factor_id, rule.label]))

export function ScreeningV2ExplanationView({
  token,
  screeningId,
}: {
  token: string
  screeningId: string
}) {
  const [data, setData] = useState<V2ExplanationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (isActive: () => boolean = () => true) => {
      setLoading(true)
      setError(null)
      try {
        const response = await getScreeningV2Explanation(token, screeningId)
        if (isActive()) setData(response)
      } catch (caught) {
        if (isActive()) {
          setError(
            caught instanceof ScreeningV2ApiError
              ? caught.message
              : 'Penjelasan belum dapat dimuat. Hasil skrining tetap tersedia.',
          )
        }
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
        <p className="text-sm font-semibold text-red-800">{error}</p>
        <Button className="mt-4" onClick={() => void load()}>
          Coba muat ulang penjelasan
        </Button>
      </Card>
    )
  }

  if (!data) return null

  return (
    <Card className="p-5">
      <h2 className="text-lg font-bold text-ink">
        Narasi penjelasan hasil skrining
      </h2>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">
        {data.explanation_source === 'ai'
          ? 'Dijelaskan oleh AI'
          : 'Penjelasan otomatis'}
      </p>
      {data.explanation_source === 'deterministic' && !data.consent_granted ? (
        <p className="mt-2 rounded-card bg-surface-muted px-3 py-2 text-xs leading-relaxed text-muted">
          Narasi AI belum aktif karena persetujuan penggunaan AI belum diberikan.
          Penjelasan otomatis ditampilkan.
        </p>
      ) : null}
      <p className="mt-2 text-sm leading-relaxed text-ink">{data.summary}</p>
      {data.factors_narrated.length > 0 ? (
        <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
          {data.factors_narrated.map((item) => (
            <li key={item.factor_id}>
              <p className="font-semibold text-ink">
                {LABELS.get(item.factor_id) ?? item.factor_id}
              </p>
              <p className="mt-1">{item.explanation}</p>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 rounded-card bg-surface-muted px-3.5 py-3 text-xs leading-relaxed text-muted">
        {data.disclaimer}
      </p>
    </Card>
  )
}