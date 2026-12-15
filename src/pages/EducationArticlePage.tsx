import { Link, useParams } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { buttonStyles } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ShieldCheckIcon,
} from '../components/ui/Icons'
import { ArticleContent } from '../features/education/ArticleContent'
import {
  getArticleBySlug,
  getArticleReferences,
  getCategoryLabel,
  getReadingMinutes,
  getRelatedArticles,
} from '../features/education/helpers'
import { EducationIllustration } from '../features/education/illustrations'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function EducationArticlePage() {
  const { slug } = useParams()
  const article = getArticleBySlug(slug)

  useDocumentTitle(
    article
      ? `${article.title} — HEMOSYS`
      : 'Artikel tidak ditemukan — HEMOSYS',
    article?.summary,
  )

  if (!article) {
    return (
      <Container className="py-16 text-center sm:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
          Pusat edukasi
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Artikel tidak ditemukan
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
          Alamat artikel yang kamu buka tidak tersedia. Kembali ke pusat
          edukasi untuk melihat semua topik.
        </p>
        <Link to="/education" className={buttonStyles({ className: 'mt-8' })}>
          Kembali ke pusat edukasi
        </Link>
      </Container>
    )
  }

  const references = getArticleReferences(article)
  const relatedArticles = getRelatedArticles(article)
  const readingMinutes = getReadingMinutes(article)

  return (
    <Container className="py-10 sm:py-14">
      <Link
        to="/education"
        className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Kembali ke pusat edukasi
      </Link>

      <article className="mx-auto mt-6 max-w-3xl">
        <Badge tone="brand">{getCategoryLabel(article.category)}</Badge>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
          {article.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
          {article.summary}
        </p>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
          {readingMinutes} menit baca · Diperbarui {article.updatedAt}
        </p>

        <EducationIllustration
          name={article.illustration}
          className="mt-6 rounded-card border border-brand-100 bg-brand-50/60 p-4 sm:p-6"
        />

        <Card className="mt-8 p-5 sm:p-8">
          <ArticleContent blocks={article.blocks} />
        </Card>

        <section aria-labelledby="sumber" className="mt-10">
          <h2
            id="sumber"
            className="text-xl font-extrabold tracking-tight text-ink"
          >
            Sumber dan bacaan lanjutan
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Materi ini disusun dari sumber resmi berikut. Tautan terbuka di tab
            baru. Diakses {references[0]?.accessed ?? article.updatedAt}.
          </p>
          <ol className="mt-4 space-y-4">
            {references.map((reference) => (
              <li
                key={reference.url}
                className="rounded-2xl border border-line bg-white p-4"
              >
                <a
                  href={reference.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-brand-700 underline-offset-4 transition-colors hover:text-brand-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                >
                  {reference.title}
                  <span className="sr-only"> (situs eksternal)</span>
                </a>
                <p className="mt-1 text-sm text-muted">
                  {reference.publisher} · {reference.date}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <Card className="mt-8 bg-surface-muted p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-soft">
              <ShieldCheckIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">
                Informasi edukatif, bukan diagnosis
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Artikel ini bersifat umum dan tidak menggantikan pemeriksaan,
                diagnosis, atau saran medis dari tenaga kesehatan. Jika kamu
                memiliki keluhan atau kondisi khusus, konsultasikan dengan
                tenaga kesehatan.
              </p>
            </div>
          </div>
        </Card>
      </article>

      <Card className="mx-auto mt-10 flex max-w-3xl flex-col gap-4 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-lg font-bold text-ink">
            Ingin merangkum faktor risikomu?
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Skrining awal HEMOSYS bersifat edukatif, bukan diagnosis.
          </p>
        </div>
        <Link
          to="/screening"
          className={buttonStyles({ className: 'shrink-0' })}
        >
          Mulai skrining
        </Link>
      </Card>

      {relatedArticles.length > 0 ? (
        <section aria-labelledby="artikel-terkait" className="mt-12">
          <h2
            id="artikel-terkait"
            className="text-2xl font-extrabold tracking-tight text-ink"
          >
            Artikel terkait
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {relatedArticles.map((related) => (
              <Card key={related.slug} className="flex h-full flex-col p-6">
                <Badge tone="brand">{getCategoryLabel(related.category)}</Badge>
                <h3 className="mt-4 text-lg font-bold leading-snug text-ink">
                  <Link
                    to={`/education/${related.slug}`}
                    className="rounded-lg transition-colors hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                  >
                    {related.title}
                  </Link>
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {related.summary}
                </p>
                <Link
                  to={`/education/${related.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                >
                  Baca artikel
                  <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </Container>
  )
}
