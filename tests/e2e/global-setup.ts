import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

export const ADMIN_EMAIL = 'e2e-admin@example.com'
export const ADMIN_PASSWORD = 'E2eAdmin123!'

process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099'
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080'

export default async function globalSetup() {
  if (getApps().length === 0) initializeApp({ projectId: 'demo-cedar-lane-studio' })
  const auth = getAuth()

  let user = await auth.getUserByEmail(ADMIN_EMAIL).catch(() => null)
  if (!user) {
    user = await auth.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      displayName: 'E2E Admin',
    })
  }
  await auth.setCustomUserClaims(user.uid, { admin: true })
}
