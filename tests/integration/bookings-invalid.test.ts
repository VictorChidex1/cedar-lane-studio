import { afterAll, beforeAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { createAppointment } = await import(
  '../../functions/src/modules/appointments/service.js'
)
const { STUDIO_TIME_ZONE, SLOT_STEP_MS } = await import(
  '../../functions/src/config/booking.js'
)
const { toDateKey, zonedTimeToDate } = await import('../../functions/src/shared/time.js')

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const stamp = Date.now()
const CUSTOMER = `test_invalid_customer_${stamp}`

const SERVICE = `test_invalid_service_${stamp}`
const SERVICE_LONG = `test_invalid_service_long_${stamp}`
const SERVICE_INACTIVE = `test_invalid_service_off_${stamp}`
const STAFF_ALL = `test_invalid_staff_all_${stamp}`
const STAFF_LIMITED = `test_invalid_staff_hours_${stamp}`
const STAFF_INACTIVE = `test_invalid_staff_off_${stamp}`
const STAFF_UNQUALIFIED = `test_invalid_staff_unq_${stamp}`

function hoursFor(openDays: number[], startMinute: number, endMinute: number) {
  const hours = {}
  for (let weekday = 0; weekday < 7; weekday += 1) {
    hours[String(weekday)] = openDays.includes(weekday)
      ? { isWorking: true, startMinute, endMinute }
      : { isWorking: false, startMinute: 0, endMinute: 0 }
  }
  return hours
}

function dateKeyIn(days: number) {
  return toDateKey(new Date(Date.now() + days * 86400000), STUDIO_TIME_ZONE)
}

function at(dateKey: string, hour: number, minute = 0) {
  return zonedTimeToDate(dateKey, hour * 60 + minute, STUDIO_TIME_ZONE)
}

function book(start: Date, serviceId: string, staffId: string, requestId: string) {
  return createAppointment({
    uid: CUSTOMER,
    serviceId,
    staffId,
    startAt: start.toISOString(),
    requestId,
  })
}

beforeAll(async () => {
  const service = (id: string, durationMinutes: number, isActive: boolean) => ({
    name: `Invalid Test ${id}`,
    slug: id,
    category: 'Hair',
    description: 'Created by the invalid-request test.',
    durationMinutes,
    price: { amount: 30, currencyCode: 'USD' },
    imageUrl: '/services/test.webp',
    imageAlt: 'Test',
    featured: false,
    isActive,
  })

  await db.doc(`services/${SERVICE}`).set(service(SERVICE, 60, true))
  await db.doc(`services/${SERVICE_LONG}`).set(service(SERVICE_LONG, 120, true))
  await db.doc(`services/${SERVICE_INACTIVE}`).set(service(SERVICE_INACTIVE, 60, false))

  const staff = (id: string, serviceIds: string[], workingHours: object, isActive = true) => ({
    name: `Invalid Staff ${id}`,
    role: 'Tester',
    serviceIds,
    specialties: ['Testing'],
    bio: 'Created by the invalid-request test.',
    imageUrl: '/team/test.webp',
    bookable: true,
    workingHours,
    isActive,
  })

  await db.doc(`staff/${STAFF_ALL}`).set(staff(STAFF_ALL, [SERVICE, SERVICE_LONG], hoursFor([0, 1, 2, 3, 4, 5, 6], 0, 1440)))
  await db.doc(`staff/${STAFF_LIMITED}`).set(staff(STAFF_LIMITED, [SERVICE, SERVICE_LONG], hoursFor([1, 2, 3, 4, 5], 540, 1020)))
  await db.doc(`staff/${STAFF_INACTIVE}`).set(staff(STAFF_INACTIVE, [SERVICE], hoursFor([0, 1, 2, 3, 4, 5, 6], 0, 1440), false))
  await db.doc(`staff/${STAFF_UNQUALIFIED}`).set(staff(STAFF_UNQUALIFIED, [], hoursFor([0, 1, 2, 3, 4, 5, 6], 0, 1440)))
})

afterAll(async () => {
  for (const id of [SERVICE, SERVICE_LONG, SERVICE_INACTIVE]) {
    await db.doc(`services/${id}`).delete().catch(() => {})
  }
  for (const id of [STAFF_ALL, STAFF_LIMITED, STAFF_INACTIVE, STAFF_UNQUALIFIED]) {
    await db.doc(`staff/${id}`).delete().catch(() => {})
  }
})

describe('invalid appointment requests', () => {
  it('rejects a start time outside working hours', async () => {
    const start = at(dateKeyIn(2), 6, 0)
    await expect(book(start, SERVICE, STAFF_LIMITED, `outside-${stamp}`)).rejects.toMatchObject({
      code: 'failed-precondition',
    })
  })

  it('rejects a closed day', async () => {
    // Find a Sunday at least two days out.
    let day = 2
    while (new Date(Date.now() + day * 86400000).getUTCDay() !== 0) day += 1
    const start = at(dateKeyIn(day), 12, 0)
    await expect(book(start, SERVICE, STAFF_LIMITED, `closed-${stamp}`)).rejects.toMatchObject({
      code: 'failed-precondition',
    })
  })

  it('rejects a start in the past', async () => {
    const start = new Date(Date.now() - 86400000)
    await expect(book(start, SERVICE, STAFF_ALL, `past-${stamp}`)).rejects.toMatchObject({
      code: 'failed-precondition',
    })
  })

  it('rejects a start inside the two-hour notice window', async () => {
    const start = new Date(Math.ceil((Date.now() + 30 * 60000) / SLOT_STEP_MS) * SLOT_STEP_MS)
    await expect(book(start, SERVICE, STAFF_ALL, `notice-${stamp}`)).rejects.toMatchObject({
      code: 'failed-precondition',
    })
  })

  it('rejects a start that is not on the 15-minute grid', async () => {
    const start = at(dateKeyIn(2), 12, 7)
    await expect(book(start, SERVICE, STAFF_ALL, `grid-${stamp}`)).rejects.toMatchObject({
      code: 'invalid-argument',
    })
  })

  it('rejects an appointment that would run past closing time', async () => {
    const start = at(dateKeyIn(2), 16, 0)
    await expect(book(start, SERVICE_LONG, STAFF_LIMITED, `closing-${stamp}`)).rejects.toMatchObject({
      code: 'failed-precondition',
    })
  })

  it('rejects an inactive service', async () => {
    const start = at(dateKeyIn(2), 12, 0)
    await expect(book(start, SERVICE_INACTIVE, STAFF_ALL, `svc-off-${stamp}`)).rejects.toMatchObject({
      code: 'not-found',
    })
  })

  it('rejects an inactive team member', async () => {
    const start = at(dateKeyIn(2), 12, 0)
    await expect(book(start, SERVICE, STAFF_INACTIVE, `staff-off-${stamp}`)).rejects.toMatchObject({
      code: 'not-found',
    })
  })

  it('rejects a team member who is not qualified for the service', async () => {
    const start = at(dateKeyIn(2), 12, 0)
    await expect(book(start, SERVICE, STAFF_UNQUALIFIED, `unq-${stamp}`)).rejects.toMatchObject({
      code: 'failed-precondition',
    })
  })
})
