import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { PageHeader } from '../components/ui/PageHeader'
import { PageLoading } from '../components/layout/PageLoading'
import { useAuth } from '../features/auth/auth-context'
import {
  AdminApiError,
  listRespondents,
  type RespondentItem,
} from '../features/admin/api'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const SUMMARY_LABELS: Record<string, string> = {
  no_specific_findings: 'Tidak ada temuan khusus',
  findings_reported: 'Ada temuan dilaporkan',
  insufficient_data: 'Data belum lengkap',
  not_applicable: 'Tidak berlaku',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Ter kirim',
}

function formatDate(value: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID')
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

  useEffect(() => {
    void load()
  }, [load])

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
        description="Daftar pengisian kuesioner siswi. Ini tampilan baca-saja; admin tidak mengisi kuesioner."
      />

      <div className="mt-8 space-y-4">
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
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Usia</th>
                  <th className="px-4 py-3">Tanggal pengisian</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Ringkasan hasil</th>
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
                      {STATUS_LABELS[item.status] ?? item.status}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {item.result_status === 'available'
                        ? (SUMMARY_LABELS[item.screening_summary ?? ''] ??
                          item.screening_summary ??
                          '-')
                        : item.result_status === 'unavailable'
                          ? 'Hasil tidak tersedia'
                          : 'Belum ada hasil'}
                    </td>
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
