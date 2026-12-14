import type { HTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

export function Card({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        'rounded-card border border-line bg-white shadow-soft',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
