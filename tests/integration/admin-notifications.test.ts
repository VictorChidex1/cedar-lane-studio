import { afterAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore, FieldValue, Timestamp } = await import('firebase-admin/firestore')
const { adminListNotificationJobs, adminRetryNotificationJob } = await import(
  '../../functions/src/modules/admin/notifications.js'
)
const { ensureUserProfile } = await import(
  '../../functions/src/modules/users/service.js'
)

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const stamp = Date.now()
const UID = `test_notify_admin_user_${stamp}`
const APPOINTMENT_ID = `test_notify_admin_appointment_${stamp}`
const JOB_ID = `test_notify_admin_job_${stamp}`

afterAll(async () => {
  await db.doc(`notificationJobs/${JOB_ID}`).delete().catch(() => {})
  await db.doc(`appointments/${APPOINTMENT_ID}`).delete().catch(() => {})
  await db.doc(`users/${UID}`).delete().catch(() => {})
})

describe('administrator notification jobs', () => {
  it('lists jobs with appointment and customer context', async () => {
    await ensureUserProfile({
      uid: UID,
      email: 'notify.customer@example.com',
      name: 'Notify Customer',
    })

    await db.doc(`appointments/${APPOINTMENT_ID}`).set({
      customerId: UID,
      staffId: 'staff_test',
      serviceId: 'svc_test',
      startAt: Timestamp.fromDate(new Date(Date.now() + 5 * 86400000)),
      endAt: Timestamp.fromDate(new Date(Date.now() + 5 * 86400000 + 3600000)),
      status: 'confirmed',
      serviceSnapshot: { name: 'Test Facial', durationMinutes: 60, price: { amount: 50, currencyCode: 'USD' } },
      staffSnapshot: { name: 'Test Stylist', role: 'Tester' },
      reservationIds: [],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })

    await db.doc(`notificationJobs/${JOB_ID}`).set({
      appointmentId: APPOINTMENT_ID,
      recipientId: UID,
      type: 'booking_confirmed',
      status: 'failed',
      attempts: 3,
      lastError: 'provider down',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })

    const jobs = await adminListNotificationJobs({ status: 'failed' })
    const entry = jobs.find((job) => job.id === JOB_ID)

    expect(entry).toBeDefined()
    expect(entry).toMatchObject({
      type: 'booking_confirmed',
      status: 'failed',
      attempts: 3,
      lastError: 'provider down',
      serviceName: 'Test Facial',
      staffName: 'Test Stylist',
      customerName: 'Notify Customer',
      customerEmail: 'notify.customer@example.com',
    })
  })

  it('filters jobs by appointment for the detail screen', async () => {
    const otherJobId = `test_notify_admin_job_other_${stamp}`
    await db.doc(`notificationJobs/${otherJobId}`).set({
      appointmentId: 'some_other_appointment',
      recipientId: UID,
      type: 'booking_cancelled',
      status: 'sent',
      attempts: 1,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })

    try {
      const jobs = await adminListNotificationJobs({ appointmentId: APPOINTMENT_ID })
      expect(jobs.map((job) => job.id)).toEqual([JOB_ID])
    } finally {
      await db.doc(`notificationJobs/${otherJobId}`).delete()
    }
  })

  it('retries a failed job and marks it sent', async () => {
    const result = await adminRetryNotificationJob(JOB_ID)

    expect(result.outcome).toBe('sent')
    expect(result.notification.status).toBe('sent')
    expect(result.notification.attempts).toBe(1)
    expect(result.notification.lastError).toBeUndefined()

    const stored = await db.doc(`notificationJobs/${JOB_ID}`).get()
    expect(stored.data()?.status).toBe('sent')
    expect(stored.data()?.attempts).toBe(1)
  })

  it('refuses to retry an already delivered job', async () => {
    await expect(adminRetryNotificationJob(JOB_ID)).rejects.toMatchObject({
      code: 'failed-precondition',
    })
  })
})
