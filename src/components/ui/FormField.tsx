import type { InputHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'

export interface FormFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  id: string
  label: string
  hint?: string
  error?: string
  endAdornment?: ReactNode
  className?: string
}

export function FormField({
  id,
  label,
  hint,
  error,
  endAdornment,
  className,
  'aria-describedby': ariaDescribedBy,
  ...inputProps
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy =
    [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cx('space-y-2', className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          {...inputProps}
          id={id}
          aria-invalid={error ? true : inputProps['aria-invalid']}
          aria-describedby={describedBy}
          className={cx(
            'h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-ink shadow-sm transition placeholder:text-muted/70 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : 'border-line focus:border-brand-500 focus:ring-brand-200',
            endAdornment ? 'pr-12' : undefined,
          )}
        />
        {endAdornment ? (
          <span className="absolute inset-y-0 right-1.5 flex items-center">
            {endAdornment}
          </span>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}
