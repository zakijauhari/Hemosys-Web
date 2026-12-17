import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { AuthSession } from '@supabase/supabase-js'
import {
  getPasswordResetErrorMessage,
  getPasswordUpdateErrorMessage,
  getResendErrorMessage,
  getSignInErrorMessage,
  getSignOutErrorMessage,
  getSignUpErrorMessage,
  isEmailNotConfirmed,
} from './auth-errors'
import { AuthContext } from './auth-context'
import { fetchUserRole, homeForRole } from './role'
import {
  readInitialSession,
  requestPasswordReset as requestPasswordResetService,
  requestPasswordUpdate,
  requestResendConfirmation as requestResendConfirmationService,
  requestSignIn,
  requestSignOut,
  requestSignUp,
  watchAuthState,
} from './auth-service'
import type {
  AuthActionResult,
  AuthState,
  SignInInput,
  SignInResult,
  SignOutResult,
  SignUpInput,
  SignUpResult,
} from './auth-types'

const initialState: AuthState = {
  status: 'loading',
  session: null,
  user: null,
}

function stateFromSession(session: AuthSession | null): AuthState {
  return session
    ? { status: 'authenticated', session, user: session.user }
    : { status: 'unauthenticated', session: null, user: null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState)
  const isMounted = useRef(false)

  useEffect(() => {
    isMounted.current = true
    let cancelled = false
    let initialSettled = false
    let pendingSession: AuthSession | null | undefined

    const applySession = (session: AuthSession | null) => {
      if (cancelled) return
      setState(stateFromSession(session))
    }

    const unsubscribe = watchAuthState((session) => {
      if (cancelled) return
      // The listener can fire before getSession resolves. Keep the newest
      // event so a sign-in during startup is not overwritten by stale storage.
      if (!initialSettled) {
        pendingSession = session
        return
      }
      applySession(session)
    })

    void readInitialSession()
      .then((session) => {
        if (cancelled) return
        initialSettled = true
        applySession(pendingSession !== undefined ? pendingSession : session)
      })
      .catch(() => {
        if (cancelled) return
        initialSettled = true
        applySession(pendingSession ?? null)
      })

    return () => {
      cancelled = true
      isMounted.current = false
      unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (input: SignInInput): Promise<SignInResult> => {
    try {
      const { session, error } = await requestSignIn(input)
      if (error || !session) {
        return {
          ok: false,
          message: getSignInErrorMessage(error),
          ...(isEmailNotConfirmed(error) ? { unconfirmed: true } : {}),
        }
      }

      if (isMounted.current) {
        setState(stateFromSession(session))
      }
      const role = await fetchUserRole(session.access_token)
      return { ok: true, home: homeForRole(role) }
    } catch (error) {
      return { ok: false, message: getSignInErrorMessage(error) }
    }
  }, [])

  const signUp = useCallback(async (input: SignUpInput): Promise<SignUpResult> => {
    try {
      const { session, error } = await requestSignUp(input)
      if (error) {
        return { ok: false, message: getSignUpErrorMessage(error) }
      }

      if (session) {
        if (isMounted.current) {
          setState(stateFromSession(session))
        }
        return { ok: true, requiresEmailConfirmation: false }
      }

      return { ok: true, requiresEmailConfirmation: true }
    } catch (error) {
      return { ok: false, message: getSignUpErrorMessage(error) }
    }
  }, [])

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    try {
      const { error } = await requestSignOut()
      if (error) {
        return { ok: false, message: getSignOutErrorMessage() }
      }

      if (isMounted.current) {
        setState(stateFromSession(null))
      }
      return { ok: true }
    } catch {
      return { ok: false, message: getSignOutErrorMessage() }
    }
  }, [])

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      try {
        const { error } = await requestPasswordResetService(email)
        if (error) {
          return { ok: false, message: getPasswordResetErrorMessage(error) }
        }
        return { ok: true }
      } catch (error) {
        return { ok: false, message: getPasswordResetErrorMessage(error) }
      }
    },
    [],
  )

  const updatePassword = useCallback(
    async (password: string): Promise<AuthActionResult> => {
      try {
        const { error } = await requestPasswordUpdate(password)
        if (error) {
          return { ok: false, message: getPasswordUpdateErrorMessage(error) }
        }
        return { ok: true }
      } catch (error) {
        return { ok: false, message: getPasswordUpdateErrorMessage(error) }
      }
    },
    [],
  )

  const resendConfirmation = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      try {
        const { error } = await requestResendConfirmationService(email)
        if (error) {
          return { ok: false, message: getResendErrorMessage(error) }
        }
        return { ok: true }
      } catch (error) {
        return { ok: false, message: getResendErrorMessage(error) }
      }
    },
    [],
  )

  const value = useMemo(
    () => ({
      ...state,
      signIn,
      signUp,
      resendConfirmation,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [
      state,
      signIn,
      signUp,
      resendConfirmation,
      signOut,
      requestPasswordReset,
      updatePassword,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
