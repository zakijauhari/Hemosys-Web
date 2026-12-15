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

export async function requestSignUp(input: SignUpInput) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        display_name: input.displayName,
      },
      emailRedirectTo:
        typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  })

  return { session: data.session, error }
}

export async function requestSignOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}
