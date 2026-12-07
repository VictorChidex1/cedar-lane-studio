import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099'
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080'

/** Removes the accounts and profiles the browser suite created in the emulator. */
export default async function globalTeardown() {
  if (getApps().length === 0) initializeApp({ projectId: 'demo-cedar-lane-studio' })
  const auth = getAuth()
  const db = getFirestore()

  const accounts = []
  let pageToken: string | undefined
  do {
    const page = await auth.listUsers(1000, pageToken)
    accounts.push(...page.users)
    pageToken = page.pageToken
  } while (pageToken)

  for (const account of accounts) {
    if (!(account.email ?? '').startsWith('e2e-')) continue

    const appointments = await db
      .collection('appointments')
      .where('customerId', '==', account.uid)
      .get()
    for (const appointment of appointments.docs) {
      for (const id of (appointment.data().reservationIds ?? []) as string[]) {
        await db.doc(`reservations/${id}`).delete().catch(() => {})
      }
      const jobs = await db
        .collection('notificationJobs')
        .where('appointmentId', '==', appointment.id)
        .get()
      for (const job of jobs.docs) await job.ref.delete().catch(() => {})
      await appointment.ref.delete().catch(() => {})
    }

    await db.doc(`users/${account.uid}`).delete().catch(() => {})
    await auth.deleteUser(account.uid).catch(() => {})
  }
}
