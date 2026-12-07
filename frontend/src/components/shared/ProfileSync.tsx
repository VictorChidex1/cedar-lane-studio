import { useEffect, useRef } from 'react'
import { useAuthUser } from '../../hooks/useAuthUser'
import { ensureProfile } from '../../lib/accountApi'

/**
 * Makes sure every signed-in account has a Firestore profile, including people
 * who were already signed in before the profile call existed. Runs once per
 * session per user; failures are logged but never block the UI.
 */
export function ProfileSync() {
  const { user, loading } = useAuthUser()
  const syncedFor = useRef<string | null>(null)

  useEffect(() => {
    if (loading || !user) return
    if (syncedFor.current === user.uid) return

    syncedFor.current = user.uid
    void ensureProfile(user.displayName ?? undefined).catch((error: unknown) => {
      console.warn('Could not sync the Cedar Lane profile', error)
    })
  }, [loading, user])

  return null
}
