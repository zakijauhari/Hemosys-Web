import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import {
  BookOpenIcon,
  CalendarCheckIcon,
  ClipboardCheckIcon,
  ShieldCheckIcon,
  UserIcon,
} from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const topics = [
  {
    icon: BookOpenIcon,
    title: 'Mengenal anemia',
    description:
      'Ringkasan dasar tentang anemia dan pentingnya pemeriksaan oleh tenaga kesehatan.',
  },
  {
    icon: ClipboardCheckIcon,
    title: 'Zat besi & pola makan',
    description:
      'Topik sumber makanan dan kebiasaan makan seimbang yang akan dijelaskan lebih lanjut.',
  },
  {
    icon: UserIcon,
    title: 'Menstruasi',
    description:
      'Informasi dasar dan kapan perlu mencari pendampingan tenaga kesehatan.',
  },
  {
    icon: CalendarCheckIcon,
    title: 'Tablet Tambah Darah (TTD)',
    description:
      'Pemahaman umum tentang TTD dan pentingnya mengikuti arahan tenaga kesehatan.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Kebiasaan sehari-hari',
    description:
      'Topik teh/kopi, aktivitas, dan kebiasaan lain yang relevan untuk dibahas.',
  },
]

export function EducationPage() {
  useDocumentTitle('Edukasi — HEMOSYS')

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Pusat edukasi"
        title="Edukasi"
        description="Materi edukasi sedang disiapkan. Topik di bawah menggambarkan cakupan yang direncanakan, bukan konten kesehatan final."
        badge={<Badge tone="warning">Konten dalam peninjauan</Badge>}
      />

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => {
          const Icon = topic.icon
          return (
            <Card key={topic.title} className="p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-ink">{topic.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {topic.description}
              </p>
              <Badge tone="neutral" className="mt-4">
                Segera hadir
              </Badge>
            </Card>
          )
        })}
      </div>

      <Card className="mt-6 bg-surface-muted p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-soft">
            <ShieldCheckIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-ink">
              Belum ada artikel yang dipublikasikan
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              Setiap materi edukasi akan mencantumkan sumber, tanggal tinjau,
              dan penanggung jawab sebelum ditampilkan. HEMOSYS tidak
              menggantikan konsultasi dengan tenaga kesehatan.
            </p>
          </div>
        </div>
      </Card>
    </Container>
  )
}
