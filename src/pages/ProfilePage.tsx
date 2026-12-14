import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { ShieldCheckIcon, UserIcon } from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/auth-context'
import { getUserDisplayName } from '../features/auth/auth-user'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function ProfilePage() {
  useDocumentTitle('Profil — HEMOSYS')

  const { user } = useAuth()
  const profileRows = [
    { label: 'Nama tampilan', value: getUserDisplayName(user) },
    { label: 'Email', value: user?.email || 'Belum tersedia' },
    { label: 'Kelompok usia', value: 'Belum tersedia' },
  ]

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Akun"
        title="Profil"
        description="Data akun berasal dari sesi aktif. Perubahan profil dan kelompok usia belum tersedia pada tahap ini."
        badge={<Badge tone="warning">Pratinjau</Badge>}
      />

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <UserIcon className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">
                Profil akun terhubung
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Nama dan email dibaca dari akun yang sedang masuk. Belum ada
                data yang dapat diubah di halaman ini.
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

          <p className="mt-4 text-xs leading-relaxed text-muted">
            Kelompok usia bersifat deklarasi mandiri dan bukan verifikasi
            identitas atau usia.
          </p>
        </Card>

        <Card className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <ShieldCheckIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">
            Privasi &amp; keamanan
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Pengaturan akun, persetujuan, dan permintaan penghapusan data akan
            ditampilkan setelah alur privasi disetujui.
          </p>
          <Badge tone="warning" className="mt-4">
            Belum aktif
          </Badge>
        </Card>
      </div>
    </Container>
  )
}
