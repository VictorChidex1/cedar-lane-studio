// Creates an alert for real runtime errors in production (Phase 10 hardening).
//
//   node scripts/setup-alerts.mjs
//
// Idempotent: creates the log-based metric, an email notification channel and an
// alert policy only when they do not already exist. Requires Application Default
// Credentials with Monitoring/Logging admin rights on cedar-lane-studio.
//
// The email channel needs one-time verification: Google sends a link to the
// address below; alerts are delivered only after it is confirmed.
import { execFileSync } from 'node:child_process'

const PROJECT = 'cedar-lane-studio'
const ALERT_EMAIL = 'donchid.online@gmail.com'
const METRIC_ID = 'runtime_errors'
const POLICY_NAME = 'Cedar Lane runtime errors'

const token = execFileSync('gcloud', ['auth', 'print-access-token'], {
  encoding: 'utf8',
}).trim()
const headers = {
  Authorization: `Bearer ${token}`,
  'x-goog-user-project': PROJECT,
  'Content-Type': 'application/json',
}

const METRIC_FILTER =
  'severity>=ERROR AND NOT logName:"cloudaudit.googleapis.com" AND resource.type="cloud_run_revision"'

async function json(response) {
  const text = await response.text()
  try {
    return { status: response.status, body: JSON.parse(text) }
  } catch {
    return { status: response.status, body: text }
  }
}

async function ensureMetric() {
  const url = `https://logging.googleapis.com/v2/projects/${PROJECT}/metrics/${METRIC_ID}`
  const existing = await json(await fetch(url, { headers }))
  if (existing.status === 200) {
    console.log(`metric ${METRIC_ID}: already exists`)
    return
  }

  const created = await json(
    await fetch(`https://logging.googleapis.com/v2/projects/${PROJECT}/metrics`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: METRIC_ID,
        description: 'Runtime errors from Cloud Functions, excluding deploy audit entries',
        filter: METRIC_FILTER,
        metricDescriptor: {
          metricKind: 'DELTA',
          valueType: 'INT64',
          unit: '1',
        },
      }),
    }),
  )
  console.log(
    `metric ${METRIC_ID}: ${created.status === 200 ? 'created' : `failed ${created.status} ${JSON.stringify(created.body).slice(0, 160)}`}`,
  )
}

async function ensureChannel() {
  const list = await json(
    await fetch(`https://monitoring.googleapis.com/v3/projects/${PROJECT}/notificationChannels`, {
      headers,
    }),
  )
  const channels = list.body?.notificationChannels ?? []
  const existing = channels.find(
    (channel) =>
      channel.type === 'email' &&
      channel.labels?.email_address === ALERT_EMAIL,
  )
  if (existing) {
    console.log(
      `email channel: already exists (verification ${existing.verificationStatus ?? 'unknown'})`,
    )
    return existing.name
  }

  const created = await json(
    await fetch(`https://monitoring.googleapis.com/v3/projects/${PROJECT}/notificationChannels`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        type: 'email',
        displayName: 'Cedar Lane owner email',
        labels: { email_address: ALERT_EMAIL },
      }),
    }),
  )
  if (created.status !== 200) {
    console.log(`email channel: failed ${created.status} ${JSON.stringify(created.body).slice(0, 160)}`)
    return undefined
  }
  console.log(
    `email channel: created (verification ${created.body.verificationStatus ?? 'pending'}) — check ${ALERT_EMAIL} for the verification link`,
  )
  return created.body.name
}

async function ensurePolicy(channelName) {
  const list = await json(
    await fetch(`https://monitoring.googleapis.com/v3/projects/${PROJECT}/alertPolicies`, {
      headers,
    }),
  )
  const existing = (list.body?.alertPolicies ?? []).find(
    (policy) => policy.displayName === POLICY_NAME,
  )
  if (existing) {
    console.log(`alert policy: already exists (${existing.name})`)
    return
  }

  const condition = (duration) => ({
    displayName: 'Runtime errors logged',
    conditionThreshold: {
      filter: `metric.type="logging.googleapis.com/user/${METRIC_ID}" AND resource.type="cloud_run_revision"`,
      comparison: 'COMPARISON_GT',
      thresholdValue: 0,
      duration,
      trigger: { count: 1 },
      aggregations: [
        {
          alignmentPeriod: '300s',
          perSeriesAligner: 'ALIGN_SUM',
          crossSeriesReducer: 'REDUCE_SUM',
        },
      ],
    },
  })

  const body = (duration) => ({
    displayName: POLICY_NAME,
    combiner: 'OR',
    userLabels: { app: 'cedar-lane-studio' },
    documentation: {
      mimeType: 'text/markdown',
      content:
        'A Cloud Function logged an unhandled error in production.\n\n' +
        'Check Cloud Logging (severity>=ERROR, excluding audit logs) and the ' +
        'notificationJobs collection if delivery is affected. Deploy-time audit ' +
        'entries are excluded from this metric.',
    },
    conditions: [condition(duration)],
    ...(channelName ? { notificationChannels: [channelName] } : {}),
    alertStrategy: { autoClose: '1800s' },
  })

  let created = await json(
    await fetch(`https://monitoring.googleapis.com/v3/projects/${PROJECT}/alertPolicies`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body('0s')),
    }),
  )
  if (created.status !== 200) {
    // Some projects reject a zero-length duration; retry with one minute.
    created = await json(
      await fetch(`https://monitoring.googleapis.com/v3/projects/${PROJECT}/alertPolicies`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body('60s')),
      }),
    )
  }

  if (created.status === 200) {
    console.log(`alert policy: created (${created.body.name})`)
    console.log(
      `console: https://console.cloud.google.com/monitoring/alerting/policies?project=${PROJECT}`,
    )
  } else {
    console.log(`alert policy: failed ${created.status} ${JSON.stringify(created.body).slice(0, 300)}`)
  }
}

await ensureMetric()
const channel = await ensureChannel()
await ensurePolicy(channel)
