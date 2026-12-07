// Creates a Firestore profile for every Firebase Authentication account that
// does not have one yet. Safe to run repeatedly: existing documents are never
// modified.
//
//   npm run users:backfill                 -> local emulator
//   npm run users:backfill:prod            -> project cedar-lane-studio (ADC)
//
// The role is derived from the account's custom claims, because the claim is
// the real authority — the profile field only mirrors it.
import { argv } from 'node:process'

const args = argv.slice(2)
const production = args.includes('--production')
const projectArg = args.find((arg) => arg.startsWith('--project='))
const projectId =
  projectArg?.slice('--project='.length) ??
  (production ? 'cedar-lane-studio' : 'demo-cedar-lane-studio')

if (production) {
  if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    console.error('Refusing to backfill production while emulator variables are set.')
    process.exit(1)
  }
} else {
  process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080'
  process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099'
}
process.env.GCLOUD_PROJECT ||= projectId

const { initializeApp } = await import('firebase-admin/app')
const { getFirestore, FieldValue } = await import('firebase-admin/firestore')
const { getAuth } = await import('firebase-admin/auth')

initializeApp({ projectId })
const db = getFirestore()
const auth = getAuth()

const accounts = []
let pageToken
do {
  const page = await auth.listUsers(1000, pageToken)
  accounts.push(...page.users)
  pageToken = page.pageToken
} while (pageToken)

let created = 0
let skipped = 0

for (const account of accounts) {
  const ref = db.doc(`users/${account.uid}`)
  const existing = await ref.get()
  if (existing.exists) {
    skipped += 1
    continue
  }

  const role = account.customClaims?.admin === true ? 'admin' : 'customer'
  await ref.create({
    uid: account.uid,
    name: (account.displayName ?? '').trim().slice(0, 100),
    email: (account.email ?? '').trim().slice(0, 254),
    role,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  console.log(`  created users/${account.uid} (${account.email ?? 'no email'}) as ${role}`)
  created += 1
}

console.log(`${projectId}: created ${created}, skipped ${skipped} existing.`)
