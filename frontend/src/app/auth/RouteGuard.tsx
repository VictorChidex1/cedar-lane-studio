import { useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { Link, Navigate, useLocation } from 'react-router'
import { auth } from '../../lib/firebase'
import { LoadingState } from '../../components/ui/StatusPanel'

type RouteGuardProps = {
  children: ReactNode
  access: 'customer' | 'admin'
}

type GuardState = 'loading' | 'signed-out' | 'allowed' | 'forbidden' | 'error'

export function RouteGuard({ children, access }: RouteGuardProps) {
  const [state, setState] = useState<GuardState>('loading')
  const [user, setUser] = useState<User | null>(null)
  const location = useLocation()

  useEffect(() => {
    let active = true
    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        if (!active) return
        setUser(currentUser)

        if (!currentUser) {
          setState('signed-out')
          return
        }

        if (access === 'customer') {
          setState('allowed')
          return
        }

        try {
          const token = await currentUser.getIdTokenResult()
          if (active) setState(token.claims.admin === true ? 'allowed' : 'forbidden')
        } catch {
          if (active) setState('error')
        }
      },
      () => {
        if (active) setState('error')
      },
    )

    return () => {
      active = false
      unsubscribe()
    }
  }, [access])

  async function refreshAccess() {
    if (!user) return
    setState('loading')
    try {
      // forceRefresh reissues the ID token so a newly granted claim is visible.
      const token = await user.getIdTokenResult(true)
      setState(access === 'customer' || token.claims.admin === true ? 'allowed' : 'forbidden')
    } catch {
      setState('error')
    }
  }

  if (state === 'loading') return <LoadingState label="Checking your access…" />
  if (state === 'error') {
    return (
      <main className="standalone-state">
        <div className="state-panel state-panel--error" role="alert">
          <span className="state-icon" aria-hidden="true">!</span>
          <h1>We couldn’t check your access</h1>
          <p>Please refresh and try again.</p>
          <button className="button button--primary" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </main>
    )
  }
  if (state === 'signed-out') {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?next=${next}`} replace state={{ from: location }} />
  }
  if (state === 'forbidden') {
    return (
      <main className="standalone-state">
        <div className="state-panel state-panel--empty">
          <span className="state-icon" aria-hidden="true">↗</span>
          <h1>Studio access required</h1>
          <p>This account doesn’t have administrator access.</p>
          <p className="state-panel__hint">
            If access was granted just now, refresh it — claims are only picked up when a new token is issued.
          </p>
          <div className="state-panel__actions">
            <button className="button button--primary" onClick={() => void refreshAccess()} type="button">
              Refresh access
            </button>
            <Link className="text-link" to="/">Return to Cedar Lane</Link>
          </div>
        </div>
      </main>
    )
  }

  return <>{user ? children : null}</>
}
