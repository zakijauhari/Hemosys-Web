import type { AuthSession } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase/client'
import type { SignInInput, SignUpInput } from './auth-types'

export async function readInitialSession(): Promise<AuthSession | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

export function watchAuthState(
  onSessionChange: (session: AuthSession | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    onSessionChange(session)
  })

  return () => data.subscription.unsubscribe()
}

export async function requestSignIn(input: SignInInput) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  })

  return { session: data.session, error }
}

// Redirect selalu same-origin dan path tetap; tidak ada input pengguna.
function appRedirect(path: string): string | undefined {
  if (typeof window === 'undefined') return undefined
  return `${window.location.origin}${path}`
}

export async function requestSignUp(input: SignUpInput) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        display_name: input.displayName,
      },
      emailRedirectTo: appRedirect('/auth/callback'),
    },
  })

  return { session: data.session, error }
}

export async function requestSignOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// Tautan pemulihan resmi Supabase; token tidak dibuat/ditangani aplikasi.
export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: appRedirect('/reset-password'),
  })
  return { error }
}

// Hanya bisa berhasil bila ada sesi (termasuk sesi recovery dari tautan email).
export async function requestPasswordUpdate(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  return { error }
}
