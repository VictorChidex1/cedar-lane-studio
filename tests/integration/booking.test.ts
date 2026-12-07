import { afterAll, beforeAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { createAppointment, cancelAppointment } = await import(
  '../../functions/src/modules/appointments/service.js'
)
const { getAvailability } = await import(
  '../../functions/src/modules/availability/service.js'
)
const { zonedTimeToDate, toDateKey } = await import('../../functions/src/shared/time.js')
const { STUDIO_TIME_ZONE, SLOT_STEP_MS } = await import(
  '../../functions/src/config/booking.js'
)

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const SERVICE_ID = 'test_service_booking'
const STAFF_ID = 'test_staff_booking'
const CUSTOMER_A = 'test_customer_a'
const CUSTOMER_B = 'test_customer_b'

const everyDay = {}
for (let weekday = 0; weekday < 7; weekday += 1) {
  everyDay[String(weekday)] = {
    isWorking: true,
    startMinute: 0,
    endMinute: 1440,
    breakStartMinute: 60,
    breakEndMinute: 120,
  }
}

function futureSlot(daysAhead: number) {
  const start = zonedTimeToDate(
    toDateKey(new Date(Date.now() + daysAhead * 86400000), STUDIO_TIME_ZONE),
    12 * 60,
    STUDIO_TIME_ZONE,
  )
  return new Date(Math.ceil(start.getTime() / SLOT_STEP_MS) * SLOT_STEP_MS)
}

async function clearAppointmentsFor(customerId: string) {
  const snapshot = await db
    .collection('appointments')
    .where('customerId', '==', customerId)
    .get()
  for (const doc of snapshot.docs) {
    const reservationIds = (doc.data().reservationIds ?? []) as string[]
    for (const id of reservationIds) {
      await db.doc(`reservations/${id}`).delete().catch(() => {})
    }
    await doc.ref.delete()
  }
}

beforeAll(async () => {
  await db.doc(`services/${SERVICE_ID}`).set({
    name: 'Test Service',
    category: 'Test',
    durationMinutes: 60,
    price: { amount: 50, currencyCode: 'USD' },
    imageUrl: '/services/test-booking.webp',
    imageAlt: 'Booking test service',
    isActive: true,
  })
  await db.doc(`staff/${STAFF_ID}`).set({
    name: 'Test Stylist',
    role: 'Tester',
    serviceIds: [SERVICE_ID],
    workingHours: everyDay,
    isActive: true,
  })
})

afterAll(async () => {
  await clearAppointmentsFor(CUSTOMER_A)
  await clearAppointmentsFor(CUSTOMER_B)
  const jobs = await db
    .collection('notificationJobs')
    .where('recipientId', 'in', [CUSTOMER_A, CUSTOMER_B])
    .get()
    .catch(() => null)
  for (const job of jobs?.docs ?? []) await job.ref.delete().catch(() => {})
  await db.doc(`services/${SERVICE_ID}`).delete().catch(() => {})
  await db.doc(`staff/${STAFF_ID}`).delete().catch(() => {})
})

describe('booking integrity', () => {
  it('rejects the second of two simultaneous bookings for the same interval', async () => {
    const start = futureSlot(3)
    const results = await Promise.allSettled([
      createAppointment({
        uid: CUSTOMER_A,
        serviceId: SERVICE_ID,
        staffId: STAFF_ID,
        startAt: start.toISOString(),
        requestId: 'race_a',
      }),
      createAppointment({
        uid: CUSTOMER_B,
        serviceId: SERVICE_ID,
        staffId: STAFF_ID,
        startAt: start.toISOString(),
        requestId: 'race_b',
      }),
    ])

    const fulfilled = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    )

    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason.code).toBe('unavailable')

    // Exactly one appointment and four 15-minute reservations for a 60m service.
    const reservations = await db
      .collection('reservations')
      .where('staffId', '==', STAFF_ID)
      .where('slotStart', '>=', new Date(start.getTime()))
      .where('slotStart', '<', new Date(start.getTime() + 60 * 60000))
      .get()
    expect(reservations.size).toBe(4)

    const appointments = await db
      .collection('appointments')
      .where('staffId', '==', STAFF_ID)
      .where('startAt', '==', new Date(start))
      .get()
    expect(appointments.size).toBe(1)
  })

  it('treats a repeated requestId as an idempotent replay', async () => {
    const start = futureSlot(4)
    const first = await createAppointment({
      uid: CUSTOMER_A,
      serviceId: SERVICE_ID,
      staffId: STAFF_ID,
      startAt: start.toISOString(),
      requestId: 'replay_1',
    })
    const second = await createAppointment({
      uid: CUSTOMER_A,
      serviceId: SERVICE_ID,
      staffId: STAFF_ID,
      startAt: start.toISOString(),
      requestId: 'replay_1',
    })

    expect(second.id).toBe(first.id)
    expect(first.service.imageUrl).toBe('/services/test-booking.webp')
    expect(first.service.imageAlt).toBe('Booking test service')
    const appointments = await db
      .collection('appointments')
      .where('customerId', '==', CUSTOMER_A)
      .where('requestId', '==', 'replay_1')
      .get()
    expect(appointments.size).toBe(1)
  })

  it('releases reservations when a booking is cancelled', async () => {
    const start = futureSlot(5)
    const created = await createAppointment({
      uid: CUSTOMER_A,
      serviceId: SERVICE_ID,
      staffId: STAFF_ID,
      startAt: start.toISOString(),
      requestId: 'cancel_1',
    })

    const cancelled = await cancelAppointment({
      uid: CUSTOMER_A,
      isAdmin: false,
      appointmentId: created.id,
    })
    expect(cancelled.status).toBe('cancelled')

    const stored = await db.doc(`appointments/${created.id}`).get()
    expect(stored.data()?.status).toBe('cancelled')

    const remaining = await db
      .collection('reservations')
      .where('appointmentId', '==', created.id)
      .get()
    expect(remaining.size).toBe(0)

    // The slot is bookable again afterwards.
    const rebooked = await createAppointment({
      uid: CUSTOMER_B,
      serviceId: SERVICE_ID,
      staffId: STAFF_ID,
      startAt: start.toISOString(),
      requestId: 'cancel_2',
    })
    expect(rebooked.status).toBe('confirmed')
  })

  it('omits slots that are already reserved from availability', async () => {
    const start = futureSlot(6)
    await createAppointment({
      uid: CUSTOMER_A,
      serviceId: SERVICE_ID,
      staffId: STAFF_ID,
      startAt: start.toISOString(),
      requestId: 'availability_1',
    })

    const dayKey = toDateKey(start, STUDIO_TIME_ZONE)
    const availability = await getAvailability({
      serviceId: SERVICE_ID,
      staffId: STAFF_ID,
      fromDate: dayKey,
      toDate: dayKey,
    })

    const day = availability.days.find((entry) => entry.date === dayKey)
    expect(day).toBeDefined()
    expect(day?.slots.map((slot) => slot.startAt)).not.toContain(start.toISOString())
  })
})
