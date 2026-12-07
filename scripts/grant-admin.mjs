// Grants the `admin` custom claim. The claim is the only source of truth for
// /admin access — RouteGuard reads the token, and every admin callable will
// re-check it on the server.
//
//   node scripts/grant-admin.mjs someone@example.com --emulator
//   node scripts/grant-admin.mjs someone@example.com --project=cedar-lane-studio
//
// Production uses Application Default Credentials. If the account is missing:
//   gcloud auth application-default login
import { argv } from 'node:process'

const args = argv.slice(2)
const emulator = args.includes('--emulator')
const projectArg = args.find((arg) => arg.startsWith('--project='))
const email = args.find((arg) => !arg.startsWith('--'))

if (!email) {
  console.error('Usage: node scripts/grant-admin.mjs <email> [--emulator] [--project=<id>]')
  process.exit(1)
}

if (emulator) {
  process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099'
}

const projectId =
  projectArg?.slice('--project='.length) ??
  (emulator ? 'demo-cedar-lane-studio' : 'cedar-lane-studio')
process.env.GCLOUD_PROJECT ||= projectId

const { initializeApp } = await import('firebase-admin/app')
const { getAuth } = await import('firebase-admin/auth')

initializeApp({ projectId })
const auth = getAuth()

const user = await auth.getUserByEmail(email)
const claims = { ...(user.customClaims ?? {}), admin: true }
await auth.setCustomUserClaims(user.uid, claims)

console.log(`Granted admin to ${email} (${user.uid}) in ${projectId}.`)
console.log('The account must sign out and back in — or refresh its ID token — before /admin opens.')
