import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { PageHeader } from '../components/ui/PageHeader'
import { PageLoading } from '../components/layout/PageLoading'
import { useAuth } from '../features/auth/auth-context'
import { getAgeBandLabel } from '../features/account/api'
import {
  AdminApiError,
  getAdminStats,
  listRespondents,
  type AdminStats,
  type RespondentItem,
} from '../features/admin/api'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Terkirim',
}

function formatDate(value: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID')
}

function resultLabel(item: RespondentItem): string {
  if (item.result_status !== 'available') {
    return item.result_status === 'unavailable'
      ? 'Hasil tidak tersedia'
      : 'Belum ada hasil'
  }
  return item.factors.length > 0
    ? item.factors.join('; ')
    : 'Tidak ada faktor teridentifikasi'
}

export function AdminDashboardPage() {
  useDocumentTitle('Dashboard Admin - SIRANI')

  const { session } = useAuth()
  const token = session?.access_token ?? ''
  const [items, setItems] = useState<RespondentItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [statsError, setStatsError] = useState('')
  const pageSize = 20

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const response = await listRespondents(token, page, pageSize)
      setItems(response.items)
      setTotal(response.pagination.total)
    } catch (caught) {
      setError(
        caught instanceof AdminApiError
          ? caught.message
          : 'Gagal memuat data siswi',
      )
    } finally {
      setLoading(false)
    }
  }, [token, page])

  const loadStats = useCallback(async () => {
    if (!token) return
    setStatsError('')
    try {
      setStats(await getAdminStats(token))
    } catch (caught) {
      setStatsError(
        caught instanceof AdminApiError
          ? caught.message
          : 'Gagal memuat statistik',
      )
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    void loadStats()
  }, [loadStats])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!needle) return true
      return (item.display_name ?? '').toLowerCase().includes(needle)
    })
  }, [items, query, statusFilter])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  if (loading && items.length === 0) return <PageLoading />

  return (
    <Container className="py-10 sm:py-12">
      <PageHeader
        eyebrow="Admin"
        title="Data Kuesioner Siswi"
        description="Daftar pengisian kuesioner siswi. Tampilan baca-saja; admin tidak mengisi kuesioner."
      />

      <div className="mt-8 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="p-5">
            <p className="text-xs font-semibold uppercase text-muted">Total sesi skrining</p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {stats ? stats.total_sessions : '-'}
            </p>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-semibold uppercase text-muted">Total responden</p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {stats ? stats.total_respondents : '-'}
            </p>
          </Card>
        </div>

        {statsError ? (
          <Card role="alert" className="p-4 text-sm text-red-800">
            {statsError}
            <div className="mt-2">
              <Button variant="secondary" size="sm" onClick={() => void loadStats()}>
                Coba lagi
              </Button>
            </div>
          </Card>
        ) : null}

        {stats ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-5">
              <h2 className="text-base font-bold text-ink">
                Faktor yang perlu diperhatikan (agregat)
              </h2>
              {stats.factor_distribution.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Belum ada faktor tercatat.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm text-muted">
                  {stats.factor_distribution.map((factor) => (
                    <li key={factor.factor_id} className="flex justify-between gap-3">
                      <span>{factor.label}</span>
                      <span className="font-semibold text-ink">{factor.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="p-5">
              <h2 className="text-base font-bold text-ink">Distribusi kelompok usia</h2>
              {stats.age_distribution.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Belum ada data usia.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm text-muted">
                  {stats.age_distribution.map((band) => (
                    <li key={band.age_band} className="flex justify-between gap-3">
                      <span>
                        {band.age_band === 'tidak_diketahui'
                          ? 'Tidak diketahui'
                          : getAgeBandLabel(band.age_band)}
                      </span>
                      <span className="font-semibold text-ink">{band.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="p-5">
              <h2 className="text-base font-bold text-ink">Tren skrining</h2>
              {stats.trend.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Belum ada tren.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm text-muted">
                  {stats.trend.map((point) => (
                    <li key={point.month} className="flex justify-between gap-3">
                      <span>{point.month}</span>
                      <span className="font-semibold text-ink">{point.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm">
            <span className="mb-1 block font-semibold text-ink">Cari nama</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nama siswi"
              className="h-11 w-full rounded-card border border-line bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            />
          </label>
          <label className="text-sm sm:w-56">
            <span className="mb-1 block font-semibold text-ink">Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 w-full rounded-card border border-line bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <option value="all">Semua</option>
              <option value="submitted">Terkirim</option>
              <option value="draft">Draft</option>
            </select>
          </label>
        </div>

        {error ? (
          <Card role="alert" className="p-5 text-sm text-red-800">
            {error}
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={() => void load()}>
                Coba lagi
              </Button>
            </div>
          </Card>
        ) : filtered.length === 0 ? (
          <Card role="status" className="p-5 text-sm text-muted">
            Belum ada data kuesioner yang cocok.
          </Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Usia</th>
                  <th className="px-4 py-3">Tanggal pengisian</th>
                  <th className="px-4 py-3">Versi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Faktor yang perlu diperhatikan</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.session_id} className="border-b border-line/60">
                    <td className="px-4 py-3 font-medium text-ink">
                      {item.display_name ?? '(tanpa nama)'}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {item.age_years ? `${item.age_years} th` : '-'}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {formatDate(item.submitted_at ?? item.created_at)}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {item.questionnaire_version ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {STATUS_LABELS[item.status] ?? item.status}
                    </td>
                    <td className="px-4 py-3 text-muted">{resultLabel(item)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/siswi/${item.session_id}`}
                        className="font-semibold text-brand-700 underline"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        <div className="flex items-center justify-between text-sm text-muted">
          <span>
            Halaman {page} dari {totalPages} · {total} data
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Sebelumnya
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      </div>
    </Container>
  )
}