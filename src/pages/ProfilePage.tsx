import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { FormField } from '../components/ui/FormField'
import { ShieldCheckIcon, UserIcon } from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import {
  AccountApiError,
  AGE_BAND_OPTIONS,
  cancelDeletionRequest,
  createDeletionRequest,
  getAgeBand,
  getAgeBandLabel,
  listDeletionRequests,
  updateAgeBand,
  type AgeBand,
  type DeletionRequestSummary,
} from '../features/account/api'
import { AuthAlert } from '../features/auth/AuthAlert'
import { useAuth } from '../features/auth/auth-context'
import { getUserDisplayName } from '../features/auth/auth-user'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const DELETION_CONFIRMATION = 'HAPUS AKUN'

type StatusTone = 'brand' | 'neutral' | 'warning'

const DELETION_STATUS_META: Record<
  string,
  { label: string; tone: StatusTone }
> = {
  pending: { label: 'Menunggu peninjauan', tone: 'warning' },
  approved: { label: 'Disetujui, sedang diproses', tone: 'brand' },
  rejected: { label: 'Ditolak', tone: 'neutral' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
  completed: { label: 'Selesai', tone: 'brand' },
  failed: { label: 'Perlu tindak lanjut', tone: 'warning' },
}

function formatDateTime(value: string | null): string {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function formatDate(value: string | undefined): string {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(date)
}

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof AccountApiError ? error.message : fallback
}

function AgeBandSection({ token }: { token: string }) {
  const [ageBand, setAgeBand] = useState<AgeBand | null>(null)
  const [declaredAt, setDeclaredAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<AgeBand | ''>('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const savingRef = useRef(false)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setLoadError(null)
    try {
      const response = await getAgeBand(token)
      setAgeBand(response.age_band)
      setDeclaredAt(response.declared_at)
    } catch (error) {
      setLoadError(toErrorMessage(error, 'Gagal memuat kelompok usia.'))
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const startEditing = () => {
    setDraft(ageBand ?? '')
    setSaveError(null)
    setNotice(null)
    setEditing(true)
  }

  const cancelEditing = () => {
    setEditing(false)
    setDraft(ageBand ?? '')
    setSaveError(null)
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (savingRef.current || !draft) return

    savingRef.current = true
    setSaving(true)
    setSaveError(null)
    setNotice(null)
    try {
      const response = await updateAgeBand(token, draft)
      setAgeBand(response.age_band)
      setDeclaredAt(response.declared_at)
      setEditing(false)
      setNotice('Kelompok usia berhasil disimpan.')
    } catch (error) {
      setSaveError(toErrorMessage(error, 'Gagal menyimpan kelompok usia.'))
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <ShieldCheckIcon className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-ink">Kelompok usia</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Kelompok usia adalah deklarasi mandiri dan belum diverifikasi
            secara independen. HEMOSYS tidak menyimpan tanggal atau tahun
            lahir, dan tidak mengisi kelompok usia dari jawaban kuesioner.
          </p>
        </div>
      </div>

      {loading ? (
        <p role="status" className="mt-6 text-sm text-muted">
          Memuat kelompok usia...
        </p>
      ) : loadError ? (
        <div className="mt-6">
          <AuthAlert>{loadError}</AuthAlert>
          <Button className="mt-4" variant="secondary" onClick={() => void load()}>
            Coba muat ulang
          </Button>
        </div>
      ) : (
        <>
          <dl className="mt-6 divide-y divide-line rounded-2xl border border-line">
            <div className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-medium text-ink">Kelompok usia</dt>
              <dd className="text-muted">{getAgeBandLabel(ageBand)}</dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-medium text-ink">Dideklarasikan</dt>
              <dd className="text-muted">{formatDateTime(declaredAt)}</dd>
            </div>
          </dl>

          {notice ? (
            <AuthAlert tone="success" className="mt-4">
              {notice}
            </AuthAlert>
          ) : null}

          {!editing ? (
            <Button className="mt-4" variant="secondary" onClick={startEditing}>
              {ageBand ? 'Ubah kelompok usia' : 'Isi kelompok usia'}
            </Button>
          ) : (
            <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
              <div className="space-y-2">
                <label
                  htmlFor="profile-age-band"
                  className="block text-sm font-semibold text-ink"
                >
                  Kelompok usia
                </label>
                <select
                  id="profile-age-band"
                  value={draft}
                  disabled={saving}
                  onChange={(event) =>
                    setDraft(event.target.value as AgeBand | '')
                  }
                  className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted"
                >
                  <option value="">Pilih kelompok usia</option>
                  {AGE_BAND_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs leading-relaxed text-muted">
                  Pilih satu kelompok. Nilai ini tidak membatasi akses akun dan
                  bukan verifikasi usia atau identitas.
                </p>
              </div>

              {saveError ? <AuthAlert>{saveError}</AuthAlert> : null}

              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  disabled={!draft || saving}
                  aria-busy={saving}
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={cancelEditing}
                >
                  Batal
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </Card>
  )
}

function DeletionSection({ token }: { token: string }) {
  const [requests, setRequests] = useState<DeletionRequestSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const submittingRef = useRef(false)
  const cancellingRef = useRef(false)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setLoadError(null)
    try {
      const response = await listDeletionRequests(token)
      setRequests(response.items)
    } catch (error) {
      setLoadError(toErrorMessage(error, 'Gagal memuat permintaan penghapusan.'))
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const latest = requests[0] ?? null
  const pending = requests.find((request) => request.status === 'pending') ?? null
  const statusMeta = latest
    ? (DELETION_STATUS_META[latest.status] ?? {
        label: latest.status,
        tone: 'neutral' as const,
      })
    : null
  const canSubmit = confirmation === DELETION_CONFIRMATION && !submitting
  const showForm =
    !pending &&
    latest?.status !== 'approved' &&
    latest?.status !== 'completed' &&
    latest?.status !== 'failed'

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submittingRef.current || !canSubmit) return

    submittingRef.current = true
    setSubmitting(true)
    setActionError(null)
    setNotice(null)
    try {
      const response = await createDeletionRequest(token, confirmation)
      setRequests((current) => [response.request, ...current])
      setConfirmation('')
      setNotice('Permintaan penghapusan akun dikirim dan menunggu peninjauan.')
    } catch (error) {
      const message = toErrorMessage(
        error,
        'Gagal mengirim permintaan penghapusan.',
      )
      setActionError(
        error instanceof AccountApiError && error.status === 403
          ? `${message} Keluar lalu masuk kembali untuk memperbarui sesi login.`
          : message,
      )
      if (error instanceof AccountApiError && error.status === 409) {
        void load()
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handleCancel = async () => {
    if (cancellingRef.current) return

    cancellingRef.current = true
    setCancelling(true)
    setActionError(null)
    setNotice(null)
    try {
      const response = await cancelDeletionRequest(token)
      setRequests((current) =>
        current.map((request) =>
          request.id === response.request.id ? response.request : request,
        ),
      )
      setNotice('Permintaan penghapusan akun dibatalkan.')
    } catch (error) {
      setActionError(
        toErrorMessage(error, 'Gagal membatalkan permintaan penghapusan.'),
      )
    } finally {
      cancellingRef.current = false
      setCancelling(false)
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-900">
          <UserIcon className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-ink">Penghapusan akun</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Kamu dapat mengajukan penghapusan akun dan melihat statusnya.
            Permintaan ditinjau oleh pengelola; kamu tidak dapat menyetujui
            permintaanmu sendiri.
          </p>
        </div>
      </div>

      {loading ? (
        <p role="status" className="mt-6 text-sm text-muted">
          Memuat status permintaan...
        </p>
      ) : loadError ? (
        <div className="mt-6">
          <AuthAlert>{loadError}</AuthAlert>
          <Button className="mt-4" variant="secondary" onClick={() => void load()}>
            Coba muat ulang
          </Button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {latest && statusMeta ? (
            <div className="rounded-2xl border border-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-ink">
                  Status permintaan terakhir
                </h3>
                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
              </div>
              <dl className="mt-3 space-y-1 text-sm text-muted">
                <div>
                  Diajukan: {formatDateTime(latest.requested_at)}
                </div>
                {latest.reviewed_at ? (
                  <div>Ditinjau: {formatDateTime(latest.reviewed_at)}</div>
                ) : null}
                {latest.completed_at ? (
                  <div>Selesai: {formatDateTime(latest.completed_at)}</div>
                ) : null}
              </dl>

              {pending ? (
                <div className="mt-4 space-y-3">
                  <p className="text-sm leading-relaxed text-muted">
                    Permintaanmu sedang menunggu peninjauan. Selama statusnya
                    masih menunggu, kamu dapat membatalkannya.
                  </p>
                  <Button
                    variant="secondary"
                    disabled={cancelling}
                    aria-busy={cancelling}
                    onClick={() => void handleCancel()}
                  >
                    {cancelling ? 'Membatalkan...' : 'Batalkan permintaan'}
                  </Button>
                </div>
              ) : null}

              {latest.status === 'approved' ? (
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  Permintaan disetujui dan sedang diproses. Penghapusan tidak
                  dilakukan dari browser.
                </p>
              ) : null}

              {latest.status === 'rejected' || latest.status === 'cancelled' ? (
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  Permintaan terakhir tidak diproses. Kamu dapat mengajukan
                  permintaan baru bila masih diperlukan.
                </p>
              ) : null}

              {latest.status === 'completed' ? (
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  Permintaan telah selesai diproses.
                </p>
              ) : null}

              {latest.status === 'failed' ? (
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  Permintaan terakhir perlu tindak lanjut pengelola. Hubungi
                  pengelola bila kamu masih ingin melanjutkan penghapusan.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-muted">
              Belum ada permintaan penghapusan akun.
            </p>
          )}

          {notice ? (
            <AuthAlert tone="success">{notice}</AuthAlert>
          ) : null}
          {actionError ? <AuthAlert>{actionError}</AuthAlert> : null}

          {showForm ? (
            <form onSubmit={handleRequest} className="space-y-4" noValidate>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950/80">
                <p className="font-semibold text-amber-950">
                  Sebelum mengajukan:
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    Setelah disetujui, akun dan seluruh data skrining milikmu
                    akan dihapus permanen.
                  </li>
                  <li>
                    Permintaan ditinjau oleh pengelola. Kamu tidak dapat
                    menyetujui permintaan sendiri.
                  </li>
                  <li>Penghapusan tidak dilakukan dari browser ini.</li>
                </ul>
              </div>

              <FormField
                id="deletion-confirmation"
                label={`Ketik "${DELETION_CONFIRMATION}" untuk mengonfirmasi`}
                value={confirmation}
                autoComplete="off"
                spellCheck={false}
                hint="Frasa harus sama persis, termasuk huruf kapital."
                onChange={(event) => {
                  setConfirmation(event.target.value)
                  setActionError(null)
                }}
              />

              <Button
                type="submit"
                variant="secondary"
                disabled={!canSubmit}
                aria-busy={submitting}
                className="border-red-300 text-red-800 hover:border-red-400 hover:bg-red-50"
              >
                {submitting ? 'Mengirim...' : 'Kirim permintaan'}
              </Button>

              <p className="text-xs leading-relaxed text-muted">
                Demi keamanan, pengiriman memerlukan sesi login yang masih
                baru. Bila ditolak, keluar lalu masuk kembali sebelum mencoba
                lagi.
              </p>
            </form>
          ) : null}
        </div>
      )}
    </Card>
  )
}

export function ProfilePage() {
  useDocumentTitle('Profil — HEMOSYS')

  const { user, session } = useAuth()
  const token = session?.access_token ?? ''
  const profileRows = [
    { label: 'Nama tampilan', value: getUserDisplayName(user) },
    { label: 'Email', value: user?.email || 'Belum tersedia' },
    { label: 'Status sesi', value: 'Aktif' },
    { label: 'Akun dibuat', value: formatDate(user?.created_at) },
  ]

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Akun"
        title="Profil"
        description="Nama, email, kelompok usia, dan status permintaan penghapusan akun. Semua perubahan dikirim melalui backend."
        badge={<Badge tone="neutral">Hanya milikmu</Badge>}
      />

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Card className="p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <UserIcon className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-ink">Profil akun</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Data berikut dibaca dari akun yang sedang masuk. Nama
                  tampilan dan email tidak diubah dari halaman ini.
                </p>
              </div>
            </div>

            <dl className="mt-6 divide-y divide-line rounded-2xl border border-line">
              {profileRows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <dt className="font-medium text-ink">{row.label}</dt>
                  <dd className="break-all text-muted">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <AgeBandSection token={token} />
        </div>

        <DeletionSection token={token} />
      </div>
    </Container>
  )
}
