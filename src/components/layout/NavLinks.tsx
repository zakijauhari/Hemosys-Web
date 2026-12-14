import { NavLink } from 'react-router-dom'
import type { NavItem } from '../../app/navigation'
import { cx } from '../../lib/cx'

interface NavLinksProps {
  items: NavItem[]
  mobile?: boolean
  onNavigate?: () => void
}

export function NavLinks({
  items,
  mobile = false,
  onNavigate,
}: NavLinksProps) {
  return (
    <>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cx(
              'font-medium transition-colors',
              mobile
                ? 'block rounded-xl px-4 py-3 text-base'
                : 'rounded-full px-3.5 py-2 text-sm',
              isActive
                ? 'bg-brand-50 text-brand-800'
                : 'text-muted hover:bg-surface-muted hover:text-ink',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </>
  )
}
