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
  'Bahasa sederhana untuk usia 12–15 tahun',
  'Dirancang untuk remaja putri',
  'Bukan diagnosis medis',
]

const mainFeatures = [
  {
    icon: ClipboardCheckIcon,
    title: 'Skrining awal 30 pertanyaan',
    description:
      'Kuesioner terstruktur dalam 7 kelompok indikator untuk mengenali faktor yang perlu diperhatikan.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Faktor yang perlu diperhatikan',
    description:
      'Hasil skrining menampilkan faktor berdasarkan jawabanmu, beserta bukti jawabannya. Tanpa skor atau kategori risiko.',
  },
  {
    icon: BookOpenIcon,
    title: 'Edukasi & anjuran tindak lanjut',
    description:
      'Setiap faktor dilengkapi edukasi dan anjuran konsultasi atau pemeriksaan sesuai matriks skrining.',
  },
  {
    icon: ClipboardCheckIcon,
    title: 'Riwayat skrining',
    description:
      'Lihat kembali hasil skrining dan jawaban 30 pertanyaan yang pernah kamu kirim.',
  },
  {
    icon: CalendarCheckIcon,
    title: 'Checklist Tablet Tambah Darah (TTD)',
    description:
      'Atur jadwal dan catat konsumsi TTD sesuai arahan tenaga kesehatan atau program yang berlaku.',
  },
  {
    icon: BookOpenIcon,
    title: 'Materi edukasi',
    description:
      'Baca artikel tentang anemia, gizi seimbang, dan kebiasaan sehat sehari-hari.',
  },
]

const steps = [
  {
    title: 'Buat akun & beri persetujuan',
    description:
      'Daftar dengan email aktif, lalu baca dan setujui Kebijakan Privasi sebelum data kesehatan diproses.',
  },
  {
    title: 'Isi skrining 30 pertanyaan',
    description:
      'Jawab 7 kelompok pertanyaan sesuai pengalamanmu. Tidak ada jawaban yang dipaksa dan tidak ada penilaian.',
  },
  {
    title: 'Baca hasil & tindak lanjut',
    description:
      'Lihat faktor yang perlu diperhatikan, edukasi, dan anjuran konsultasi/pemeriksaan. Kamu juga dapat mencatat TTD dan membuka riwayat.',
  },
]

export function LandingPage() {
  useDocumentTitle(
    'SIRANI — Sistem Informasi Skrining Anemia Remaja Putri',
    'Platform edukasi dan skrining awal faktor risiko anemia untuk remaja putri. Hasil skrining bersifat edukatif, bukan diagnosis.',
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
            <Badge tone="brand">
              Sistem Informasi Skrining Anemia Remaja Putri
            </Badge>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
              Kenali faktor risiko anemia,{' '}
              <span className="text-brand-700">mulai dari langkah kecil.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              SIRANI membantu remaja putri mempelajari anemia dan mengenali
              faktor yang perlu diperhatikan melalui edukasi serta skrining
              awal 30 pertanyaan. Hasilnya bersifat edukatif, bukan diagnosis
              dan bukan pengganti pemeriksaan tenaga kesehatan.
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
              Skrining 30 pertanyaan, hasil, riwayat, edukasi, dan checklist TTD
              sudah dapat digunakan. Penjelasan hasil dibuat otomatis
              (deterministik) berdasarkan faktor skrining.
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
                  Fitur SIRANI
                </p>
                <Badge tone="brand">Tersedia</Badge>
              </div>

              <div className="mt-6 space-y-5">
                {mainFeatures.slice(0, 4).map((feature) => {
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
                  SIRANI membantu mengenali faktor yang perlu diperhatikan.
                  Hasil skrining bukan diagnosis dan tidak memastikan ada
                  atau tidaknya anemia.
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
              Tentang SIRANI
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Edukasi dulu, kesimpulan belakangan.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">
              SIRANI tidak dimulai dari skor atau label. Aplikasi ini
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
              <Badge tone="brand" className="mt-4">
                Tersedia
              </Badge>
            </Card>

            <Card className="p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <ClipboardCheckIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">
                Kuesioner 30 pertanyaan
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Skrining awal mengikuti instrumen SIRANI dalam 7 kelompok
                indikator tanpa mengubah pertanyaan atau pilihan jawaban.
              </p>
              <Badge tone="brand" className="mt-4">
                Tersedia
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
              <Badge tone="neutral" className="mt-4">
                Prinsip tetap
              </Badge>
            </Card>
          </div>

          <div className="mt-12">
            <h3 className="text-2xl font-extrabold tracking-tight text-ink">
              Fitur utama SIRANI
            </h3>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {mainFeatures.map((feature) => {
                const Icon = feature.icon
                return (
                  <Card key={feature.title} className="p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h4 className="mt-4 text-base font-bold text-ink">
                      {feature.title}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {feature.description}
                    </p>
                  </Card>
                )
              })}
            </div>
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
              Mulai dari membuat akun sampai membaca faktor yang perlu
              diperhatikan. Semua langkah dapat dilakukan langsung di SIRANI.
            </p>
          </div>

          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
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

          <div className="mt-8">
            <Link
              to="/education"
              className={buttonStyles({ variant: 'secondary' })}
            >
              Jelajahi materi edukasi
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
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
                  SIRANI bukan alat diagnosis.
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
                  SIRANI tidak menggantikan pemeriksaan Hb, konsultasi, atau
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
                  Siap mengenal SIRANI lebih dekat?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
                  Buat akun untuk mulai skrining 30 pertanyaan, melihat faktor
                  yang perlu diperhatikan, dan mencatat TTD.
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
