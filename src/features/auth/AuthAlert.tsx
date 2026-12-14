import type { HTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

type AuthAlertTone = 'error' | 'info' | 'success'

interface AuthAlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AuthAlertTone
}

const tones: Record<AuthAlertTone, string> = {
  error: 'border-red-200 bg-red-50 text-red-900',
  info: 'border-brand-200 bg-brand-50 text-brand-900',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-950',
}

export function AuthAlert({
  tone = 'error',
  className,
  children,
  ...props
}: AuthAlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'rounded-xl border px-4 py-3 text-sm leading-relaxed',
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
