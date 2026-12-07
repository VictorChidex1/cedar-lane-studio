# Project Overview: Cedar Lane Studio — Online Appointment Booking & Management System

## 1. AI Rules of Engagement & System Directives

- **Developer Authority:** Victor is the project owner and final decision-maker. No major architectural changes, additional services, database changes or feature additions without his approval.
- **Build Incrementally:** Work must proceed in clearly defined implementation stages. Do not silently skip requirements or implement future features before approval.
- **Strict TypeScript:** The application is TypeScript-first. JavaScript files should only be used where a tooling requirement makes them unavoidable.
- **Frontend Architecture:** Use React with Vite. Next.js is not part of this project.
- **Backend Architecture:** Use Node.js and TypeScript with Firebase Cloud Functions.
- **Database:** Cloud Firestore is the primary application database and source of truth.
- **Authentication:** Firebase Authentication manages customer and administrator identity.
- **Backend-Mediated Data Access:** Critical application operations must pass through Cloud Functions. The React application must not directly write application data to Firestore.
- **Booking Integrity:** Availability checks, reservation creation, cancellation and reassignment must be validated by the backend. Firestore transactions must protect reservation consistency and prevent overlapping appointments.
- **UI Foundation:** Tailwind CSS provides the styling foundation. Use reusable React components and maintain a consistent visual system.
- **Code Quality:** Use Oxlint for linting and TypeScript for static type checking.
- **Security:** Never trust client-supplied roles, customer IDs, prices, durations or availability decisions. Verify identity and permissions on the backend.
- **Cost Awareness:** Cloud Functions must have sensible execution limits, bounded retries, appropriate concurrency and observable usage.
- **Truthfulness:** Never report a feature as implemented, deployed or tested unless it has actually been completed and verified.
- **Documentation:** Important architectural decisions, data models, workflows, security assumptions and known limitations must be documented.
- **Scope Discipline:** Implement the approved project requirements. Do not silently remove or replace requirements with a smaller MVP.

---

# 2. Project Summary

Cedar Lane Studio is a fictional, single-location hair, beauty and wellness service business that needs a reliable online appointment booking and management system.

The business currently relies on manual booking processes, which create scheduling conflicts, double bookings, communication delays and difficulties coordinating staff availability.

The proposed solution is a full-stack web application that allows customers to:

- Browse available services.
- View service descriptions, durations and prices.
- Select a preferred staff member.
- Check available appointment dates and times.
- Book appointments online.
- View their appointments.
- Cancel eligible appointments.

The application also provides an administrative interface where authorised administrators can:

- Manage services and pricing.
- Add, update and deactivate staff members.
- Manage staff qualifications.
- Configure staff working hours.
- Manage schedule exceptions and availability.
- View customer reservations.
- Cancel or reassign appointments.
- Oversee the studio's booking operations.

The platform uses React and TypeScript on the frontend, Firebase Authentication for identity, Node.js Cloud Functions for backend operations and Cloud Firestore for persistent data.

The central engineering objective is **reliable appointment scheduling**.

The system must ensure that two customers cannot successfully reserve overlapping time intervals for the same staff member, even when they attempt to book simultaneously.

The frontend may display available appointment slots, but the backend makes the final availability decision and commits reservations atomically.

## Core Operating Loop

1. Customer opens the booking application.
2. Customer authenticates.
3. Customer browses active services.
4. Customer selects a service and eligible staff member.
5. Customer selects an appointment date.
6. Frontend requests available slots from the backend.
7. Backend calculates availability using staff schedules, exceptions and existing reservations.
8. Customer selects an available time.
9. Backend validates the booking request.
10. Firestore transaction atomically creates the appointment and claims the required reservation intervals.
11. Customer receives a booking confirmation.
12. An asynchronous notification workflow processes the relevant notification.
13. Administrators can manage appointments and operational schedules.

---

# 3. Product Goals

## Primary Goals

- Provide customers with a convenient online booking experience.
- Eliminate manual appointment coordination where possible.
- Prevent overlapping appointments and double bookings.
- Provide administrators with centralised scheduling management.
- Maintain accurate staff availability.
- Support appointment cancellation and staff reassignment.
- Enforce authentication and role-based authorisation.
- Keep appointment and reservation records consistent.
- Process notifications asynchronously.
- Provide meaningful validation and error handling.
- Build a maintainable serverless application.

## Secondary Goals

- Provide a responsive interface across desktop and mobile devices.
- Keep frontend and backend responsibilities clearly separated.
- Make backend operations observable through Cloud Logging.
- Keep database operations predictable and cost-conscious.
- Provide a foundation for future improvements without overengineering the first release.

## Non-Goals for the Initial Project

- Online payment processing.
- Inventory management.
- Multi-location business support.
- Independent staff authentication accounts.
- A public multi-tenant SaaS platform.
- Unnecessary microservices.
- A separate traditional application server.
- Features not supported by the approved project requirements.

---

# 4. Product Philosophy

## Availability Is Not a Reservation

Displaying an available time slot does not guarantee that the slot will still be available when the customer confirms the booking.

Another customer may attempt to reserve the same time.

Therefore:

- Availability displayed by the frontend is provisional.
- The backend must revalidate every booking request.
- Reservation ownership must be enforced through an atomic transaction.
- A booking is successful only after the transaction commits.

## The Backend Is the Authority

The frontend is responsible for presenting information and collecting user input.

The backend is responsible for:

- Authentication verification.
- Authorisation.
- Input validation.
- Service eligibility.
- Staff eligibility.
- Availability calculation.
- Booking validation.
- Reservation integrity.
- Appointment lifecycle operations.
- Notification job creation.

The browser must never be treated as a trusted source of business decisions.

## Appointment and Reservation Consistency

An appointment and its reservation records represent one business commitment.

Creating, cancelling or reassigning an appointment must preserve consistency between these records.

A cancellation must release the appointment's reservations. A reassignment must release the previous reservations and claim the new ones atomically.

---

# 5. Technology Stack

## Frontend

- React
- Vite
- TypeScript
- Tailwind CSS
- React Router
- Oxlint
- Framer Motion where useful and approved
- Reusable React components

## Backend

- Node.js
- TypeScript
- Firebase Cloud Functions
- Firebase Admin SDK
- Modular monolithic architecture

## Firebase Services

- Firebase Authentication
- Cloud Firestore
- Firebase Cloud Functions
- Firebase Hosting
- Firebase Emulator Suite for local development and testing

## Testing

- Vitest for unit tests
- Firebase Emulator Suite for backend integration testing
- Concurrent booking tests for reservation integrity
- Browser-based workflow testing

## Development Tools

- Visual Studio Code
- Terminal
- Google Cloud Console
- Firebase Console
- Google Chrome

---

# 6. High-Level System Architecture

```text
                    CEDAR LANE STUDIO
                            |
             +--------------+--------------+
             |                             |
             v                             v
      Customer Interface            Admin Interface
             |                             |
             +--------------+--------------+
                            |
                            v
                    React Application
                            |
                  Firebase Authentication
                            |
                     Identity Token
                            |
                            v
                  Node.js Cloud Functions
                            |
             +--------------+--------------+
             |                             |
             v                             v
       Business Modules             Authorization
             |                             |
             +--------------+--------------+
                            |
                            v
                     Cloud Firestore
                            |
             +--------------+--------------+
             |                             |
             v                             v
      Appointment Records             Reservations
             |
             v
      Notification Jobs
             |
             v
      Background Function
             |
             v
      Notification Provider
```

## Component Responsibilities

### React Frontend

Provides the customer booking portal and administrator dashboard.

Responsibilities:

- Render application pages.
- Manage interface state.
- Collect form input.
- Display services and staff.
- Request appointment availability.
- Submit booking requests.
- Display appointment records returned by the backend.
- Display success, loading and error states.

### Firebase Authentication

Manages customer and administrator identity.

Responsibilities:

- User registration.
- User sign-in.
- Session management.
- Identity token issuance.
- Identity verification support.

Authentication does not automatically grant administrative privileges.

### Firebase Cloud Functions

Acts as the application's trusted backend.

Responsibilities:

- Verify authenticated users.
- Enforce authorisation.
- Validate requests.
- Calculate appointment availability.
- Manage reservations.
- Create and update appointments.
- Handle cancellations and reassignment.
- Create notification jobs.
- Process background notification events.

### Cloud Firestore

Stores application records, including:

- Users.
- Services.
- Staff.
- Appointments.
- Reservations.
- Schedule exceptions.
- Notification jobs.

---

# 7. Backend Architecture

## Modular Monolithic Architecture

The backend is one cohesive Node.js application divided into modules by business responsibility.

It is not one enormous function containing every operation, and it is not a collection of independently deployed microservices.

The modules share common utilities, configuration, validation and database access.

## Backend Modules

### 7.1 Authentication Module

Responsibilities:

- Verify Firebase authentication context.
- Resolve authenticated user identity.
- Determine trusted user roles.
- Enforce protected operation access.

### 7.2 Users Module

Responsibilities:

- Maintain customer profile information.
- Retrieve authenticated user information.
- Support administrator user management where required.

### 7.3 Services Module

Responsibilities:

- Create services.
- Update service details.
- Deactivate services.
- Retrieve active services.
- Validate service duration and pricing.
- Maintain service eligibility information.

### 7.4 Staff Module

Responsibilities:

- Create staff records.
- Update staff information.
- Deactivate staff.
- Manage staff-service qualifications.
- Retrieve eligible staff members.

Staff members are business records, not independent authenticated application users in the initial system.

### 7.5 Availability Module

Responsibilities:

- Calculate available appointment dates.
- Calculate available appointment slots.
- Consider staff working hours.
- Consider staff qualifications.
- Consider schedule exceptions.
- Consider existing reservations.
- Return provisional availability to customers.

### 7.6 Appointments Module

Responsibilities:

- Create appointments.
- Retrieve customer appointments.
- Retrieve administrator appointment records.
- Cancel appointments.
- Reassign staff.
- Maintain appointment lifecycle consistency.

### 7.7 Reservations Module

Responsibilities:

- Generate deterministic reservation identifiers.
- Claim required time intervals.
- Prevent conflicting reservations.
- Release reservations when appointments are cancelled.
- Coordinate reservation changes during reassignment.

### 7.8 Schedules Module

Responsibilities:

- Maintain staff working hours.
- Manage lunch breaks.
- Manage schedule exceptions.
- Support availability calculations.

### 7.9 Notifications Module

Responsibilities:

- Create notification jobs.
- Process background notification events.
- Track notification delivery state.
- Handle retryable failures.
- Avoid making booking confirmation dependent on notification delivery.

---

# 8. Frontend Architecture

The React application provides two principal experiences.

## Customer Application

The customer interface should support:

- Registration and login.
- Service browsing.
- Service selection.
- Staff selection.
- Appointment date selection.
- Available time selection.
- Booking confirmation.
- Personal appointment history.
- Appointment cancellation.

## Administrator Application

The administrator interface should support:

- Administrator authentication.
- Dashboard overview.
- Service management.
- Staff management.
- Staff qualifications.
- Working hours management.
- Schedule exceptions.
- Appointment overview.
- Appointment cancellation.
- Staff reassignment.

## Frontend Feature Organisation

```text
frontend/
└── src/
    ├── app/
    ├── components/
    │   ├── ui/
    │   ├── layout/
    │   └── shared/
    ├── features/
    │   ├── auth/
    │   ├── services/
    │   ├── staff/
    │   ├── availability/
    │   ├── appointments/
    │   ├── admin/
    │   └── notifications/
    ├── hooks/
    ├── lib/
    ├── styles/
    ├── types/
    ├── App.tsx
    └── main.tsx
```

Feature modules should contain their own relevant components, types and supporting logic as the application grows.

---

# 9. V1 Firestore Data Model

The initial application uses the following collections.

```text
users/
services/
staff/
appointments/
reservations/
scheduleExceptions/
notificationJobs/
```

## 9.1 users

Stores authenticated customer and administrator profiles.

```typescript
interface User {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "admin";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

The role field must not be trusted merely because it exists in a user document. Administrative permissions must come from a trusted, server-controlled source.

## 9.2 services

Stores the studio's service catalogue.

```typescript
interface Service {
  id: string;
  name: string;
  description: string;
  duration: number;
  price: number;
  currencyCode: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

## 9.3 staff

Stores staff information and scheduling details.

```typescript
interface Staff {
  id: string;
  name: string;
  serviceIds: string[];
  workingHours: Record<string, WorkingHours>;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

## 9.4 appointments

Stores confirmed appointment records.

```typescript
interface Appointment {
  id: string;
  customerId: string;
  staffId: string;
  serviceId: string;
  startAt: Timestamp;
  endAt: Timestamp;
  status: "confirmed" | "cancelled" | "completed";
  serviceSnapshot: Record<string, unknown>;
  staffSnapshot: Record<string, unknown>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

## 9.5 reservations

Stores the time intervals claimed by appointments.

```typescript
interface Reservation {
  id: string;
  staffId: string;
  appointmentId: string;
  slotStart: Timestamp;
  slotEnd: Timestamp;
  createdAt: Timestamp;
}
```

Reservation IDs must be deterministic for the relevant staff member and time interval.

This enables competing transactions to contend on the same reservation documents.

## 9.6 scheduleExceptions

Stores staff scheduling exceptions.

Examples include:

- Annual leave.
- Sick leave.
- Public holidays.
- Temporary unavailability.
- Modified working hours.

```typescript
interface ScheduleException {
  id: string;
  staffId: string;
  date: string;
  type: string;
  startAt?: Timestamp;
  endAt?: Timestamp;
  createdAt: Timestamp;
}
```

## 9.7 notificationJobs

Stores background notification work.

```typescript
interface NotificationJob {
  id: string;
  appointmentId: string;
  recipientId: string;
  type: string;
  status: "pending" | "processing" | "sent" | "failed";
  attempts: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

The final notification payload and delivery fields should be defined alongside the notification provider integration.

---

# 10. Appointment Booking Architecture

Booking integrity is the most important technical requirement.

## Booking Workflow

```text
Customer selects service
        |
        v
Customer selects staff
        |
        v
Customer selects date
        |
        v
Frontend requests availability
        |
        v
Backend calculates open slots
        |
        v
Customer selects a time
        |
        v
Customer confirms booking
        |
        v
Backend validates request
        |
        v
Firestore transaction begins
        |
        v
Check reservation documents
        |
        v
Create appointment and reservations
        |
        v
Transaction commits
        |
        v
Return booking confirmation
        |
        v
Create notification job
```

## Critical Validation

Before committing a booking, the backend must verify:

1. The user is authenticated.
2. The selected service exists and is active.
3. The selected staff member exists and is active.
4. The staff member is qualified to perform the service.
5. The requested appointment time is valid.
6. The appointment falls within working hours.
7. The appointment does not conflict with schedule exceptions.
8. The required reservation intervals are available.
9. The request is valid and has not already been processed where idempotency applies.

## Concurrent Booking Protection

The application must not rely on frontend availability checks to prevent double bookings.

Two customers may see the same available slot.

When they both attempt to book:

- Both requests reach the backend.
- Both transactions contend for the same deterministic reservation documents.
- Only one transaction can successfully claim the conflicting intervals.
- The competing request must fail gracefully and receive an unavailable-slot response.

The reservation documents are the concurrency control mechanism.

---

# 11. Appointment Lifecycle

## Booking

A successful booking creates an appointment and its reservation records atomically.

## Cancellation

The cancellation operation must:

1. Authenticate the customer or administrator.
2. Retrieve the appointment.
3. Verify ownership or administrative authority.
4. Validate the cancellation policy.
5. Update the appointment status.
6. Release the associated reservation records.
7. Create a notification job.
8. Return the result.

The appointment and reservation updates must remain consistent.

## Staff Reassignment

Reassignment must:

1. Authenticate the administrator.
2. Verify administrative permissions.
3. Retrieve the existing appointment.
4. Validate the new staff member.
5. Verify the new staff member is qualified.
6. Verify the new staff member's schedule.
7. Check the new reservation intervals.
8. Release the previous reservations.
9. Claim the new reservations.
10. Update the appointment.
11. Create a notification job.

The reservation changes and appointment update must be performed atomically.

---

# 12. Asynchronous Notification Architecture

Notifications must not be part of the critical success condition for booking.

```text
Appointment Transaction
        |
        v
Booking Successfully Committed
        |
        v
Notification Job Created
        |
        v
Firestore Event Trigger
        |
        v
Notification Worker
        |
        v
External Notification Provider
        |
        v
Delivery Status Updated
```

If notification delivery fails:

- The appointment remains valid.
- The notification job records the failure.
- Retry logic may attempt delivery again.
- Repeated failures must be observable.

The actual email or SMS provider must be selected and configured before external delivery is considered implemented.

---

# 13. Application Routes

The following route map provides the initial navigation structure.

## Authentication

```text
/login
/register
```

## Customer Routes

```text
/
 /services
 /services/:serviceId
 /booking
 /booking/confirmation/:appointmentId
 /appointments
 /appointments/:appointmentId
 /profile
```

## Administrator Routes

```text
/admin
/admin/services
/admin/services/new
/admin/services/:serviceId
/admin/staff
/admin/staff/new
/admin/staff/:staffId
/admin/schedules
/admin/schedule-exceptions
/admin/appointments
/admin/appointments/:appointmentId
```

Route protection must be enforced in the frontend for navigation and independently in backend functions for actual data access.

---

# 14. Security Architecture

## Authentication

Firebase Authentication establishes user identity.

## Authorisation

The backend must distinguish customer operations from administrator operations.

A customer must not be able to:

- Access another customer's private appointments.
- Manage services.
- Create or deactivate staff.
- Modify staff working hours.
- Reassign another customer's appointment.

An administrator must have the permissions necessary to manage the studio's operations.

## Firestore Security Rules

Because the application uses backend-mediated data access, Firestore Security Rules should prevent unauthorised direct client access.

Cloud Functions using the Firebase Admin SDK bypass Firestore Security Rules.

Therefore, every privileged backend operation must independently perform authentication, authorisation and input validation.

## Secrets

- API keys must remain outside client-side source code.
- Service account credentials must never be committed to the repository.
- External notification credentials must be stored securely.
- Production configuration must be separated from local development configuration.

---

# 15. Testing Strategy

Testing must demonstrate that the system behaves correctly, not simply that its pages load.

## Unit Tests

Test:

- Input validation.
- Service eligibility.
- Staff eligibility.
- Working-hour calculations.
- Schedule exception handling.
- Availability calculations.
- Reservation ID generation.
- Appointment state transitions.

## Integration Tests

Test:

- Firebase Authentication.
- Cloud Functions.
- Firestore reads and writes.
- Firestore transaction behaviour.
- Customer authorisation.
- Administrator authorisation.
- Notification job creation.
- Background notification processing.

## Critical Booking Tests

### Test 1 — Successful Booking

A valid customer books an available slot.

Expected result: appointment and reservation records are committed.

### Test 2 — Unavailable Slot

A customer attempts to book a previously reserved slot.

Expected result: backend rejects the request.

### Test 3 — Simultaneous Booking

Two customers attempt to book the same staff member's overlapping time interval.

Expected result: only one booking succeeds.

### Test 4 — Invalid Appointment

A customer submits a booking outside working hours.

Expected result: backend rejects the request.

### Test 5 — Cancellation

A valid appointment is cancelled.

Expected result: appointment status is updated and reservation intervals are released.

### Test 6 — Reassignment Failure

An administrator attempts to reassign an appointment to an unavailable staff member.

Expected result: the reassignment is rejected without corrupting the existing appointment or its reservations.

### Test 7 — Notification Failure

A booking succeeds but notification delivery fails.

Expected result: the appointment remains confirmed and the notification failure is recorded for appropriate retry.

---

# 16. Cost-Control Architecture

The application uses managed Firebase and Google Cloud infrastructure.

Cost control must be part of implementation rather than an afterthought.

## Cloud Functions

Use:

- Explicit timeouts.
- Appropriate memory allocation.
- Controlled maximum instances.
- Bounded retries.
- Sensible function execution patterns.

## Firestore

Avoid:

- Unbounded queries.
- Unnecessary repeated reads.
- Unbounded real-time listeners.
- Excessive document duplication.
- Unnecessary writes.
- Large documents.

## Background Processing

Notification jobs must have clear processing states and bounded retry behaviour.

## Observability

Use Cloud Logging to monitor:

- Function execution.
- Failed transactions.
- Validation errors.
- Notification failures.
- Unexpected backend behaviour.

---

# 17. Recommended Project Structure

```text
cedar-lane-studio/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── shared/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── services/
│   │   │   ├── staff/
│   │   │   ├── availability/
│   │   │   ├── appointments/
│   │   │   ├── admin/
│   │   │   └── notifications/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── styles/
│   │   ├── types/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── functions/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── services/
│   │   │   ├── staff/
│   │   │   ├── availability/
│   │   │   ├── appointments/
│   │   │   ├── reservations/
│   │   │   ├── schedules/
│   │   │   └── notifications/
│   │   ├── shared/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
│
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── booking/
│   ├── concurrency/
│   └── authorization/
│
├── docs/
│
├── scripts/
│
├── firebase.json
├── .firebaserc
├── firestore.rules
├── firestore.indexes.json
├── .gitignore
└── README.md
```

This is the intended target structure. Individual files should be introduced when their implementation stage is reached.

---

# 18. Execution Roadmap

Implementation should proceed in the following order.

## Phase 1 — Environment and Foundation

1. Create the local project folder.
2. Initialize React with Vite and TypeScript.
3. Configure Tailwind CSS.
4. Configure Oxlint.
5. Establish the frontend directory structure.
6. Verify the frontend development environment.
7. Configure Firebase project integration.
8. Initialize the Cloud Functions workspace.
9. Configure TypeScript for the backend.
10. Establish Firebase local development and emulator configuration.

## Phase 2 — GCP and Firebase Configuration

11. Review enabled Google Cloud APIs.
12. Inspect service accounts.
13. Review IAM permissions.
14. Confirm Cloud Functions deployment permissions.
15. Configure Firebase Authentication.
16. Configure Firestore.
17. Establish Firestore Security Rules.
18. Establish initial Firestore indexes.

## Phase 3 — Frontend Application Shell

19. Establish the application entry point.
20. Configure React Router.
21. Build the shared application layout.
22. Build the customer navigation.
23. Build the administrator layout.
24. Build reusable UI components.
25. Build loading, error and empty states.
26. Establish responsive behaviour.

## Phase 4 — Customer Application

27. Build registration and login.
28. Build the service catalogue.
29. Build service details.
30. Build staff selection.
31. Build appointment date selection.
32. Build available time selection.
33. Build booking confirmation.
34. Build personal appointment history.
35. Build appointment cancellation interface.

## Phase 5 — Administrator Application

36. Build administrator authentication and access protection.
37. Build administrator dashboard.
38. Build service management.
39. Build staff management.
40. Build staff-service qualification management.
41. Build working-hours management.
42. Build schedule exceptions.
43. Build appointment management.
44. Build appointment cancellation.
45. Build staff reassignment.

## Phase 6 — Backend and Business Logic

46. Initialize Firebase Admin SDK.
47. Implement authentication middleware.
48. Implement administrator authorisation.
49. Implement shared validation utilities.
50. Implement service operations.
51. Implement staff operations.
52. Implement schedule operations.
53. Implement availability calculations.
54. Implement deterministic reservation identifiers.
55. Implement transactional appointment creation.
56. Implement appointment retrieval.
57. Implement transactional cancellation.
58. Implement transactional reassignment.

## Phase 7 — Notifications

59. Define notification job structure.
60. Implement notification job creation.
61. Implement background notification processing.
62. Configure the selected notification provider.
63. Implement delivery status tracking.
64. Implement bounded retry behaviour.

## Phase 8 — Integration

65. Integrate frontend authentication.
66. Integrate service and staff data.
67. Integrate availability requests.
68. Integrate appointment creation.
69. Integrate customer appointment history.
70. Integrate administrator management operations.
71. Integrate cancellation and reassignment.
72. Integrate notification status where required.

## Phase 9 — Validation and Testing

73. Test customer registration and login.
74. Test service browsing.
75. Test staff eligibility.
76. Test availability calculations.
77. Test successful booking.
78. Test unavailable slots.
79. Test simultaneous booking requests.
80. Test invalid appointment requests.
81. Test customer cancellation.
82. Test administrator cancellation.
83. Test reassignment.
84. Test notification failure.
85. Review authentication and authorisation.
86. Review Firestore Security Rules.
87. Review Cloud Functions logs.

## Phase 10 — Deployment and Documentation

88. Configure production environment variables and secrets.
89. Deploy Cloud Functions.
90. Build the frontend.
91. Deploy the frontend.
92. Verify production workflows.
93. Review Cloud Functions execution logs.
94. Review system metrics.
95. Complete implementation documentation.
96. Complete the test report.
97. Package the final application deliverables.

---

# 19. Definition of Done

Cedar Lane Studio is considered functionally complete when:

1. Customers can register and sign in.
2. Customers can browse active services.
3. Customers can select eligible staff members.
4. Customers can view available appointment slots.
5. Customers can book appointments.
6. The backend validates all critical booking operations.
7. Concurrent requests cannot create overlapping reservations.
8. Customers can view their appointments.
9. Customers can cancel eligible appointments.
10. Administrators can manage services.
11. Administrators can manage staff.
12. Administrators can manage working hours.
13. Administrators can manage schedule exceptions.
14. Administrators can oversee appointments.
15. Administrators can cancel and reassign appointments.
16. Appointment and reservation records remain consistent.
17. Notification processing operates asynchronously.
18. Authentication and authorisation are enforced.
19. Critical booking scenarios have been tested.
20. The application is deployed and its operational behaviour is verified.
21. Technical documentation and test evidence reflect the actual implementation.

---

# 20. Core Engineering Principles

1. Backend-controlled business logic.
2. Firestore as the system of record.
3. React and TypeScript on the frontend.
4. Node.js and TypeScript on the backend.
5. Modular monolithic backend architecture.
6. Deterministic reservation identifiers.
7. Atomic Firestore transaction handling.
8. No overlapping reservations for the same staff member.
9. Explicit customer and administrator authorisation.
10. Appointment and reservation consistency.
11. Asynchronous notification processing.
12. Server-side validation for all critical operations.
13. Least-privilege service account permissions.
14. Bounded Cloud Functions execution and retries.
15. Observable backend operations.
16. Clear separation of frontend and backend responsibilities.
17. Test important business rules, not just interface rendering.
18. Document actual implementation decisions and limitations.
19. Do not introduce unnecessary infrastructure.
20. Do not silently change approved requirements.

---

# 21. Final Product Definition

Cedar Lane Studio is a serverless appointment booking and management application designed to coordinate customers, services, staff schedules and reservations through one reliable system.

The product combines:

```text
Customer Booking Portal
          +
Administrator Dashboard
          +
Firebase Authentication
          +
React and TypeScript
          +
Node.js Cloud Functions
          +
Cloud Firestore
          +
Transactional Reservations
          +
Appointment Lifecycle Management
          +
Asynchronous Notifications
          +
Operational Monitoring
```

The central operating principle is:

> **Make appointment booking convenient for customers, make scheduling manageable for administrators, and make the backend responsible for protecting the integrity of every reservation.**
