import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button, buttonStyles } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  ClipboardCheckIcon,
  UserIcon,
} from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import { getUserDisplayName } from '../features/auth/auth-user'
import {
  listScreenings,
  ScreeningApiError,
  type ScreeningSessionSummary,
} from '../features/screening/api'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

interface ScreeningSummary {
  total: number
  latest: ScreeningSessionSummary | null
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

export function DashboardPage() {
  useDocumentTitle('Dashboard — SIRANI')

  const { user, session } = useAuth()
  const token = session?.access_token
  const displayName = getUserDisplayName(user)

  const [summary, setSummary] = useState<ScreeningSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const response = await listScreenings(token, 1, 1)
      setSummary({
        total: response.pagination.total,
        latest: response.items[0] ?? null,
      })
    } catch (loadError) {
      setError(
        loadError instanceof ScreeningApiError
          ? loadError.message
          : 'Gagal memuat aktivitas skrining.',
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Ruang pengguna"
        title="Dashboard"
        description={`Selamat datang, ${displayName}. Kelola skrining dan data akunmu dari satu tempat.`}
        badge={<Badge tone="warning">Pratinjau</Badge>}
        actions={
          <Link
            to="/education"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-brand-200 hover:bg-brand-50"
          >
            Lihat edukasi
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        }
      />

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Badge tone="neutral">Skrining</Badge>
              {loading ? (
                <p role="status" className="mt-4 text-sm text-muted">
                  Memuat aktivitas skrining...
                </p>
              ) : error ? (
                <div className="mt-4">
                  <p role="alert" className="text-sm font-semibold text-red-800">
                    {error}
                  </p>
                  <Button
                    className="mt-3"
                    variant="secondary"
                    onClick={() => void load()}
                  >
                    Coba muat ulang
                  </Button>
                </div>
              ) : summary && summary.latest ? (
                <>
                  <h2 className="mt-4 text-xl font-bold text-ink">
                    Skrining terakhir
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {formatDateTime(
                      summary.latest.submitted_at ?? summary.latest.created_at,
                    )}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {summary.total} catatan tersimpan di akunmu. SIRANI tidak
                    menampilkan skor atau interpretasi.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="mt-4 text-xl font-bold text-ink">
                    Belum ada sesi skrining
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                    Isi kuesioner awal untuk meninjau jawabanmu. Jawaban
                    disimpan ke akunmu setelah peninjauan selesai; tidak ada
                    hasil klinis yang ditampilkan.
                  </p>
                </>
              )}
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ClipboardCheckIcon className="h-5 w-5" />
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link to="/screening" className={buttonStyles()}>
              Mulai skrining
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              to="/screening/history"
              className="inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              Lihat riwayat skrining
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </Card>

        <Card className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <UserIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">Profil</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Lihat data akun, deklarasikan kelompok usia, dan kelola permintaan
            penghapusan akun.
          </p>
          <Link
            to="/profile"
            className="mt-4 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Lihat profil
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </Card>

        <Card className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <BookOpenIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">Edukasi</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Lima topik singkat tentang anemia, zat besi, gizi, menstruasi, dan
            TTD, dengan sumber resmi dan bahasa yang ramah remaja.
          </p>
          <Link
            to="/education"
            className="mt-4 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Buka halaman edukasi
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </Card>

        <Card className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <CalendarCheckIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">Checklist TTD</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Atur jadwal, tandai konsumsi, dan lihat riwayat pencatatan TTD
            sesuai arahan tenaga kesehatan.
          </p>
          <Link
            to="/ttd"
            className="mt-4 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Buka checklist TTD
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </Card>
      </div>

      <div className="mt-6 rounded-card border border-amber-200 bg-amber-50 p-5">
        <Badge tone="warning">Batas pratinjau</Badge>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-amber-950/80">
          SIRANI tidak menampilkan skor, kategori risiko, atau interpretasi Hb.
          Catatan skrining hanya berisi jawaban yang kamu kirim. Hasil
          pemeriksaan tetap memerlukan tenaga kesehatan.
        </p>
      </div>
    </Container>
  )
}
