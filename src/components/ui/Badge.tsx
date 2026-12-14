import type { HTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

type BadgeTone = 'brand' | 'neutral' | 'warning'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

const tones: Record<BadgeTone, string> = {
  brand: 'border-brand-200 bg-brand-50 text-brand-800',
  neutral: 'border-line bg-surface-muted text-muted',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold',
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}
