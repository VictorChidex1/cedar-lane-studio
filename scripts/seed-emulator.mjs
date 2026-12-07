// Seeds the emulator with the service catalogue and staff schedule the backend
// needs. Imports the frontend demo data directly (Node strips the types) so the
// doc IDs can never drift from what the UI links to.
process.env.GCLOUD_PROJECT ||= 'demo-cedar-lane-studio'
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080'

const { initializeApp } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { serviceCatalog } = await import('../frontend/src/features/services/serviceCatalog.ts')
const { teamMembers } = await import('../frontend/src/features/team/teamMembers.ts')

initializeApp({ projectId: process.env.GCLOUD_PROJECT })
const db = getFirestore()

const CLOSED = { isWorking: false, startMinute: 0, endMinute: 0 }

const day = (startMinute, endMinute, breakStartMinute, breakEndMinute) => ({
  isWorking: true,
  startMinute,
  endMinute,
  breakStartMinute,
  breakEndMinute,
})

const weekly = (openDays, startMinute, endMinute, breakStart, breakEnd) => {
  const hours = {}
  for (let weekday = 0; weekday < 7; weekday += 1) {
    hours[String(weekday)] = openDays.includes(weekday)
      ? day(startMinute, endMinute, breakStart, breakEnd)
      : CLOSED
  }
  return hours
}

// Tue (2) .. Sat (6)
const schedule = {
  staff_amelia_hart: weekly([2, 3, 4, 5, 6], 540, 1020, 750, 810),
  // Mon (1), Wed (3) .. Sat (6)
  staff_olivia_bennett: weekly([1, 3, 4, 5, 6], 600, 1080, 780, 840),
  staff_sophie_reed: weekly([2, 3, 4, 5, 6], 570, 1050, 720, 780),
  // Mon (1) .. Fri (5)
  staff_daniel_brooks: weekly([1, 2, 3, 4, 5], 600, 1080, 780, 840),
}

const batch = db.batch()

for (const service of serviceCatalog) {
  batch.set(db.doc(`services/${service.id}`), {
    name: service.name,
    slug: service.slug,
    category: service.category,
    durationMinutes: service.durationMinutes,
    price: { amount: service.price.amount, currencyCode: service.price.currencyCode },
    imageUrl: service.imageUrl,
    isActive: service.active,
  })
}

for (const member of teamMembers) {
  batch.set(db.doc(`staff/${member.id}`), {
    name: member.name,
    role: member.role,
    serviceIds: member.serviceIds,
    imageUrl: member.imageUrl,
    workingHours: schedule[member.id] ?? weekly([1, 2, 3, 4, 5], 540, 1020, 750, 810),
    isActive: member.active,
  })
}

await batch.commit()

console.log(
  `Seeded ${serviceCatalog.length} services and ${teamMembers.length} staff into ${process.env.GCLOUD_PROJECT} (${process.env.FIRESTORE_EMULATOR_HOST}).`,
)
