import { afterAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { ensureUserProfile, getCustomerIdentities } = await import(
  '../../functions/src/modules/users/service.js'
)

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const uid = `test_user_profile_${Date.now()}`

afterAll(async () => {
  await db.doc(`users/${uid}`).delete().catch(() => {})
})

describe('user profiles', () => {
  it('creates a customer profile on first call', async () => {
    const profile = await ensureUserProfile({
      uid,
      email: 'customer@example.com',
      name: 'Test Customer',
    })

    expect(profile).toMatchObject({ uid, name: 'Test Customer', role: 'customer' })

    const stored = await db.doc(`users/${uid}`).get()
    expect(stored.exists).toBe(true)
    expect(stored.data()?.role).toBe('customer')
  })

  it('updates the name without duplicating or changing the role', async () => {
    const updated = await ensureUserProfile({
      uid,
      email: 'customer@example.com',
      name: 'Renamed Customer',
    })

    expect(updated.name).toBe('Renamed Customer')

    const stored = await db.doc(`users/${uid}`).get()
    expect(stored.data()?.role).toBe('customer')
    expect(stored.data()?.name).toBe('Renamed Customer')
  })

  it('preserves an administrator role set outside the callable', async () => {
    await db.doc(`users/${uid}`).update({ role: 'admin' })
    const profile = await ensureUserProfile({ uid, email: 'customer@example.com' })
    expect(profile.role).toBe('admin')
  })

  it('creates an administrator profile when the token carries the claim', async () => {
    const adminUid = `test_admin_profile_${Date.now()}`
    const profile = await ensureUserProfile({
      uid: adminUid,
      email: 'admin@example.com',
      name: 'Admin Person',
      isAdmin: true,
    })
    expect(profile.role).toBe('admin')

    const stored = await db.doc(`users/${adminUid}`).get()
    expect(stored.data()?.role).toBe('admin')
    await db.doc(`users/${adminUid}`).delete()
  })

  it('resolves customer identities for administrator screens', async () => {
    const identities = await getCustomerIdentities([uid, 'missing_user'])
    expect(identities.get(uid)?.name).toBe('Renamed Customer')
    expect(identities.get(uid)?.email).toBe('customer@example.com')
    expect(identities.has('missing_user')).toBe(false)
  })
})
