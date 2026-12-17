import type { AuthSession, AuthUser } from '@supabase/supabase-js'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthState {
  status: AuthStatus
  session: AuthSession | null
  user: AuthUser | null
}

export interface SignInInput {
  email: string
  password: string
}

export interface SignUpInput extends SignInInput {
  displayName: string
}

export type SignInResult =
  | { ok: true; home: string }
  | { ok: false; message: string; unconfirmed?: boolean }

export type SignUpResult =
  | { ok: true; requiresEmailConfirmation: boolean }
  | { ok: false; message: string }

export type SignOutResult =
  | { ok: true }
  | { ok: false; message: string }

export type AuthActionResult =
  | { ok: true }
  | { ok: false; message: string }

export interface AuthContextValue extends AuthState {
  signIn: (input: SignInInput) => Promise<SignInResult>
  signUp: (input: SignUpInput) => Promise<SignUpResult>
  resendConfirmation: (email: string) => Promise<AuthActionResult>
  signOut: () => Promise<SignOutResult>
  requestPasswordReset: (email: string) => Promise<AuthActionResult>
  updatePassword: (password: string) => Promise<AuthActionResult>
}
