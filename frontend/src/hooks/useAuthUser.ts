import { useEffect, useState } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth } from '../lib/firebase'

export type AuthUserState = {
  user: User | null
  loading: boolean
}

// Firebase only reports the restored session after its first onAuthStateChanged
// callback, so `loading` stops auth-dependent UI from flashing the signed-out
// state for an already signed-in visitor.
export function useAuthUser(): AuthUserState {
  const [state, setState] = useState<AuthUserState>({ user: null, loading: true })

  useEffect(() => {
    let active = true
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        if (active) setState({ user, loading: false })
      },
      () => {
        if (active) setState({ user: null, loading: false })
      },
    )

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return state
}
