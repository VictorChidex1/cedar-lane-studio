import { afterAll, describe, expect, it } from 'vitest'

process.env.GCLOUD_PROJECT ??= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'

const { initializeApp, getApps } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { saveService, setServiceActive } = await import(
  '../../functions/src/modules/admin/services.js'
)
const { saveStaff } = await import('../../functions/src/modules/admin/staff.js')
const { listServices } = await import('../../functions/src/modules/services/repository.js')
const { getAvailability } = await import('../../functions/src/modules/availability/service.js')

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const stamp = Date.now()
const createdServices: string[] = []
const createdStaff: string[] = []

function serviceInput(name: string, overrides: Record<string, unknown> = {}) {
  return {
    name,
    category: 'Hair',
    description: 'A service created by the admin integration test.',
    durationMinutes: 30,
    priceAmount: 25,
    currencyCode: 'usd',
    imageUrl: '/services/test.webp',
    imageAlt: 'Test service',
    featured: false,
    isActive: true,
    ...overrides,
  }
}

afterAll(async () => {
  for (const id of createdServices) await db.doc(`services/${id}`).delete().catch(() => {})
  for (const id of createdStaff) await db.doc(`staff/${id}`).delete().catch(() => {})
})

describe('administrator catalogue operations', () => {
  it('rejects a duration that is not a 15-minute step', async () => {
    await expect(
      saveService(serviceInput(`Bad Duration ${stamp}`, { durationMinutes: 20 })),
    ).rejects.toMatchObject({ code: 'invalid-argument' })
  })

  it('rejects an unknown category', async () => {
    await expect(
      saveService(serviceInput(`Bad Category ${stamp}`, { category: 'Pets' })),
    ).rejects.toMatchObject({ code: 'invalid-argument' })
  })

  it('creates a service, then hides it from the public list when deactivated', async () => {
    const created = await saveService(serviceInput(`Test Service ${stamp}`))
    createdServices.push(created.id)

    expect(created.active).toBe(true)
    expect(created.slug.length).toBeGreaterThan(0)

    const adminList = await listServices(true)
    expect(adminList.some((service) => service.id === created.id)).toBe(true)

    await setServiceActive(created.id, false)

    const publicList = await listServices(false)
    expect(publicList.some((service) => service.id === created.id)).toBe(false)
  })

  it('reflects qualification changes in availability', async () => {
    const service = await saveService(serviceInput(`Qualified Service ${stamp}`))
    createdServices.push(service.id)

    const memberName = `Test Member ${stamp}`
    const member = await saveStaff({
      name: memberName,
      role: 'Tester',
      serviceIds: [service.id],
      specialties: ['Testing'],
      bio: 'Created by the admin integration test.',
      imageUrl: '/team/test.webp',
      isActive: true,
      bookable: true,
    })
    createdStaff.push(member.id)

    // Qualified: availability resolves (its slots may be empty on a closed day).
    const result = await getAvailability({ serviceId: service.id, staffId: member.id })
    expect(result.timeZone).toBe('America/New_York')

    await saveStaff({
      id: member.id,
      name: memberName,
      role: 'Tester',
      serviceIds: [],
      specialties: ['Testing'],
      bio: 'Created by the admin integration test.',
      imageUrl: '/team/test.webp',
      isActive: true,
      bookable: true,
    })

    await expect(
      getAvailability({ serviceId: service.id, staffId: member.id }),
    ).rejects.toMatchObject({ code: 'failed-precondition' })
  })
})
