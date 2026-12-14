import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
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
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function DashboardPage() {
  useDocumentTitle('Dashboard — HEMOSYS')

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Ruang pengguna"
        title="Dashboard"
        description="Ringkasan aktivitas, riwayat skrining, dan catatan TTD akan tampil di sini setelah fitur pengguna aktif."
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
              <h2 className="mt-4 text-xl font-bold text-ink">
                Belum ada sesi skrining
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Kuesioner awal belum dihubungkan pada tahap ini. Tidak ada data
                contoh atau hasil klinis yang ditampilkan di halaman pratinjau.
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ClipboardCheckIcon className="h-5 w-5" />
            </span>
          </div>
          <Button className="mt-6" disabled>
            Mulai skrining
            <ArrowRightIcon className="h-4 w-4" />
          </Button>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Tombol dinonaktifkan sampai alur skrining tersedia.
          </p>
        </Card>

        <Card className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <BookOpenIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">Edukasi</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Jelajahi topik yang sedang disiapkan. Materi final menunggu
            tinjauan tenaga medis.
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
          <h2 className="mt-4 text-lg font-bold text-ink">Catatan TTD</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Checklist TTD akan mengikuti pedoman resmi dan arahan tenaga
            kesehatan. Belum tersedia pada pratinjau ini.
          </p>
          <Badge tone="neutral" className="mt-4">
            Dalam pengembangan
          </Badge>
        </Card>

        <Card className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <UserIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">Profil</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Kelola data akun dan preferensi akan tersedia pada tahap
            berikutnya.
          </p>
          <Link
            to="/profile"
            className="mt-4 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Lihat profil
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </Card>
      </div>

      <div className="mt-6 rounded-card border border-amber-200 bg-amber-50 p-5">
        <Badge tone="warning">Catatan pratinjau</Badge>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-amber-950/80">
          Dashboard ini belum memuat data skrining atau kesehatan pengguna.
          Tidak ada angka, kategori, atau interpretasi Hb yang dibuat untuk
          mengisi tampilan.
        </p>
      </div>
    </Container>
  )
}
