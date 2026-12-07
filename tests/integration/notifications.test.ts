import { afterAll, beforeAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore, FieldValue } = await import('firebase-admin/firestore')
const { createAppointment } = await import(
  '../../functions/src/modules/appointments/service.js'
)
const { processNotificationJob } = await import(
  '../../functions/src/modules/notifications/worker.js'
)
const { SLOT_STEP_MS, STUDIO_TIME_ZONE } = await import(
  '../../functions/src/config/booking.js'
)
const { toDateKey, zonedTimeToDate } = await import('../../functions/src/shared/time.js')

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const stamp = Date.now()
const SERVICE_ID = `test_notify_service_${stamp}`
const STAFF_ID = `test_notify_staff_${stamp}`
const CUSTOMER = `test_notify_customer_${stamp}`

const createdAppointments: string[] = []
const createdJobs: string[] = []

function middayIn(daysAhead: number, hour = 12) {
  const key = toDateKey(new Date(Date.now() + daysAhead * 86400000), STUDIO_TIME_ZONE)
  return zonedTimeToDate(key, hour * 60, STUDIO_TIME_ZONE)
}

function slotIn(daysAhead: number, hour = 12) {
  const start = middayIn(daysAhead, hour)
  return new Date(Math.ceil(start.getTime() / SLOT_STEP_MS) * SLOT_STEP_MS)
}

async function book(daysAhead: number, requestId: string) {
  const appointment = await createAppointment({
    uid: CUSTOMER,
    serviceId: SERVICE_ID,
    staffId: STAFF_ID,
    startAt: slotIn(daysAhead).toISOString(),
    requestId,
  })
  createdAppointments.push(appointment.id)
  return appointment
}

/**
 * Creates a job that the deployed trigger will skip (status is not "pending" on
 * creation), then flips it to pending so the test drives the worker itself.
 */
async function makeJob(appointmentId: string) {
  const ref = db.collection('notificationJobs').doc()
  await ref.set({
    appointmentId,
    recipientId: CUSTOMER,
    type: 'booking_confirmed',
    status: 'sent',
    attempts: 0,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  await new Promise((resolve) => setTimeout(resolve, 1200))
  await ref.update({ status: 'pending', attempts: 0 })
  createdJobs.push(ref.id)
  return ref.id
}

const failingProvider = {
  name: 'failing',
  async send() {
    throw new Error('provider down')
  },
}

beforeAll(async () => {
  await db.doc(`services/${SERVICE_ID}`).set({
    name: 'Notify Test Service',
    slug: `notify-test-${stamp}`,
    category: 'Hair',
    description: 'Created by the notification integration test.',
    durationMinutes: 30,
    price: { amount: 20, currencyCode: 'USD' },
    imageUrl: '/services/test.webp',
    imageAlt: 'Test',
    featured: false,
    isActive: true,
  })

  const hours = {}
  for (let weekday = 0; weekday < 7; weekday += 1) {
    hours[String(weekday)] = { isWorking: true, startMinute: 0, endMinute: 1440 }
  }
  await db.doc(`staff/${STAFF_ID}`).set({
    name: `Notify Staff ${stamp}`,
    role: 'Tester',
    serviceIds: [SERVICE_ID],
    specialties: ['Testing'],
    bio: 'Created by the notification integration test.',
    imageUrl: '/team/test.webp',
    bookable: true,
    workingHours: hours,
    isActive: true,
  })
})

afterAll(async () => {
  for (const id of createdJobs) await db.doc(`notificationJobs/${id}`).delete().catch(() => {})
  for (const id of createdAppointments) {
    const doc = await db.doc(`appointments/${id}`).get()
    const reservationIds = (doc.data()?.reservationIds ?? []) as string[]
    for (const reservationId of reservationIds) {
      await db.doc(`reservations/${reservationId}`).delete().catch(() => {})
    }
    await doc.ref.delete().catch(() => {})
  }
  const jobs = await db
    .collection('notificationJobs')
    .where('appointmentId', 'in', createdAppointments.slice(0, 10))
    .get()
    .catch(() => null)
  for (const job of jobs?.docs ?? []) await job.ref.delete().catch(() => {})
  await db.doc(`services/${SERVICE_ID}`).delete().catch(() => {})
  await db.doc(`staff/${STAFF_ID}`).delete().catch(() => {})
})

describe('notification jobs', () => {
  it('writes a pending job inside the booking transaction', async () => {
    const appointment = await book(2, `notify-book-${stamp}`)

    const jobs = await db
      .collection('notificationJobs')
      .where('appointmentId', '==', appointment.id)
      .get()

    expect(jobs.size).toBe(1)
    const data = jobs.docs[0].data()
    expect(data.type).toBe('booking_confirmed')
    expect(data.recipientId).toBe(CUSTOMER)
  })

  it('marks a job sent and records the attempt', async () => {
    const appointment = await book(3, `notify-sent-${stamp}`)
    const jobId = await makeJob(appointment.id)

    const outcome = await processNotificationJob(jobId)
    expect(outcome).toBe('sent')

    const stored = await db.doc(`notificationJobs/${jobId}`).get()
    expect(stored.data()?.status).toBe('sent')
    expect(stored.data()?.attempts).toBe(1)
    expect(stored.data()?.processedAt).toBeTruthy()
  })

  it('fails after the bounded retry budget and leaves the appointment confirmed', async () => {
    const appointment = await book(4, `notify-failed-${stamp}`)
    const jobId = await makeJob(appointment.id)

    const outcome = await processNotificationJob(jobId, {
      provider: failingProvider,
      retryDelayMs: 1,
    })
    expect(outcome).toBe('failed')

    const stored = await db.doc(`notificationJobs/${jobId}`).get()
    expect(stored.data()?.status).toBe('failed')
    expect(stored.data()?.attempts).toBe(3)
    expect(stored.data()?.lastError).toBe('provider down')

    // Test 7: delivery failure must not affect the booking.
    const appointmentDoc = await db.doc(`appointments/${appointment.id}`).get()
    expect(appointmentDoc.data()?.status).toBe('confirmed')
    const reservations = await db
      .collection('reservations')
      .where('appointmentId', '==', appointment.id)
      .get()
    expect(reservations.size).toBe(2)
  })

  it('does not deliver the same job twice', async () => {
    const appointment = await book(5, `notify-idempotent-${stamp}`)
    const jobId = await makeJob(appointment.id)

    await processNotificationJob(jobId)
    const second = await processNotificationJob(jobId)
    expect(second).toBe('skipped')
  })
})
