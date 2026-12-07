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

export type MyProfile = {
  uid: string
  name: string
  email: string
  role: 'customer' | 'admin'
  phone?: string
}

export async function fetchMyProfile(): Promise<MyProfile> {
  const call = httpsCallable<Record<string, never>, MyProfile>(functions, 'getMyProfile')
  return (await call({})).data
}

export async function saveMyProfile(input: {
  name: string
  phone?: string
}): Promise<MyProfile> {
  const call = httpsCallable<{ name: string; phone?: string }, MyProfile>(
    functions,
    'updateMyProfile',
  )
  return (await call(input)).data
}
