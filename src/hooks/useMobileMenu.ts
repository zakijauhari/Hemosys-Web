import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

// Menutup menu seluler saat rute berubah atau pengguna menekan Escape.
export function useMobileMenu() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return {
    open,
    triggerRef,
    toggle: () => setOpen((value) => !value),
    close: () => setOpen(false),
  }
}
