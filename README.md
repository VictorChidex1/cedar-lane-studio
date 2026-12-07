# Cedar Lane Studio

Online appointment booking and management system for a single-location hair, beauty, and wellness studio.

## Workspaces

- frontend: React, Vite, TypeScript, Tailwind CSS, Firebase client SDK, and Oxlint
- functions: Node.js 22, TypeScript, Firebase Cloud Functions, and Firebase Admin SDK

## Local development

Use Node.js 22 as declared in .nvmrc. Install dependencies with npm install, then run the web app with npm run dev.

The frontend defaults to the local Firebase emulators in development. Start them in a separate terminal with npm run emulators. When emulator mode is enabled, the client uses the demo project ID demo-cedar-lane-studio to match the emulator suite. The real Firebase web configuration may remain in frontend/.env.local, but emulator mode routes Auth, Firestore, and Functions to localhost. The Hosting emulator is configured for local preview after a frontend build.

## Checks

- npm run lint
- npm run typecheck
- npm run build

## UI components

The frontend is configured for shadcn/ui with Tailwind CSS v4, the New York style, Radix primitives, Lucide icons, and Cedar Lane theme variables. Shared UI components live in `frontend/src/components/ui`; use `cn` from `@/lib/utils` to merge classes.

Add components from the project root with `npx shadcn@latest add <component> --cwd frontend`.

## Firebase setup

Copy frontend/.env.example to frontend/.env.local and set the web app values supplied by the approved Firebase project. Keep production secrets out of Vite variables; VITE_ variables are public client configuration. Client-side business writes must go through Cloud Functions.

Firebase emulators are configured in firebase.json for Authentication, Firestore, Functions, Hosting, and the Emulator UI. Firestore rules deny client access by default until approved backend-mediated access patterns and rules are implemented.
