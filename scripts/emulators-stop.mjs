// Stops the emulator suite for a project from another terminal.
//
//   npm run emulators:stop
//   node scripts/emulators-stop.mjs --project=other-project
//
// The Firebase CLI records its own PID in os.tmpdir()/hub-<project>.json, so we
// signal exactly that process — never a broad process search, and never another
// project's emulator. SIGINT is what Ctrl-C sends, which is also what triggers
// `--export-on-exit`.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const args = process.argv.slice(2)
const projectArg = args.find((arg) => arg.startsWith('--project='))
const projectId = projectArg?.slice('--project='.length) ?? 'demo-cedar-lane-studio'
const locatorPath = path.join(os.tmpdir(), `hub-${projectId}.json`)

function isAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function commandOf(pid) {
  try {
    return execFileSync('ps', ['-p', String(pid), '-o', 'command='], {
      encoding: 'utf8',
    }).trim()
  } catch {
    return ''
  }
}

if (!existsSync(locatorPath)) {
  console.error(`No emulator hub is running for "${projectId}".`)
  console.error('Start it with: npm run emulators')
  process.exit(1)
}

let locator
try {
  locator = JSON.parse(readFileSync(locatorPath, 'utf8'))
} catch {
  console.error(`Could not read ${locatorPath}.`)
  process.exit(1)
}

const pid = Number(locator.pid)
if (!Number.isInteger(pid) || pid <= 0) {
  console.error(`The emulator locator at ${locatorPath} has no usable pid.`)
  process.exit(1)
}

if (!isAlive(pid)) {
  console.error(
    `Stale emulator locator: pid ${pid} is no longer running. Removing ${locatorPath}.`,
  )
  try {
    unlinkSync(locatorPath)
  } catch {
    // Removing a temp locator is best-effort.
  }
  process.exit(1)
}

// Guard against a recycled pid: only signal a process that is clearly the
// Firebase emulator CLI.
const command = commandOf(pid)
if (!/firebase/i.test(command) || !/emulators/i.test(command)) {
  console.error(`Refusing to stop pid ${pid} — it does not look like the emulator.`)
  console.error(`  ${command || '(command line unavailable)'}`)
  process.exit(1)
}

console.log(`Stopping the ${projectId} emulator (pid ${pid})…`)

if (args.includes('--dry-run')) {
  console.log('Dry run: not sending any signal.')
  console.log(`  pid ${pid}: ${command}`)
  process.exit(0)
}

try {
  process.kill(pid, 'SIGINT')
} catch (error) {
  console.error(`Could not signal pid ${pid}: ${error.message}`)
  process.exit(1)
}

const deadline = Date.now() + 30000
while (Date.now() < deadline && isAlive(pid)) {
  await new Promise((resolve) => setTimeout(resolve, 250))
}

if (isAlive(pid)) {
  console.error('The emulator is still running after 30 seconds — it may still be exporting.')
  console.error('Deliberately not sending SIGKILL: that could discard unexported data.')
  console.error('Check the terminal running the emulator.')
  process.exit(1)
}

if (existsSync(locatorPath)) {
  try {
    unlinkSync(locatorPath)
  } catch {
    // The CLI normally removes it on exit.
  }
}

console.log('Emulator stopped.')
console.log(
  'Any data saved on exit went to .firebase/emulator-export (when started with npm run emulators).',
)
