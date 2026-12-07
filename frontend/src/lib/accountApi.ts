import { httpsCallable } from 'firebase/functions'
import { functions } from './firebase'

/**
 * Creates or refreshes the caller's profile document. Best-effort: a failure
 * must never block sign-in, and the next sign-in backfills it.
 */
export async function ensureProfile(name?: string): Promise<void> {
  const call = httpsCallable<{ name?: string }, unknown>(functions, 'ensureUserProfile')
  await call({ name })
}
