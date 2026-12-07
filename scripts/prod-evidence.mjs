// Phase 10 evidence for items 93 (logs) and 94 (metrics). Read-only.
//
//   node scripts/prod-evidence.mjs
//
// Uses Application Default Credentials with the project quota header.
// Runtime errors exclude Cloud Audit entries (deploy records) and the metric
// aggregation sums every point in the window, not just the first.
import { execFileSync } from 'node:child_process'

const PROJECT = 'cedar-lane-studio'
const token = execFileSync('gcloud', ['auth', 'print-access-token'], {
  encoding: 'utf8',
}).trim()
const headers = {
  Authorization: `Bearer ${token}`,
  'x-goog-user-project': PROJECT,
  'Content-Type': 'application/json',
}

const now = new Date()
const daysAgo = (days) => new Date(now.getTime() - days * 86400000).toISOString()

async function listEntries(filter, pageSize = 200) {
  const response = await fetch('https://logging.googleapis.com/v2/entries:list', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      resourceNames: [`projects/${PROJECT}`],
      filter,
      pageSize,
      orderBy: 'timestamp desc',
    }),
  })
  if (!response.ok) {
    throw new Error(`logging ${response.status}: ${(await response.text()).slice(0, 200)}`)
  }
  return response.json()
}

async function requestCounts(startTime) {
  const url = new URL(`https://monitoring.googleapis.com/v3/projects/${PROJECT}/timeSeries`)
  url.searchParams.set('filter', 'metric.type="run.googleapis.com/request_count"')
  url.searchParams.set('interval.startTime', startTime)
  url.searchParams.set('interval.endTime', now.toISOString())
  url.searchParams.set('aggregation.alignmentPeriod', '300s')
  url.searchParams.set('aggregation.perSeriesAligner', 'ALIGN_SUM')

  const response = await fetch(url, { headers })
  if (!response.ok) {
    throw new Error(`monitoring ${response.status}: ${(await response.text()).slice(0, 200)}`)
  }
  const body = await response.json()

  const totals = { '2xx': 0, '4xx': 0, '5xx': 0, other: 0 }
  for (const series of body.timeSeries ?? []) {
    const label = series.metric?.labels?.response_code_class ?? 'other'
    for (const point of series.points ?? []) {
      const value = Number(point.value?.int64Value ?? 0)
      if (label in totals) totals[label] += value
      else totals.other += value
    }
  }
  return totals
}

async function main() {
  console.log('=== logs (item 93) ===')
  const errors = await listEntries(
    `severity>=ERROR AND NOT logName:"cloudaudit.googleapis.com" AND timestamp>="${daysAgo(7)}"`,
  )
  const errors2h = errors.entries?.filter(
    (entry) => new Date(entry.timestamp).getTime() > now.getTime() - 2 * 3600000,
  )
  const audit = await listEntries(
    `severity>=ERROR AND logName:"cloudaudit.googleapis.com" AND timestamp>="${daysAgo(7)}"`,
  )
  const notifications = await listEntries(
    `jsonPayload.message="notification.sent" AND timestamp>="${daysAgo(7)}"`,
  )

  console.log(`runtime errors (7d): ${errors.entries?.length ?? 0}`)
  console.log(`runtime errors (last 2h): ${errors2h?.length ?? 0}`)
  for (const entry of (errors.entries ?? []).slice(0, 5)) {
    const fn =
      entry.resource?.labels?.service_name ?? entry.resource?.labels?.function_name ?? '?'
    console.log(`  - ${entry.timestamp?.slice(0, 19)} ${fn}`)
  }
  console.log(`deploy audit entries (7d, informational): ${audit.entries?.length ?? 0}`)
  console.log(`notification.sent entries (7d): ${notifications.entries?.length ?? 0}`)

  console.log('\n=== metrics (item 94) ===')
  const week = await requestCounts(daysAgo(7))
  console.log(
    `7 days — 2xx: ${week['2xx']}, 4xx: ${week['4xx']}, 5xx: ${week['5xx']}, other: ${week.other}`,
  )
  const recent = await requestCounts(daysAgo(0.125))
  console.log(
    `last 3h — 2xx: ${recent['2xx']}, 4xx: ${recent['4xx']}, 5xx: ${recent['5xx']}, other: ${recent.other}`,
  )
}

await main()
