import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { ClipboardCheckIcon } from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import {
  listScreeningsV2,
  ScreeningV2ApiError,
  type V2ScreeningListItem,
} from '../features/screening/v2/api'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const PAGE_SIZE = 10

function formatDate(value: string | null): string {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function statusLabel(status: string): string {
  if (status === 'submitted') return 'Tersimpan'
  if (status === 'processed') return 'Diproses'
  return status
}

export function ScreeningHistoryPage() {
  useDocumentTitle('Riwayat Skrining — SIRANI')

  const { session } = useAuth()
  const token = session?.access_token

  const [items, setItems] = useState<V2ScreeningListItem[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (targetPage: number) => {
      if (!token) return
      setLoading(true)
      setError(null)
      try {
        const response = await listScreeningsV2(token, targetPage, PAGE_SIZE)
        setItems(response.items)
        setTotal(response.pagination.total)
      } catch (loadError) {
        setError(
          loadError instanceof ScreeningV2ApiError
            ? loadError.message
            : 'Gagal memuat riwayat skrining.',
        )
      } finally {
        setLoading(false)
      }
    },
    [token],
  )

  useEffect(() => {
    void load(page)
  }, [load, page])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Skrining SIRANI"
        title="Riwayat Skrining"
        description="Daftar pengisian yang sudah kamu kirim. SIRANI tidak menampilkan interpretasi atau kategori risiko."
        badge={<Badge tone="neutral">Hanya milikmu</Badge>}
      />

      <div className="mt-8 space-y-4">
        {loading ? (
          <Card role="status" className="p-6 text-sm text-muted">
            Memuat riwayat...
          </Card>
        ) : error ? (
          <Card role="alert" className="p-6">
            <p className="text-sm font-semibold text-red-800">{error}</p>
            <Button className="mt-4" onClick={() => void load(page)}>
              Coba muat ulang
            </Button>
          </Card>
        ) : items.length === 0 ? (
          <Card className="p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <ClipboardCheckIcon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Belum ada riwayat skrining
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Setelah kamu menyelesaikan kuesioner, catatan pengisian akan
                  tampil di sini.
                </p>
                <Link
                  to="/screening"
                  className="mt-4 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  Mulai skrining
                </Link>
              </div>
            </div>
          </Card>
        ) : (
          <>
            {items.map((item) => (
              <Card key={item.id} className="transition-colors hover:border-brand-200">
                <Link
                  to={`/screening/history/${item.id}`}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h2 className="text-base font-bold text-ink">
                      Skrining {formatDate(item.submitted_at)}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Kuesioner {item.questionnaire_code ?? 'SIRANI'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">{statusLabel(item.status)}</Badge>
                    <Badge tone={item.has_result ? 'brand' : 'warning'}>
                      {item.has_result ? 'Hasil tersedia' : 'Belum ada hasil'}
                    </Badge>
                    <span className="text-sm font-semibold text-brand-700">
                      Buka detail →
                    </span>
                  </div>
                </Link>
              </Card>
            ))}

            {total > PAGE_SIZE ? (
              <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
                <p className="text-sm text-muted">
                  Halaman {page} dari {totalPages}
                </p>
                <div className="flex gap-3">
                  <Button
                    variant="secondary"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </Container>
  )
}