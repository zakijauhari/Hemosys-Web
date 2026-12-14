import { cx } from '../../lib/cx'

interface LogoProps {
  className?: string
  inverse?: boolean
}

export function Logo({ className, inverse = false }: LogoProps) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <span
        className={cx(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl',
          inverse
            ? 'bg-white/10 text-white ring-1 ring-white/15'
            : 'bg-brand-700 text-white shadow-soft',
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 3.5c3.2 3.4 5.5 6.1 5.5 9a5.5 5.5 0 1 1-11 0c0-2.9 2.3-5.6 5.5-9Z" />
          <path d="M9.5 13.5a2.5 2.5 0 0 0 2.5 2.5" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cx(
            'text-lg font-extrabold tracking-tight',
            inverse ? 'text-white' : 'text-ink',
          )}
        >
          HEMOSYS
        </span>
        <span
          className={cx(
            'mt-1 text-[10px] font-semibold uppercase tracking-[0.16em]',
            inverse ? 'text-white/60' : 'text-muted',
          )}
        >
          Edukasi &amp; skrining awal
        </span>
      </span>
    </span>
  )
}
