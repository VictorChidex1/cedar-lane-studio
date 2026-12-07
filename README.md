# Cedar Lane Studio

Online appointment booking and management system for a single-location hair,
beauty and wellness studio. Customers browse a service catalogue, choose a
qualified team member, pick an available time and manage their appointments.
Administrators manage the catalogue, the team, working hours, schedule
exceptions, and every booking — cancellations and staff reassignment included.

The central engineering guarantee: **two customers cannot book the same time
with the same staff member**, including when they submit simultaneously.

## Live system

- Application: https://cedar-lane-studio.vercel.app
- Firebase project: `cedar-lane-studio` (Cloud Functions, Firestore, Auth)

## Feature summary

**Public site** — homepage, About, Contact, service catalogue with category
filtering and detail pages, team profiles, demonstration testimonials, FAQ,
responsive navigation, scroll-to-top, sign-in state in the header.

**Authentication** — Firebase email/password registration, sign-in, password
reset, guarded customer and administrator routes, session-aware navigation,
sign-out, and a profile document synced for every signed-in account.

**Booking** — service → team member → date → time → confirmation, driven by
server-calculated availability (working hours, breaks, exceptions, existing
reservations, 2-hour notice, 60-day window, 15-minute grid, studio timezone).

**Customer account** — appointment history with service images, appointment
detail, policy-aware cancellation (free until 24 hours before), editable profile
(name and phone; email and role are read-only).

**Administrator workspace** — dashboard with today's schedule and counts,
service management (create/edit/deactivate), staff management with qualification
checklists and gap reporting, weekly working-hours editor, schedule exceptions,
appointment list/detail, administrator cancellation, staff reassignment, and a
notification jobs view with manual retry.

**Notifications** — booking, cancellation and reassignment queue a job inside
the same transaction. A Firestore trigger processes it asynchronously with
bounded retries. The provider is **log-only** by design; no email or SMS is sent.

## Architecture

```
React (Vite, TypeScript) ── Firebase Auth session
        │  httpsCallable only — no direct Firestore access
        ▼
Cloud Functions v2 (Node 22, us-central1) ── Admin SDK
        │
        ├── Firestore: services, staff, scheduleExceptions,
        │              appointments, reservations, notificationJobs, users
        └── notificationJobs ── Firestore trigger ──▶ worker ──▶ log provider
```

Hosting is **Vercel** (static build). Functions, Firestore, Auth and the trigger
run on Firebase.

## Technology

| Layer | Choice |
|---|---|
| Frontend | React 19, Vite, TypeScript, React Router, Tailwind CSS v4, shadcn/ui primitives, Lucide icons, Framer Motion |
| Backend | Node.js 22, TypeScript, Firebase Cloud Functions v2, Firebase Admin SDK |
| Data | Cloud Firestore (transactions and deterministic reservation documents) |
| Identity | Firebase Authentication (email/password, `admin` custom claim) |
| Testing | Vitest (unit, integration, emulator, rules) + Playwright (Chromium) |
| Lint | Oxlint |

## Repository layout

```
frontend/   React application (pages, features, hooks, lib, components, styles)
functions/  Cloud Functions source (modules, shared utilities, config)
scripts/    seed, profile backfill, admin grant, emulator stop, production smoke,
            production evidence, alert setup
tests/      unit, integration, rules, e2e
firestore.rules / firestore.indexes.json / firebase.json
```

## Local development

Requires Node.js 22 (`.nvmrc`) and the Firebase CLI.

```bash
npm install
npm run emulators        # Auth, Firestore, Functions, Hosting, UI (seeded project)
npm run seed             # catalogue + staff into the emulator (create-only)
npm run dev              # Vite dev server
```

The frontend connects to the emulators in development (`demo-cedar-lane-studio`).
Emulator data is exported on clean exit to `.firebase/emulator-export` and
imported on the next start.

Useful emulator commands:

```bash
npm run emulators:export   # snapshot while running
npm run emulators:stop     # SIGINT the suite (exports on exit), isolated per project
```

## Configuration

Frontend variables (copy `frontend/.env.example` locally; set in Vercel for
production): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
`VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.

`VITE_` values are public client configuration; never put secrets in them. Cloud
Functions require **no secrets** — the notification provider is log-only.

## Backend modules

| Module | Responsibility |
|---|---|
| `availability` | Slot calculation from hours, breaks, exceptions, reservations, notice and window |
| `appointments` | Transactional create, retrieve, cancel and reassign |
| `reservations` | Deterministic interval ids (`res_<staffId>_<intervalStartMs>`) |
| `services`, `staff`, `schedules` | Catalogue, team and schedule repositories |
| `notifications` | Job structure, log provider, worker with bounded retries |
| `users` | Profile creation, update and customer identity joins |
| `admin/*` | Overview, service/staff/schedule/exception/appointment/notification operations |
| `shared` | Auth guards, callable wrappers, validation, timezone maths, audit logging |

Every callable is declared with `publicCall`, `userCall` or `adminCall`, so
authentication, authorisation and error mapping cannot be forgotten per handler.

## Data model

`users`, `services`, `staff` (with `workingHours` and `serviceIds`),
`scheduleExceptions`, `appointments` (with snapshots and `reservationIds`),
`reservations`, `notificationJobs`.

Reservations are one document per claimed 15-minute interval with a deterministic
id. Competing bookings target identical documents, so a Firestore transaction
lets exactly one commit; the loser receives an "unavailable" response.

## Security

- Firebase Auth identity; the `admin` custom claim is the only authority for
  administrator operations, re-checked on the server for every admin callable.
- Customer data is scoped by uid with ownership checks; a non-owner receives
  not-found rather than a permission error.
- Firestore Security Rules are an **explicit deny for every collection**, with a
  catch-all for future collections. The browser has no direct data path; all
  reads and writes are validated by Cloud Functions.
- Roles are never accepted from the client. Profile `role` mirrors the claim and
  is never authoritative.

## Notifications

Booking/cancellation/reassignment transactions write a `pending` job. The
`onNotificationJobCreated` trigger claims it (idempotent status guard), calls the
provider and records `sent` or `failed`, retrying up to three times. Delivery
never affects booking success. Administrators can inspect and retry jobs at
`/admin/notifications`.

## Testing

```bash
npm test            # Vitest: 182 tests (unit, integration, rules)
npm run test:e2e    # Playwright: 7 browser flows (needs emulators)
npm run test:all    # both
```

Coverage includes availability and DST maths, reservation determinism, concurrent
booking, invalid requests, cancellation policy, reassignment success and failure,
notification failure, profile rules, the authorisation matrix for every callable,
and Firestore rules (anonymous, signed-in and admin-claimed clients are denied).

## Deployment

```bash
firebase deploy --only functions,firestore:rules,firestore:indexes \
  --project cedar-lane-studio
```

The frontend deploys through Vercel on push to `main`
(`npm ci` → build `frontend` → publish `frontend/dist` with SPA rewrites).

Operational scripts:

```bash
npm run seed:prod              # create-only catalogue/staff, fills missing fields
npm run users:backfill:prod    # profiles for existing Auth accounts
node scripts/grant-admin.mjs <email>
node scripts/prod-smoke.mjs    # production write-path check with guaranteed cleanup
node scripts/prod-evidence.mjs # logs and request metrics
node scripts/setup-alerts.mjs  # runtime-error metric, email channel, alert policy
```

## Documentation

The implementation reference, booking-integrity note and test report live in
`docs/`. That folder is intentionally gitignored — documentation stays on the
local machine and travels only inside the packaged deliverable.

## Known limitations and deviations

1. Hosting is Vercel rather than Firebase Hosting.
2. The notification provider is log-only; no external email/SMS delivery.
3. No App Check; public callables rely on their own validation.
4. Callable CORS uses the default (`origin: true`); authentication remains the gate.
5. Notification retries are in-process; a crash after claiming leaves a job in
   `processing` (visible, not auto-retried).
6. Single studio timezone (`America/New_York`), 15-minute grid, no staff
   shadowing or room constraints.
7. Customer history is capped at 100 appointments; no pagination.
8. No CI pipeline; suites run locally against the emulator suite.
9. The contact form is a labelled preview; no backend enquiry flow.
10. `/admin/settings` remains a placeholder.

## Status

Phases 1–10 of the project brief are implemented: foundation, Firebase setup,
application shell, customer flows, administrator flows, backend business logic,
notifications, integration, validation/testing, and deployment with documentation.
