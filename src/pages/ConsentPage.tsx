import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { PageHeader } from '../components/ui/PageHeader'
import { PageLoading } from '../components/layout/PageLoading'
import { useAuth } from '../features/auth/auth-context'
import { getSafeReturnPath } from '../features/auth/redirect'
import {
  AGE_BAND_OPTIONS,
  getAgeBandLabel,
  updateAgeBand,
  type AgeBand,
} from '../features/account/api'
import {
  ConsentApiError,
  getConsentOverview,
  grantConsent,
  type ConsentOverview,
} from '../features/consent/api'

// Satu styling checkbox untuk kedua persetujuan agar ukuran dan tampilan seragam.
const CHECKBOX_CLASS =
  'mt-0.5 h-5 w-5 shrink-0 rounded border-line text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500'

export function ConsentPage() {
  const { session } = useAuth()
  const token = session?.access_token ?? ''
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = getSafeReturnPath({ from: searchParams.get('next') })

  const [overview, setOverview] = useState<ConsentOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [serviceChecked, setServiceChecked] = useState(false)
  const [healthChecked, setHealthChecked] = useState(false)
  const [aiChecked, setAiChecked] = useState(false)
  const [ageBand, setAgeBand] = useState<AgeBand | ''>('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const loadOverview = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setLoadError('')
    try {
      const response = await getConsentOverview(token)
      setOverview(response)
      if (response.age_band) setAgeBand(response.age_band as AgeBand)
    } catch (error) {
      setLoadError(
        error instanceof ConsentApiError
          ? error.message
          : 'Gagal memuat status persetujuan',
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void loadOverview()
  }, [loadOverview])

  const resolvedAgeBand = (overview?.age_band ?? ageBand) || null
  const canSubmit =
    serviceChecked && healthChecked && resolvedAgeBand !== null && !submitting

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!overview?.notice || !canSubmit) return
    setSubmitting(true)
    setSubmitError('')
    try {
      if (!overview.age_band && ageBand) {
        await updateAgeBand(token, ageBand)
      }
      await grantConsent(token, overview.notice.version, aiChecked)
      await loadOverview()
      if (nextPath) navigate(nextPath)
    } catch (error) {
      setSubmitError(
        error instanceof ConsentApiError
          ? error.message
          : 'Persetujuan gagal disimpan',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageLoading />

  const granted = overview?.can_use_health_data === true
  const aiGranted = overview?.latest?.ai_explanation?.status === 'granted'
  const previousConsentOutdated =
    overview?.notice != null &&
    ['service', 'health_data'].some((purpose) => {
      const record = overview.latest?.[purpose]
      return (
        record?.status === 'granted' &&
        record.notice_version !== overview.notice?.version
      )
    })

  async function handleAiToggle() {
    if (!overview?.notice) return
    setSubmitting(true)
    setSubmitError('')
    try {
      await grantConsent(token, overview.notice.version, !aiGranted)
      await loadOverview()
    } catch (error) {
      setSubmitError(
        error instanceof ConsentApiError
          ? error.message
          : 'Gagal memperbarui persetujuan AI',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Container className="py-10 sm:py-12">
      <PageHeader
        eyebrow="Privasi"
        title="Persetujuan Privasi"
        description="Baca ringkasan di bawah, lalu berikan persetujuan sebelum data kesehatanmu diproses."
      />

      <div className="mt-8 max-w-2xl">
        <Card className="p-5 sm:p-6">
          {loadError ? (
            <div
              role="alert"
              className="rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {loadError}
              <div className="mt-3">
                <Button variant="secondary" size="sm" onClick={() => void loadOverview()}>
                  Coba lagi
                </Button>
              </div>
            </div>
          ) : granted ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                Persetujuanmu sudah tercatat
              </h2>
              <p className="text-sm leading-relaxed text-muted">
                Kamu dapat melanjutkan skrining. Persetujuan tercatat pada versi
                notis {overview?.notice?.version ?? '-'}.
              </p>
              <Link
                to="/screening"
                className="inline-flex text-sm font-semibold text-brand-700 underline"
              >
                Mulai skrining
              </Link>

              <div className="mt-2 border-t border-line pt-4">
                <p className="text-sm leading-relaxed text-muted">
                  Penjelasan AI (opsional):{' '}
                  <span className="font-semibold text-ink">
                    {aiGranted ? 'aktif' : 'nonaktif'}
                  </span>
                  . Tanpa persetujuan ini, penjelasan tetap tersedia secara
                  deterministik.
                </p>
                <div className="mt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => void handleAiToggle()}
                  >
                    {aiGranted ? 'Matikan penjelasan AI' : 'Aktifkan penjelasan AI'}
                  </Button>
                </div>
                {submitError ? (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    {submitError}
                  </p>
                ) : null}
              </div>
            </div>
          ) : !overview?.notice ? (
            <p className="text-sm leading-relaxed text-muted">
              Notis privasi belum tersedia di server. Hubungi pengelola sebelum
              melanjutkan.
            </p>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              <p className="text-sm leading-relaxed text-muted">
                Dokumen yang kamu setujui:{' '}
                <span className="font-semibold text-ink">{overview.notice.title}</span>{' '}
                (<span className="font-mono text-xs">{overview.notice.version}</span>). Baca
                selengkapnya di{' '}
                <Link to="/privacy" className="font-semibold text-brand-700 underline">
                  Kebijakan Privasi
                </Link>
                .
              </p>

              {previousConsentOutdated ? (
                <div
                  role="status"
                  className="rounded-card border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
                >
                  Kebijakan Privasi telah diperbarui ke versi{' '}
                  <span className="font-mono text-xs">
                    {overview.notice.version}
                  </span>
                  . Mohon baca dan setujui versi terbaru untuk melanjutkan
                  skrining.
                </div>
              ) : null}

              {!overview.age_band ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-ink">
                    Kelompok usia
                  </legend>
                  <p className="text-xs leading-relaxed text-muted">
                    Dipakai sebagai konteks kelompok usia pada catatan
                    persetujuan.
                  </p>
                  <select
                    value={ageBand}
                    onChange={(event) => setAgeBand(event.target.value as AgeBand)}
                    className="h-11 w-full rounded-card border border-line bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    <option value="">Pilih kelompok usia</option>
                    {AGE_BAND_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </fieldset>
              ) : (
                <p className="text-sm text-muted">
                  Kelompok usia tercatat: {getAgeBandLabel(resolvedAgeBand)}
                </p>
              )}

              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={serviceChecked}
                  onChange={(event) => setServiceChecked(event.target.checked)}
                  className={CHECKBOX_CLASS}
                />
                <span className="text-sm leading-relaxed text-ink">
                  Saya menyetujui penggunaan layanan SIRANI sesuai Kebijakan
                  Privasi.
                </span>
              </label>

              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={healthChecked}
                  onChange={(event) => setHealthChecked(event.target.checked)}
                  className={CHECKBOX_CLASS}
                />
                <span className="text-sm leading-relaxed text-ink">
                  Saya menyetujui pemrosesan data kesehatan saya (jawaban
                  skrining, hasil, dan catatan TTD) untuk menjalankan fitur
                  SIRANI.
                </span>
              </label>

              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={aiChecked}
                  onChange={(event) => setAiChecked(event.target.checked)}
                  className={CHECKBOX_CLASS}
                />
                <span className="text-sm leading-relaxed text-ink">
                  <span className="font-semibold">Opsional.</span> Saya
                  menyetujui temuan skrining terstruktur (kode temuan, status Hb
                  bila diisi, langkah lanjutan, kelompok usia) diproses oleh
                  layanan AI eksternal (TokenHarbor) untuk membuat penjelasan
                  edukatif. Persetujuan ini terpisah dan tidak wajib untuk
                  memakai skrining.
                </span>
              </label>

              {submitError ? (
                <div
                  role="alert"
                  className="rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                >
                  {submitError}
                </div>
              ) : null}

              <Button type="submit" disabled={!canSubmit}>
                {submitting ? 'Menyimpan...' : 'Setuju dan lanjutkan'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </Container>
  )
}