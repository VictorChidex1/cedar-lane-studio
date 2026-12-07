import { afterAll, beforeAll, describe, expect, it } from 'vitest'

process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getAuth } = await import('firebase-admin/auth')
const { getFirestore } = await import('firebase-admin/firestore')

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const auth = getAuth()
const db = getFirestore()

const BASE = `http://127.0.0.1:5001/${process.env.GCLOUD_PROJECT}/us-central1`
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1'

const stamp = Date.now()
const CUSTOMER_UID = `test_matrix_customer_${stamp}`
const ADMIN_UID = `test_matrix_admin_${stamp}`

const ADMIN_CALLABLES = [
  'adminListServices',
  'adminGetService',
  'adminSaveService',
  'adminSetServiceActive',
  'adminListStaff',
  'adminGetStaff',
  'adminSaveStaff',
  'adminSetStaffActive',
  'getAdminOverview',
  'adminListSchedules',
  'adminSaveWorkingHours',
  'adminListExceptions',
  'adminSaveExceptions',
  'adminDeleteException',
  'adminListAppointments',
  'adminGetAppointment',
  'adminReassignAppointment',
  'adminListNotificationJobs',
  'adminRetryNotificationJob',
]

const USER_CALLABLES = [
  'createAppointment',
  'listMyAppointments',
  'cancelAppointment',
  'getMyAppointment',
  'getMyProfile',
  'updateMyProfile',
]

const PUBLIC_CALLABLES = ['listServices', 'listStaff', 'getAvailability']

let customerToken = ''
let adminToken = ''

async function signIn(uid: string) {
  const customToken = await auth.createCustomToken(uid)
  const response = await fetch(
    `${AUTH}/accounts:signInWithCustomToken?key=fake-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    },
  )
  const body = await response.json()
  if (!body.idToken) throw new Error(`sign-in failed for ${uid}`)
  return body.idToken as string
}

async function call(name: string, token?: string) {
  const response = await fetch(`${BASE}/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ data: {} }),
  })
  return response.status
}

beforeAll(async () => {
  // The account has to exist before claims can be attached to it.
  await auth
    .createUser({ uid: ADMIN_UID, email: `matrix_admin_${stamp}@example.com` })
    .catch(() => undefined)
  await auth
    .createUser({ uid: CUSTOMER_UID, email: `matrix_customer_${stamp}@example.com` })
    .catch(() => undefined)
  await auth.setCustomUserClaims(ADMIN_UID, { admin: true })

  adminToken = await signIn(ADMIN_UID)
  customerToken = await signIn(CUSTOMER_UID)
})

afterAll(async () => {
  await db.doc(`users/${CUSTOMER_UID}`).delete().catch(() => {})
  await db.doc(`users/${ADMIN_UID}`).delete().catch(() => {})
  await auth.deleteUser(CUSTOMER_UID).catch(() => {})
  await auth.deleteUser(ADMIN_UID).catch(() => {})
})

describe('administrator callables', () => {
  for (const name of ADMIN_CALLABLES) {
    it(`${name} rejects anonymous callers`, async () => {
      expect(await call(name)).toBe(401)
    })

    it(`${name} rejects a customer`, async () => {
      expect(await call(name, customerToken)).toBe(403)
    })

    it(`${name} admits an administrator`, async () => {
      const status = await call(name, adminToken)
      expect([401, 403]).not.toContain(status)
    })
  }
})

describe('customer callables', () => {
  for (const name of USER_CALLABLES) {
    it(`${name} rejects anonymous callers`, async () => {
      expect(await call(name)).toBe(401)
    })

    it(`${name} admits a signed-in customer`, async () => {
      const status = await call(name, customerToken)
      expect([401, 403]).not.toContain(status)
    })
  }
})

describe('public callables', () => {
  for (const name of PUBLIC_CALLABLES) {
    it(`${name} is callable without authentication`, async () => {
      const status = await call(name)
      expect([401, 403]).not.toContain(status)
    })
  }
})
