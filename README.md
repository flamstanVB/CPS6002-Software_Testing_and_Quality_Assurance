# Laboratory Equipment and Maintenance Management System

## Project overview

This system manages laboratory equipment, bookings, fault reports, and maintenance tasks. It also provides reports on equipment availability, outstanding faults, and overdue maintenance.

The backend uses Node.js and Express with a JSON file store. The frontend uses HTML, CSS, and JavaScript. The project is the system under test for CPS6002 Assessment 2.

## Setup

From the repository root, run:

```sh
npm install
npm start
```

Open [http://localhost:3000/](http://localhost:3000/). On first start, the app creates `data/db.json` with seed data if the file is missing.

To reset the local test data, run `npm run seed` or send `POST /api/test/reset`. The reset endpoint is disabled when `NODE_ENV=production`.

## Test accounts

These are synthetic accounts supplied by the seed data.

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Administrator |
| `tech` | `tech123` | Technician |
| `tech2` | `tech123` | Technician |
| `academic` | `academic123` | Academic |
| `academic2` | `academic123` | Academic |

## Running the tests

Run these commands from the repository root.

| Area | Command or instructions |
|---|---|
| Q1 and Q2 — Jest unit, component, and API integration tests | `npm test` |
| Jest coverage | `npm run test:coverage` |
| Q2 — Cucumber BDD | `npm run test:bdd` |
| Q3 — Cypress browser and accessibility tests | Start the app with `npm start` in one terminal. In another, run `npm run cy:run` for a headless run or `npm run cy:open` for the interactive runner. Use the local test app because the Cypress setup resets the seeded data before each test. |
| Lint | `npm run lint` |
| Q4 — JMeter performance tests | With the server running, open the `.jmx` test plans in `evidence/q4/` using Apache JMeter 5.6.3. |
| Q4 — Security and reliability | `npm test` includes the API security and database recovery suites. Run `npm audit --omit=dev` to audit production dependencies. |

## Project structure

```text
server.js                  Express API and application entry point
src/                       Business logic, validation, JSON storage, and seed data
public/                    Browser interface and styles
tests/
├── UnitTesting/           Unit tests
├── ComponentTesting/      Component tests
└── IntegrationTesting/    API integration, security, and reliability tests
features/                  Cucumber features and step definitions
cypress/
└── e2e/                   Browser journeys and automated accessibility checks
evidence/
├── q1/                    Unit, component, coverage, and mutation testing evidence
├── q2/                    Integration and BDD execution evidence
├── q3/                    Browser, accessibility, and exploratory testing evidence
└── q4/                    Performance, security, and reliability evidence
```

`server.js` exports `createApp()`, which accepts a database path and a clock for repeatable integration tests. Business logic can also be tested directly with an in-memory database object and, where needed, a fixed date.

## Continuous integration

GitHub Actions runs ESLint, Jest with coverage, and Cucumber BDD on every push and pull request. See the repository’s **Actions** tab or the pull request’s **Checks** tab for results.

## Team

| Team member | Main contributions |
|---|---|
| Danielius | Equipment, bookings, and status testing in Q1. Equipment, bookings, and reports API integration and the booking BDD workflow in Q2. Shared Cypress setup, the booking journey, accessibility checks for login, Equipment, and Bookings, and exploratory testing in Q3. JMeter performance testing and shared reliability work in Q4. |
| Flamstan | Input validation, authentication, faults, maintenance, and reports testing in Q1. Authentication, faults, and maintenance API integration and the fault-to-maintenance BDD workflow in Q2. The fault-to-maintenance browser journey, accessibility checks for Faults, Maintenance, and Reports, and exploratory testing in Q3. API security tests, dependency audit and remediation, and API recovery tests in Q4. |

## Business rules

### Validation limits

| Field | Rule |
|---|---|
| Equipment name | 3–100 characters, trimmed |
| Equipment location | 2–50 characters, trimmed |
| Equipment description | 0–500 characters |
| Equipment ID | Auto-generated in `EQ-###` format, up to `EQ-999` |
| Duplicate equipment | The same name and location, compared case-insensitively, returns `409` |
| Fault description | 10–500 characters |
| Fault severity | `low`, `medium`, or `high`, case-insensitive |
| Maintenance task | 3–200 characters and assigned to an existing technician |
| Booking purpose | 0–200 characters |

### Booking rules

- The start time must be at or after the current time and no more than 90 days ahead.
- The end time must be after the start time. A booking can last from 30 minutes to 8 hours.
- Equipment must be `available` or `booked`. Equipment `under_maintenance` or `out_of_service` cannot be booked and returns `409`.
- An active booking cannot overlap another active booking for the same equipment. An overlap occurs when `startA < endB && startB < endA`. Back-to-back bookings are allowed.
- Academics can see and cancel only their own bookings. Administrators can cancel any booking.
- Cancelled or finished bookings cannot be cancelled.

### Equipment status transitions

| From | Allowed transitions |
|---|---|
| `available` | `booked`, `under_maintenance`, `out_of_service` |
| `booked` | `available`, `under_maintenance` |
| `under_maintenance` | `available`, `out_of_service` |
| `out_of_service` | `under_maintenance` |

Requests to set the current status again or use an unknown status return `400`.

### Faults

- The normal status flow is `open` → `in_progress` → `resolved`. A fault can also move directly from `open` to `resolved`. The `resolved` status is final.
- Reporting a high-severity fault sets the equipment to `out_of_service` when the transition is allowed.

### Maintenance

- A task is overdue when its scheduled date is before the current time and it is still incomplete.
- Completing a task returns equipment from `under_maintenance` to `available`.
- A completed task cannot be completed again.

### Deleting equipment

Deleting equipment with an active booking that has yet to end returns `409`.

### Roles

| Permission | Administrator | Technician | Academic |
|---|:---:|:---:|:---:|
| View equipment | ✓ | ✓ | ✓ |
| Create, edit, or delete equipment | ✓ | | |
| Change equipment status | ✓ | ✓ | |
| Create bookings | ✓ | | ✓ |
| Cancel own booking | ✓ | | ✓ |
| Cancel any booking | ✓ | | |
| Report faults | ✓ | ✓ | ✓ |
| Update fault status | ✓ | ✓ | |
| View, schedule, or complete maintenance | ✓ | ✓ | |
| View reports | ✓ | ✓ | |

### Error codes

`400` validation or malformed request · `401` authentication required · `403` forbidden · `404` not found · `409` conflict · `500` unexpected error