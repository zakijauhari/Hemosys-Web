import { useEffect, useRef, useState } from 'react'
import { buttonStyles } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'

interface Infographic {
  id: string
  title: string
  description: string
  src: string
  alt: string
}

const INFOGRAPHICS: Infographic[] = [
  {
    id: 'anemia',
    title: 'Kenali Anemia',
    description:
      'Gejala 5L, penyebab utama, konsumsi TTD, dan pencegahan anemia pada remaja putri.',
    src: '/infographics/anemia.jpeg',
    alt: 'Poster edukasi Kenali Anemia: gejala, penyebab, TTD, dan pencegahan.',
  },
  {
    id: 'makanan-zat-besi',
    title: 'Makanan Sumber Zat Besi',
    description:
      'Sumber zat besi hewani dan nabati, penyerapan, serta tips pola makan seimbang.',
    src: '/infographics/makanan-zat-besi.jpeg',
    alt: 'Poster edukasi makanan sumber zat besi, sumber hewani dan nabati, serta tips penyerapan.',
  },
]

export function InfographicGallery() {
  const [active, setActive] = useState<Infographic | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!active) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActive(null)
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return

      const first = focusable[0]!
      const last = focusable[focusable.length - 1]!
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      triggerRef.current?.focus()
    }
  }, [active])

  return (
    <section aria-labelledby="infografis-kesehatan" className="mt-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="infografis-kesehatan"
            className="text-2xl font-extrabold tracking-tight text-ink"
          >
            Infografis Kesehatan
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Poster edukasi singkat yang bisa dibuka lebih besar.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {INFOGRAPHICS.map((infographic) => (
          <Card key={infographic.id} className="h-full overflow-hidden">
            <button
              type="button"
              ref={(element) => {
                if (infographic.id === 'anemia') triggerRef.current = element
              }}
              onClick={(event) => {
                triggerRef.current = event.currentTarget
                setActive(infographic)
              }}
              className="flex h-full w-full flex-col rounded-card text-left transition hover:bg-brand-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              aria-label={`Buka infografis ${infographic.title}`}
            >
              <div className="aspect-[4/5] w-full overflow-hidden border-b border-line bg-surface-muted">
                <img
                  src={infographic.src}
                  alt={infographic.alt}
                  loading="lazy"
                  className="aspect-[4/5] h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h3 className="text-lg font-bold text-ink">
                  {infographic.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {infographic.description}
                </p>
              </div>
            </button>
          </Card>
        ))}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted">
        Poster berasal dari materi edukasi Kemenkes RI/Ayo Sehat dan disajikan
        sebagai bahan edukasi umum. SIRANI belum memverifikasi ulang setiap
        angka atau klaim pada poster; ikuti arahan tenaga kesehatan.
      </p>

      {active ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="infographic-dialog-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActive(null)
          }}
        >
          <div
            ref={dialogRef}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
              <h2
                id="infographic-dialog-title"
                className="text-base font-bold text-ink"
              >
                {active.title}
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setActive(null)}
                aria-label="Tutup infografis"
                className={buttonStyles({ variant: 'secondary', size: 'sm' })}
              >
                Tutup
              </button>
            </div>
            <div className="overflow-auto bg-surface-muted p-2 sm:p-4">
              <img
                src={active.src}
                alt={active.alt}
                className="mx-auto h-auto w-full max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}