export interface NavItem {
  to: string
  label: string
  end?: boolean
}

export const publicNavigation: NavItem[] = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/education', label: 'Edukasi' },
]

export const appNavigation: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/education', label: 'Edukasi' },
  { to: '/profile', label: 'Profil' },
]
