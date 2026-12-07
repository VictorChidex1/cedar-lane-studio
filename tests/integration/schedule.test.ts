import { afterAll, beforeAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { createAppointment, cancelAppointment, reassignAppointment, getMyAppointment } = await import(
  '../../functions/src/modules/appointments/service.js'
)
const { getAvailability } = await import('../../functions/src/modules/availability/service.js')
const { saveWorkingHours } = await import('../../functions/src/modules/admin/schedules.js')
const { saveExceptions, deleteException } = await import(
  '../../functions/src/modules/admin/exceptions.js'
)
const { STUDIO_TIME_ZONE } = await import(
  '../../functions/src/config/booking.js'
)
const { toDateKey, zonedTimeToDate } = await import('../../functions/src/shared/time.js')

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const stamp = Date.now()
const SERVICE_ID = `test_schedule_service_${stamp}`
const STAFF_A = `test_schedule_a_${stamp}`
const STAFF_B = `test_schedule_b_${stamp}`
const STAFF_C = `test_schedule_c_${stamp}`
const CUSTOMER = `test_schedule_customer_${stamp}`

const openAllWeek = {}
for (let weekday = 0; weekday < 7; weekday += 1) {
  openAllWeek[String(weekday)] = { isWorking: true, startMinute: 0, endMinute: 1440 }
}

const createdAppointments: string[] = []
const createdExceptions: string[] = []

/** A fixed studio-local hour a few days ahead, so tests never straddle midnight. */
function middayIn(daysAhead: number, hour = 12) {
  const key = toDateKey(new Date(Date.now() + daysAhead * 86400000), STUDIO_TIME_ZONE)
  return zonedTimeToDate(key, hour * 60, STUDIO_TIME_ZONE)
}

async function bookAt(start: Date, staffId: string, requestId: string) {
  const appointment = await createAppointment({
    uid: CUSTOMER,
    serviceId: SERVICE_ID,
    staffId,
    startAt: start.toISOString(),
    requestId,
  })
  createdAppointments.push(appointment.id)
  return appointment
}

beforeAll(async () => {
  await db.doc(`services/${SERVICE_ID}`).set({
    name: 'Schedule Test Service',
    slug: `schedule-test-${stamp}`,
    category: 'Hair',
    description: 'Created by the schedule integration test.',
    durationMinutes: 60,
    price: { amount: 40, currencyCode: 'USD' },
    imageUrl: '/services/test.webp',
    imageAlt: 'Test',
    featured: false,
    isActive: true,
  })
  for (const staffId of [STAFF_A, STAFF_B, STAFF_C]) {
    await db.doc(`staff/${staffId}`).set({
      name: `Schedule ${staffId === STAFF_A ? 'A' : 'B'} ${stamp}`,
      role: 'Tester',
      serviceIds: staffId === STAFF_C ? [] : [SERVICE_ID],
      specialties: ['Testing'],
      bio: 'Created by the schedule integration test.',
      imageUrl: '/team/test.webp',
      bookable: true,
      workingHours: openAllWeek,
      isActive: true,
    })
  }
})

afterAll(async () => {
  const customerJobs = await db
    .collection('notificationJobs')
    .where('recipientId', '==', CUSTOMER)
    .get()
    .catch(() => null)
  for (const job of customerJobs?.docs ?? []) await job.ref.delete().catch(() => {})

  for (const id of createdAppointments) {
    const doc = await db.doc(`appointments/${id}`).get()
    const reservationIds = (doc.data()?.reservationIds ?? []) as string[]
    for (const reservationId of reservationIds) {
      await db.doc(`reservations/${reservationId}`).delete().catch(() => {})
    }
    await doc.ref.delete().catch(() => {})
  }
  for (const id of createdExceptions) {
    await db.doc(`scheduleExceptions/${id}`).delete().catch(() => {})
  }
  const jobs = await db
    .collection('notificationJobs')
    .where('appointmentId', 'in', createdAppointments.slice(0, 10))
    .get()
    .catch(() => null)
  for (const job of jobs?.docs ?? []) await job.ref.delete().catch(() => {})
  await db.doc(`services/${SERVICE_ID}`).delete().catch(() => {})
  await db.doc(`staff/${STAFF_A}`).delete().catch(() => {})
  await db.doc(`staff/${STAFF_B}`).delete().catch(() => {})
  await db.doc(`staff/${STAFF_C}`).delete().catch(() => {})
})

describe('working hours', () => {
  it('rejects a break outside working hours', async () => {
    const hours = structuredClone(openAllWeek) as Record<string, Record<string, unknown>>
    hours['1'] = {
      isWorking: true,
      startMinute: 540,
      endMinute: 1020,
      breakStartMinute: 1020,
      breakEndMinute: 1080,
    }

    await expect(saveWorkingHours(STAFF_A, hours as never)).rejects.toMatchObject({
      code: 'invalid-argument',
    })
  })

  it('closes the day for availability when saved as not working', async () => {
    const date = toDateKey(new Date(Date.now() + 2 * 86400000), STUDIO_TIME_ZONE)
    const weekday = String(new Date(`${date}T00:00:00Z`).getUTCDay())

    const closed = structuredClone(openAllWeek) as Record<string, Record<string, unknown>>
    closed[weekday] = { isWorking: false, startMinute: 0, endMinute: 0 }
    await saveWorkingHours(STAFF_A, closed as never)

    const availability = await getAvailability({
      serviceId: SERVICE_ID,
      staffId: STAFF_A,
      fromDate: date,
      toDate: date,
    })
    expect(availability.days[0]?.slots.length).toBe(0)

    await saveWorkingHours(STAFF_A, openAllWeek as never)
  })
})

describe('schedule exceptions', () => {
  it('blocks a day, then restores it when deleted', async () => {
    const date = toDateKey(new Date(Date.now() + 3 * 86400000), STUDIO_TIME_ZONE)

    const created = await saveExceptions({
      staffId: STAFF_A,
      type: 'annual-leave',
      fromDate: date,
      toDate: date,
    })
    createdExceptions.push(...created.map((entry) => entry.id))

    const blocked = await getAvailability({
      serviceId: SERVICE_ID,
      staffId: STAFF_A,
      fromDate: date,
      toDate: date,
    })
    expect(blocked.days[0]?.slots.length).toBe(0)

    for (const entry of created) {
      await deleteException(entry.id)
      createdExceptions.splice(createdExceptions.indexOf(entry.id), 1)
    }

    const restored = await getAvailability({
      serviceId: SERVICE_ID,
      staffId: STAFF_A,
      fromDate: date,
      toDate: date,
    })
    expect(restored.days[0]?.slots.length).toBeGreaterThan(0)
  })

  it('creates one correctly dated entry per day in a range', async () => {
    const from = toDateKey(new Date(Date.now() + 10 * 86400000), STUDIO_TIME_ZONE)
    const to = toDateKey(new Date(Date.now() + 11 * 86400000), STUDIO_TIME_ZONE)

    const created = await saveExceptions({
      staffId: STAFF_A,
      type: 'annual-leave',
      fromDate: from,
      toDate: to,
    })
    createdExceptions.push(...created.map((entry) => entry.id))

    expect(created.map((entry) => entry.date)).toEqual([from, to])
    expect(created.every((entry) => entry.isFullDay)).toBe(true)
  })
})

describe('administrator cancellation', () => {
  it('lets an admin cancel inside the customer window while the customer cannot', async () => {
    const start = middayIn(3, 14)
    const appointment = await bookAt(start, STAFF_A, `admin-cancel-${stamp}`)
    // Pretend it is one hour before the appointment.
    const nearStart = new Date(start.getTime() - 3600000)

    await expect(
      cancelAppointment(
        { uid: CUSTOMER, isAdmin: false, appointmentId: appointment.id },
        nearStart,
      ),
    ).rejects.toMatchObject({ code: 'failed-precondition' })

    const cancelled = await cancelAppointment(
      { uid: 'test_admin', isAdmin: true, appointmentId: appointment.id },
      nearStart,
    )
    expect(cancelled.status).toBe('cancelled')
  })
})

describe('staff reassignment', () => {
  it('moves reservations to the new team member', async () => {
    const start = middayIn(3, 10)
    const appointment = await bookAt(start, STAFF_A, `reassign-ok-${stamp}`)

    const updated = await reassignAppointment({
      appointmentId: appointment.id,
      staffId: STAFF_B,
      actorUid: 'test_admin',
    })

    expect(updated.staffId).toBe(STAFF_B)
    expect(updated.staff.name).toContain('Schedule B')

    const reservations = await db
      .collection('reservations')
      .where('appointmentId', '==', appointment.id)
      .get()
    expect(reservations.size).toBe(4)
    expect(reservations.docs.every((doc) => doc.data().staffId === STAFF_B)).toBe(true)

    const stored = await db.doc(`appointments/${appointment.id}`).get()
    expect(stored.data()?.staffId).toBe(STAFF_B)
  })

  it('fails without corrupting the appointment when the new member is already booked', async () => {
    const start = middayIn(4, 10)
    const appointment = await bookAt(start, STAFF_A, `reassign-conflict-a-${stamp}`)
    // Occupy the same slot for the other member.
    await bookAt(start, STAFF_B, `reassign-conflict-b-${stamp}`)

    await expect(
      reassignAppointment({
        appointmentId: appointment.id,
        staffId: STAFF_B,
        actorUid: 'test_admin',
      }),
    ).rejects.toMatchObject({ code: 'unavailable' })

    const stored = await db.doc(`appointments/${appointment.id}`).get()
    expect(stored.data()?.staffId).toBe(STAFF_A)
    expect(stored.data()?.status).toBe('confirmed')

    const reservations = await db
      .collection('reservations')
      .where('appointmentId', '==', appointment.id)
      .get()
    expect(reservations.size).toBe(4)
    expect(reservations.docs.every((doc) => doc.data().staffId === STAFF_A)).toBe(true)
  })
})

describe('retrieval and cancellation rules', () => {
  it('returns the appointment to its owner and hides it from others', async () => {
    const start = middayIn(5, 10)
    const appointment = await bookAt(start, STAFF_A, `owner-${stamp}`)

    const mine = await getMyAppointment(CUSTOMER, appointment.id)
    expect(mine.id).toBe(appointment.id)

    await expect(getMyAppointment('someone_else', appointment.id)).rejects.toMatchObject({
      code: 'not-found',
    })

    await expect(getMyAppointment(CUSTOMER, 'missing-appointment')).rejects.toMatchObject({
      code: 'not-found',
    })
  })

  it('refuses a second cancellation of the same appointment', async () => {
    const start = middayIn(5, 11)
    const appointment = await bookAt(start, STAFF_A, `double-cancel-${stamp}`)

    const first = await cancelAppointment({
      uid: CUSTOMER,
      isAdmin: false,
      appointmentId: appointment.id,
    })
    expect(first.status).toBe('cancelled')

    await expect(
      cancelAppointment({ uid: CUSTOMER, isAdmin: false, appointmentId: appointment.id }),
    ).rejects.toMatchObject({ code: 'failed-precondition' })
  })
})

describe('reassignment rejection', () => {
  it('refuses an unqualified member and leaves the appointment intact', async () => {
    const start = middayIn(5, 12)
    const appointment = await bookAt(start, STAFF_A, `reassign-unqualified-${stamp}`)

    await expect(
      reassignAppointment({
        appointmentId: appointment.id,
        staffId: STAFF_C,
        actorUid: 'test_admin',
      }),
    ).rejects.toMatchObject({ code: 'failed-precondition' })

    const stored = await db.doc(`appointments/${appointment.id}`).get()
    expect(stored.data()?.staffId).toBe(STAFF_A)

    const reservations = await db
      .collection('reservations')
      .where('appointmentId', '==', appointment.id)
      .get()
    expect(reservations.size).toBe(4)
    expect(reservations.docs.every((doc) => doc.data().staffId === STAFF_A)).toBe(true)
  })
})
