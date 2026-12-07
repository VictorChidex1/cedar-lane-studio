// Seeds the studio catalogue and staff schedule from the frontend demo data
// (Node strips the types, so document IDs can never drift from the UI).
//
//   npm run seed                 -> local emulator (FIRESTORE_EMULATOR_HOST)
//   npm run seed:prod            -> project cedar-lane-studio using ADC
//   node scripts/seed.mjs --project=other-project
//
// Documents are created only when missing. Re-running never overwrites data an
// administrator has since edited through the app.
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
      durationMinutes: service.durationMinutes,
      price: { amount: service.price.amount, currencyCode: service.price.currencyCode },
      imageUrl: service.imageUrl,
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
      imageUrl: member.imageUrl,
      workingHours:
        schedule[member.id] ?? weekly([1, 2, 3, 4, 5], 540, 1020, 750, 810),
      isActive: member.active,
    },
  })
}

const existing = await db.getAll(...entries.map((entry) => entry.ref))
const existingPaths = new Set(
  existing.filter((snapshot) => snapshot.exists).map((snapshot) => snapshot.ref.path),
)
const missing = entries.filter((entry) => !existingPaths.has(entry.ref.path))

if (missing.length > 0) {
  const batch = db.batch()
  for (const entry of missing) batch.create(entry.ref, entry.data)
  await batch.commit()
}

console.log(
  `${projectId}: created ${missing.length}, skipped ${entries.length - missing.length} existing.`,
)
