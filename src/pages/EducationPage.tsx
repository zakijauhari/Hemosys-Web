import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { buttonStyles } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import {
  ArrowRightIcon,
  ClipboardCheckIcon,
  ShieldCheckIcon,
} from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { EducationIllustration } from '../features/education/illustrations'
import { InfographicGallery } from '../features/education/InfographicGallery'
import {
  educationArticles,
  educationCategories,
} from '../features/education/content'
import {
  getCategoryLabel,
  getReadingMinutes,
} from '../features/education/helpers'
import type { EducationCategoryId } from '../features/education/types'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

type CategoryFilter = EducationCategoryId | 'semua'

export function EducationPage() {
  useDocumentTitle(
    'Edukasi — SIRANI',
    'Materi singkat tentang anemia, zat besi, gizi seimbang, menstruasi, dan Tablet Tambah Darah untuk remaja putri.',
  )

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('semua')
  const featured = educationArticles.find(
    (article) => article.slug === 'mengenal-anemia',
  )
  const visibleArticles =
    activeCategory === 'semua'
      ? educationArticles
      : educationArticles.filter(
          (article) => article.category === activeCategory,
        )

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Pusat edukasi"
        title="Belajar tentang anemia, dengan bahasa yang ramah"
        description="Materi singkat tentang anemia, zat besi, gizi seimbang, menstruasi, dan Tablet Tambah Darah. Disusun untuk remaja putri, dengan sumber yang bisa kamu periksa sendiri."
        badge={
          <Badge tone="brand">
            {educationArticles.length} topik · sumber resmi
          </Badge>
        }
      />

      {featured ? (
        <Card className="mt-8 overflow-hidden border-brand-100 bg-white">
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <Badge tone="brand">{getCategoryLabel(featured.category)}</Badge>
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                {featured.title}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                {featured.summary}
              </p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
                {getReadingMinutes(featured)} menit baca · Diperbarui{' '}
                {featured.updatedAt}
              </p>
              <Link
                to={`/education/${featured.slug}`}
                className={buttonStyles({ className: 'mt-6' })}
              >
                Baca artikel
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
            <EducationIllustration
              name={featured.illustration}
              className="mx-auto w-full max-w-sm rounded-card bg-brand-50/60 p-4"
            />
          </div>
        </Card>
      ) : null}

      <section aria-labelledby="daftar-edukasi" className="mt-12">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              id="daftar-edukasi"
              className="text-2xl font-extrabold tracking-tight text-ink"
            >
              Jelajahi topik
            </h2>
            <p className="mt-1 text-sm text-muted">
              Pilih kategori yang ingin kamu baca terlebih dahulu.
            </p>
          </div>
          <p className="text-sm font-semibold text-muted" role="status">
            {visibleArticles.length} artikel ditampilkan
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter kategori artikel"
          className="mt-5 flex flex-wrap gap-2"
        >
          {[
            { id: 'semua' as const, label: 'Semua' },
            ...educationCategories,
          ].map((category) => {
            const isActive = activeCategory === category.id
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveCategory(category.id)}
                className={
                  isActive
                    ? 'inline-flex items-center rounded-full border border-brand-700 bg-brand-700 px-4 py-2 text-sm font-semibold text-white'
                    : 'inline-flex items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-muted transition hover:border-brand-200 hover:text-brand-800'
                }
              >
                {category.label}
              </button>
            )
          })}
        </div>

        <div
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="education-article-grid"
        >
          {visibleArticles.map((article) => (
            <Card key={article.slug} className="flex h-full flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <Badge tone="brand">{getCategoryLabel(article.category)}</Badge>
                <span className="text-xs font-semibold text-muted">
                  {getReadingMinutes(article)} menit
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold leading-snug text-ink">
                <Link
                  to={`/education/${article.slug}`}
                  className="rounded-lg transition-colors hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                >
                  {article.title}
                </Link>
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                {article.summary}
              </p>
              <Link
                to={`/education/${article.slug}`}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                Baca artikel
                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          ))}
        </div>
      </section>

      <InfographicGallery />

      <Card className="mt-10 overflow-hidden bg-brand-800 p-6 text-white sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white">
              <ClipboardCheckIcon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight">
              Ingin merangkum faktor risikomu?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
              Skrining awal SIRANI membantumu mencatat faktor yang perlu
              diperhatikan. Hasilnya edukatif, bukan diagnosis.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link
              to="/screening"
              className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full bg-white px-5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800"
            >
              Mulai skrining
            </Link>
            <Link
              to="/login"
              className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full border border-white/40 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800"
            >
              Masuk
            </Link>
          </div>
        </div>
      </Card>

      <Card className="mt-6 bg-surface-muted p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-soft">
            <ShieldCheckIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-ink">
              Edukasi, bukan pengganti pemeriksaan
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              Materi disusun dari sumber resmi dan akan ditinjau kembali secara
              berkala. SIRANI tidak memberikan diagnosis, resep, atau dosis
              pribadi. Untuk keluhan atau keputusan pengobatan, konsultasikan
              dengan tenaga kesehatan.
            </p>
          </div>
        </div>
      </Card>
    </Container>
  )
}
