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
  { to: '/dashboard', label: 'Dashboard', end: true },
  { to: '/screening', label: 'Skrining', end: true },
  { to: '/screening/history', label: 'Riwayat Skrining' },
  { to: '/ttd', label: 'Checklist TTD', end: true },
  { to: '/education', label: 'Edukasi' },
  { to: '/profile', label: 'Profil', end: true },
]
