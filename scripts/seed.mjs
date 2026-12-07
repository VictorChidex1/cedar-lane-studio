// Seeds the studio catalogue and staff schedule from the frontend demo data
// (Node strips the types, so document IDs can never drift from the UI).
//
//   npm run seed                 -> local emulator (FIRESTORE_EMULATOR_HOST)
//   npm run seed:prod            -> project cedar-lane-studio using ADC
//   node scripts/seed.mjs --project=other-project
//
// Documents are created only when missing, and existing documents only receive
// fields they do not yet have. Re-running therefore never overwrites data an
// administrator has edited through the app.
import { argv } from 'node:process'

const args = argv.slice(2)
const production = args.includes('--production')
const projectArg = args.find((arg) => arg.startsWith('--project='))
const projectId =
  projectArg?.slice('--project='.length) ??
  (production ? 'cedar-lane-studio' : 'demo-cedar-lane-studio')

if (production) {
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    console.error('Refusing to seed production while FIRESTORE_EMULATOR_HOST is set.')
    process.exit(1)
  }
} else {
  process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080'
}
process.env.GCLOUD_PROJECT ||= projectId

const { initializeApp } = await import('firebase-admin/app')
const { getFirestore } = await import('firebase-admin/firestore')
const { serviceCatalog } = await import('../frontend/src/features/services/serviceCatalog.ts')
const { teamMembers } = await import('../frontend/src/features/team/teamMembers.ts')

initializeApp({ projectId })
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

// Weekday keys: 0 Sun, 1 Mon, ... 6 Sat. Minutes are studio-local (America/New_York).
const schedule = {
  staff_amelia_hart: weekly([2, 3, 4, 5, 6], 540, 1020, 750, 810),
  staff_olivia_bennett: weekly([1, 3, 4, 5, 6], 600, 1080, 780, 840),
  staff_sophie_reed: weekly([2, 3, 4, 5, 6], 570, 1050, 720, 780),
  staff_daniel_brooks: weekly([1, 2, 3, 4, 5], 600, 1080, 780, 840),
}

const entries = []

for (const service of serviceCatalog) {
  entries.push({
    ref: db.doc(`services/${service.id}`),
    data: {
      name: service.name,
      slug: service.slug,
      category: service.category,
      description: service.description,
      durationMinutes: service.durationMinutes,
      price: { amount: service.price.amount, currencyCode: service.price.currencyCode },
      imageUrl: service.imageUrl,
      imageAlt: service.imageAlt,
      featured: service.featured,
      isActive: service.active,
    },
  })
}

for (const member of teamMembers) {
  entries.push({
    ref: db.doc(`staff/${member.id}`),
    data: {
      name: member.name,
      role: member.role,
      serviceIds: member.serviceIds,
      specialties: member.specialties,
      bio: member.bio,
      imageUrl: member.imageUrl,
      bookable: member.bookable,
      workingHours:
        schedule[member.id] ?? weekly([1, 2, 3, 4, 5], 540, 1020, 750, 810),
      isActive: member.active,
    },
  })
}

const existing = await db.getAll(...entries.map((entry) => entry.ref))
const existingByPath = new Map(
  existing.filter((snapshot) => snapshot.exists).map((snapshot) => [snapshot.ref.path, snapshot]),
)

const toCreate = []
const toBackfill = []

for (const entry of entries) {
  const snapshot = existingByPath.get(entry.ref.path)
  if (!snapshot) {
    toCreate.push(entry)
    continue
  }

  const current = snapshot.data() ?? {}
  const missing = {}
  for (const [key, value] of Object.entries(entry.data)) {
    if (!(key in current)) missing[key] = value
  }
  if (Object.keys(missing).length > 0) {
    toBackfill.push({ ref: entry.ref, data: missing })
  }
}

const batch = db.batch()
for (const entry of toCreate) batch.create(entry.ref, entry.data)
for (const entry of toBackfill) batch.update(entry.ref, entry.data)
if (toCreate.length + toBackfill.length > 0) await batch.commit()

console.log(
  `${projectId}: created ${toCreate.length}, back-filled ${toBackfill.length}, unchanged ${entries.length - toCreate.length - toBackfill.length}.`,
)
