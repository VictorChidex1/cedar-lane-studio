import { afterAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { getUserProfile, updateUserProfile } = await import(
  '../../functions/src/modules/users/service.js'
)

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const stamp = Date.now()
const NEW_UID = `test_profile_new_${stamp}`
const ADMIN_UID = `test_profile_admin_${stamp}`

afterAll(async () => {
  await db.doc(`users/${NEW_UID}`).delete().catch(() => {})
  await db.doc(`users/${ADMIN_UID}`).delete().catch(() => {})
})

describe('customer profile', () => {
  it('creates a profile on first read for an older account', async () => {
    const profile = await getUserProfile({
      uid: NEW_UID,
      email: 'new.customer@example.com',
    })

    expect(profile).toMatchObject({
      uid: NEW_UID,
      email: 'new.customer@example.com',
      role: 'customer',
    })

    const stored = await db.doc(`users/${NEW_UID}`).get()
    expect(stored.exists).toBe(true)
  })

  it('saves name and phone', async () => {
    const updated = await updateUserProfile({
      uid: NEW_UID,
      email: 'new.customer@example.com',
      name: 'Ada Lovelace',
      phone: '+1 (555) 010-1234',
    })

    expect(updated.name).toBe('Ada Lovelace')
    expect(updated.phone).toBe('+1 (555) 010-1234')

    const stored = await db.doc(`users/${NEW_UID}`).get()
    expect(stored.data()?.name).toBe('Ada Lovelace')
    expect(stored.data()?.phone).toBe('+1 (555) 010-1234')
  })

  it('clears the phone when it is removed', async () => {
    const updated = await updateUserProfile({
      uid: NEW_UID,
      email: 'new.customer@example.com',
      name: 'Ada Lovelace',
      phone: '',
    })

    expect(updated.phone).toBeUndefined()
    const stored = await db.doc(`users/${NEW_UID}`).get()
    expect(stored.data()?.phone).toBeUndefined()
  })

  it('rejects a too-short name and an invalid phone', async () => {
    await expect(
      updateUserProfile({ uid: NEW_UID, name: 'A' }),
    ).rejects.toMatchObject({ code: 'invalid-argument' })

    await expect(
      updateUserProfile({ uid: NEW_UID, name: 'Ada Lovelace', phone: 'abc' }),
    ).rejects.toMatchObject({ code: 'invalid-argument' })
  })

  it('cannot change its own role through the profile input', async () => {
    await getUserProfile({ uid: ADMIN_UID, email: 'admin@example.com' })
    await db.doc(`users/${ADMIN_UID}`).update({ role: 'admin' })

    const updated = await updateUserProfile({
      uid: ADMIN_UID,
      name: 'Admin Person',
      // A forged field the callable does not read.
      role: 'customer',
      email: 'attacker@example.com',
    } as never)

    expect(updated.role).toBe('admin')
    expect(updated.email).toBe('admin@example.com')

    const stored = await db.doc(`users/${ADMIN_UID}`).get()
    expect(stored.data()?.role).toBe('admin')
    expect(stored.data()?.email).toBe('admin@example.com')
  })
})
