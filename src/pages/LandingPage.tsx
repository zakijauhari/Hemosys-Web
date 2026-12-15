import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { buttonStyles } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  CheckIcon,
  ClipboardCheckIcon,
  ShieldCheckIcon,
} from '../components/ui/Icons'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const highlights = [
  'Bahasa sederhana',
  'Dirancang untuk remaja putri',
  'Bukan diagnosis',
]

const plannedFeatures = [
  {
    icon: BookOpenIcon,
    title: 'Edukasi bertahap',
    description:
      'Materi tentang anemia, gizi, dan TTD yang disusun agar mudah dipahami.',
  },
  {
    icon: ClipboardCheckIcon,
    title: 'Skrining awal',
    description:
      'Kuesioner terstruktur untuk merangkum faktor yang perlu diperhatikan.',
  },
  {
    icon: CalendarCheckIcon,
    title: 'Catatan TTD',
    description:
      'Pemantauan kebiasaan sesuai panduan resmi yang telah disetujui.',
  },
]

export function LandingPage() {
  useDocumentTitle(
    'HEMOSYS — Edukasi & skrining awal anemia',
    'Edukasi dan skrining awal faktor risiko anemia untuk remaja putri dalam bahasa sederhana. Hasil skrining bersifat edukatif, bukan diagnosis.',
  )

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line/70">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-8 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" />
          <div className="absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-accent/50 blur-3xl" />
        </div>

        <Container className="relative grid gap-12 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-24">
          <div className="max-w-2xl">
            <Badge tone="brand">Edukasi &amp; skrining awal</Badge>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
              Kenali faktor risiko anemia,{' '}
              <span className="text-brand-700">mulai dari langkah kecil.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              HEMOSYS membantu remaja putri mempelajari anemia dan merangkum
              faktor risiko melalui edukasi serta kuesioner awal. Hasilnya
              bersifat edukatif, bukan diagnosis dan bukan pengganti
              pemeriksaan tenaga kesehatan.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className={buttonStyles({ size: 'lg' })}>
                Mulai daftar
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className={buttonStyles({ variant: 'secondary', size: 'lg' })}
              >
                Sudah punya akun? Masuk
              </Link>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Pendaftaran dan masuk sudah tersedia. Skrining dan fitur data
              pengguna masih dalam pengembangan.
            </p>

            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              {highlights.map((highlight) => (
                <li key={highlight} className="flex items-center gap-2">
                  <CheckIcon className="h-4 w-4 text-brand-600" />
                  {highlight}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-[2rem] bg-brand-100/60 blur-2xl"
            />
            <Card className="relative overflow-hidden p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">
                  Satu pandangan
                </p>
                <Badge tone="neutral">Pratinjau</Badge>
              </div>

              <div className="mt-6 space-y-5">
                {plannedFeatures.map((feature) => {
                  const Icon = feature.icon
                  return (
                    <div key={feature.title} className="flex gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-sm font-semibold text-ink">
                          {feature.title}
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-6 rounded-2xl bg-surface-muted p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
                  Catatan
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Fitur di atas masih dalam pengembangan. Pratinjau ini tidak
                  memuat data klinis atau hasil skrining.
                </p>
              </div>
            </Card>
          </div>
        </Container>
      </section>

      <section id="tentang" className="py-16 sm:py-20">
        <Container>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
              Tentang HEMOSYS
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Edukasi dulu, kesimpulan belakangan.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">
              HEMOSYS tidak dimulai dari skor atau label. Aplikasi ini
              dirancang untuk membantu remaja putri memahami informasi penting
              tentang anemia dan kebiasaan sehari-hari, serta mengenali kapan
              perlu mencari pendampingan tenaga kesehatan.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <Card className="p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <BookOpenIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">
                Belajar dengan bahasa yang ramah
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Materi edukasi disusun bertahap dengan bahasa yang mudah
                dipahami remaja.
              </p>
              <Badge tone="warning" className="mt-4">
                Dalam peninjauan
              </Badge>
            </Card>

            <Card className="p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <ClipboardCheckIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">
                Kuesioner yang terstruktur
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Skrining awal mengikuti instrumen SIRANI tanpa mengubah
                pertanyaan atau pilihan jawaban.
              </p>
              <Badge tone="warning" className="mt-4">
                Dalam pengembangan
              </Badge>
            </Card>

            <Card className="p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <ShieldCheckIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">
                Batas yang jelas
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Temuan kuesioner bukan diagnosis dan tidak menggantikan
                pemeriksaan Hb atau konsultasi tenaga kesehatan.
              </p>
              <Badge tone="brand" className="mt-4">
                Prinsip tetap
              </Badge>
            </Card>
          </div>
        </Container>
      </section>

      <section
        id="cara-kerja"
        className="border-y border-line bg-white/70 py-16 sm:py-20"
      >
        <Container>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
              Cara kerja
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Tiga langkah, tanpa tebakan.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Alur berikut menggambarkan rencana pengalaman pengguna. Pada
              pratinjau ini, halaman fitur masih berupa placeholder.
            </p>
          </div>

          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                title: 'Buat akun',
                description:
                  'Siapkan akses agar riwayat dan catatan dapat tersimpan dengan aman.',
              },
              {
                title: 'Isi skrining awal',
                description:
                  'Jawab pertanyaan sesuai pengalamanmu. Tidak ada jawaban yang dipaksa.',
              },
              {
                title: 'Baca ringkasan edukatif',
                description:
                  'Lihat hal-hal yang perlu diperhatikan beserta topik edukasi terkait.',
              },
            ].map((step, index) => (
              <li key={step.title}>
                <Card className="h-full p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {step.description}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <Card className="border-brand-100 bg-brand-50 p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-soft">
                <ShieldCheckIcon className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-ink">
                  HEMOSYS bukan alat diagnosis.
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
                  HEMOSYS tidak menggantikan pemeriksaan Hb, konsultasi, atau
                  penanganan oleh tenaga kesehatan. Aplikasi ini tidak memberi
                  resep, dosis, atau jadwal TTD. Jika kamu mengalami keluhan,
                  carilah bantuan tenaga kesehatan.
                </p>
              </div>
            </div>
          </Card>
        </Container>
      </section>

      <section className="pb-20">
        <Container>
          <div className="relative overflow-hidden rounded-card bg-brand-800 px-6 py-10 sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl"
            />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Siap mengenal HEMOSYS lebih dekat?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
                  Buat akun untuk mulai. Skrining dan fitur data pengguna masih
                  dalam pengembangan.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-white px-6 text-base font-semibold text-brand-800 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800"
                >
                  Buat akun
                </Link>
                <Link
                  to="/login"
                  className="inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-white/40 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800"
                >
                  Masuk
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  )
}
