// Production smoke test for Phase 10 item 92.
//
// Creates a throwaway Firebase account, exercises the real production callables
// (profile → availability → book → conflict → history → cancel → authorisation)
// and removes every record it created in a finally block. It prints the ids it
// touched so a partial cleanup can be finished by hand.
//
//   node scripts/prod-smoke.mjs
//
// Requires Application Default Credentials with access to cedar-lane-studio.
import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const PROJECT = 'cedar-lane-studio'
const ORIGIN = 'https://cedar-lane-studio.vercel.app'
const BASE = `https://us-central1-${PROJECT}.cloudfunctions.net`

const stamp = Date.now()
const uid = `smoke_${stamp}`
const email = `smoke-${stamp}@example.com`
const password = `Smoke-${stamp}-Aa1!`

const created = { appointmentIds: [], jobIds: [], reservationIds: [], profile: false }
const results = []

function record(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

async function call(name, data, token) {
  const response = await fetch(`${BASE}/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ data }),
  })
  const body = await response.json().catch(() => ({}))
  return { status: response.status, body }
}

async function findApiKey() {
  const html = await (await fetch(ORIGIN)).text()
  const asset = html.match(/assets\/index-[A-Za-z0-9_-]+\.js/)?.[0]
  if (!asset) throw new Error('could not find the production JS bundle')
  const js = await (await fetch(`${ORIGIN}/${asset}`)).text()
  const key = js.match(/AIza[0-9A-Za-z_-]{20,}/)?.[0]
  if (!key) throw new Error('could not read the Firebase web API key from the bundle')
  return key
}

async function cleanup(app, db, auth) {
  console.log('\nCleanup')
  const appointmentIds = new Set(created.appointmentIds)

  // Anything still linked to the throwaway uid, even if a step failed early.
  const byCustomer = await db
    .collection('appointments')
    .where('customerId', '==', uid)
    .get()
    .catch(() => null)
  for (const doc of byCustomer?.docs ?? []) appointmentIds.add(doc.id)

  for (const id of appointmentIds) {
    const snapshot = await db.doc(`appointments/${id}`).get().catch(() => null)
    const reservationIds = snapshot?.data()?.reservationIds ?? []
    for (const reservationId of reservationIds) {
      await db.doc(`reservations/${reservationId}`).delete().catch(() => {})
      created.reservationIds.push(reservationId)
    }
    const jobs = await db
      .collection('notificationJobs')
      .where('appointmentId', '==', id)
      .get()
      .catch(() => null)
    for (const job of jobs?.docs ?? []) {
      await job.ref.delete().catch(() => {})
      created.jobIds.push(job.id)
    }
    await db.doc(`appointments/${id}`).delete().catch(() => {})
  }

  await db.doc(`users/${uid}`).delete().catch(() => {})
  await auth.deleteUser(uid).catch(() => {})

  // Verify.
  const remainingAppointments = await db
    .collection('appointments')
    .where('customerId', '==', uid)
    .get()
    .catch(() => null)
  const remainingUser = await db.doc(`users/${uid}`).get().catch(() => null)
  const authUser = await auth.getUser(uid).catch(() => null)

  const clean =
    (remainingAppointments?.size ?? 0) === 0 && !remainingUser?.exists && !authUser
  console.log(`throwaway uid: ${uid}`)
  console.log(`appointment ids: ${[...appointmentIds].join(', ') || '(none)'}`)
  console.log(`cleanup verified: ${clean ? 'yes' : 'NO — inspect the ids above'}`)
  return clean
}

async function main() {
  const app = initializeApp({ projectId: PROJECT, credential: applicationDefault() })
  const auth = getAuth(app)
  const db = getFirestore(app)

  let clean = false
  try {
    const apiKey = await findApiKey()
    record('production bundle exposes the Firebase API key', Boolean(apiKey))

    await auth.createUser({ uid, email, password, displayName: 'Smoke Test' })
    const signIn = await (
      await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, returnSecureToken: true }),
        },
      )
    ).json()
    const token = signIn.idToken
    record('throwaway account signs in', Boolean(token))

    const profile = await call('getMyProfile', {}, token)
    created.profile = profile.status === 200
    record('getMyProfile creates the profile', profile.status === 200, `status ${profile.status}`)

    const saved = await call(
      'updateMyProfile',
      { name: 'Smoke Test', phone: '+1 555 010 0000' },
      token,
    )
    record(
      'updateMyProfile saves name and phone',
      saved.status === 200 && saved.body.result?.phone === '+1 555 010 0000',
    )

    const anonymousAdmin = await call('adminListServices', {})
    record('admin callable rejects anonymous callers', anonymousAdmin.status === 401)

    const customerAdmin = await call('adminListServices', {}, token)
    record('admin callable rejects a customer token', customerAdmin.status === 403)

    const catalogue = await call('listServices', {})
    record(
      'public catalogue returns services',
      catalogue.status === 200 && (catalogue.body.result?.services?.length ?? 0) > 0,
      `${catalogue.body.result?.services?.length ?? 0} services`,
    )

    let slot
    let serviceId
    let staffId
    for (const [s, st] of [
      ['svc_relaxation_massage', 'staff_daniel_brooks'],
      ['svc_signature_facial', 'staff_olivia_bennett'],
      ['svc_signature_haircut_styling', 'staff_amelia_hart'],
    ]) {
      const availability = await call('getAvailability', { serviceId: s, staffId: st })
      // Customers may only cancel more than 24 hours ahead, so pick such a slot.
      const cutoff = Date.now() + 24 * 3600 * 1000
      const first = availability.body.result?.days
        ?.flatMap((day) => day.slots)
        .find((entry) => new Date(entry.startAt).getTime() > cutoff)
      if (first) {
        slot = first
        serviceId = s
        staffId = st
        break
      }
    }
    record('availability returns a bookable slot', Boolean(slot), slot?.startAt ?? 'none found')
    if (!slot) throw new Error('no availability; aborting writes')

    const booking = await call(
      'createAppointment',
      { serviceId, staffId, startAt: slot.startAt, requestId: `smoke-${stamp}` },
      token,
    )
    const appointmentId = booking.body.result?.id
    if (appointmentId) created.appointmentIds.push(appointmentId)
    record('createAppointment books the slot', booking.status === 200 && Boolean(appointmentId))

    const conflicting = await call(
      'createAppointment',
      { serviceId, staffId, startAt: slot.startAt, requestId: `smoke-conflict-${stamp}` },
      token,
    )
    record(
      'a second booking of the same slot is refused',
      conflicting.status === 409,
      `status ${conflicting.status}`,
    )

    const history = await call('listMyAppointments', {}, token)
    record(
      'appointment appears in customer history',
      history.status === 200 &&
        history.body.result?.appointments?.some((entry) => entry.id === appointmentId),
    )

    const fetched = await call('getMyAppointment', { appointmentId }, token)
    record('single appointment lookup works', fetched.status === 200)

    const cancelled = await call('cancelAppointment', { appointmentId }, token)
    record(
      'cancellation succeeds',
      cancelled.status === 200 && cancelled.body.result?.status === 'cancelled',
    )

    const afterCancel = await call('listMyAppointments', {}, token)
    const cancelledEntry = afterCancel.body.result?.appointments?.find(
      (entry) => entry.id === appointmentId,
    )
    record('cancelled appointment shows as cancelled', cancelledEntry?.status === 'cancelled')

    const page = await fetch(`${ORIGIN}/services`)
    record('production site serves the app shell', page.status === 200)
  } catch (error) {
    record('smoke run completed without throwing', false, error.message)
  } finally {
    clean = await cleanup(app, db, auth)
  }

  const failed = results.filter((result) => !result.ok).length
  console.log(`\n${results.length - failed}/${results.length} checks passed`)
  console.log(`production left clean: ${clean ? 'yes' : 'NO'}`)
  process.exit(failed === 0 && clean ? 0 : 1)
}

await main()
