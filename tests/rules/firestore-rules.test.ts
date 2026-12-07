import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, it } from 'vitest'

const { initializeTestEnvironment, assertFails } = await import(
  '@firebase/rules-unit-testing'
)

const RULES = readFileSync('firestore.rules', 'utf8')
const COLLECTIONS = [
  'users',
  'services',
  'staff',
  'appointments',
  'reservations',
  'scheduleExceptions',
  'notificationJobs',
]

let env: Awaited<ReturnType<typeof initializeTestEnvironment>>

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cedar-lane-studio',
    firestore: { host: '127.0.0.1', port: 8080, rules: RULES },
  })
})

afterAll(async () => {
  await env?.cleanup()
})

describe('firestore security rules', () => {
  for (const collection of COLLECTIONS) {
    it(`denies anonymous reads and writes on ${collection}`, async () => {
      const db = env.unauthenticatedContext().firestore()
      const ref = db.collection(collection).doc('rules-probe')

      await assertFails(ref.get())
      await assertFails(ref.set({ probe: true }))
      await assertFails(ref.delete())
    })

    it(`denies signed-in client reads and writes on ${collection}`, async () => {
      const db = env.authenticatedContext('rules-user').firestore()
      const ref = db.collection(collection).doc('rules-probe')

      await assertFails(ref.get())
      await assertFails(ref.set({ probe: true }))
      await assertFails(ref.delete())
    })

    it(`denies anonymous collection queries on ${collection}`, async () => {
      const db = env.unauthenticatedContext().firestore()
      await assertFails(db.collection(collection).limit(1).get())
    })

    it(`denies collection queries on ${collection}`, async () => {
      const db = env.authenticatedContext('rules-user', { admin: true }).firestore()
      await assertFails(db.collection(collection).limit(1).get())
    })

    it(`denies nested documents under ${collection}`, async () => {
      const anonymous = env.unauthenticatedContext().firestore()
      const signedIn = env.authenticatedContext('rules-user').firestore()

      const anonymousNested = anonymous
        .collection(collection)
        .doc('rules-probe')
        .collection('nested')
        .doc('child')
      await assertFails(anonymousNested.get())
      await assertFails(anonymousNested.set({ probe: true }))

      const signedInNested = signedIn
        .collection(collection)
        .doc('rules-probe')
        .collection('nested')
        .doc('child')
      await assertFails(signedInNested.get())
      await assertFails(signedInNested.set({ probe: true }))
    })
  }
})
