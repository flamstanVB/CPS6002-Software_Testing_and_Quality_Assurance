# Laboratory Equipment and Maintenance Management System

CPS6002 Assessment 2 — system under test.

## Run it

```
npm install
npm start
```

Open http://localhost:3000. The database (`data/db.json`) is created with seed data on first start.

- Reset data: `npm run seed` or `POST /api/test/reset` (disabled when `NODE_ENV=production`)
- Run tests: `npm test` / `npm run test:coverage` (Jest is installed, tests are not included)

## Demo users (synthetic)

| Username | Password | Role |
|---|---|---|
| admin | admin123 | admin |
| tech / tech2 | tech123 | technician |
| academic / academic2 | academic123 | academic |

## Structure

```
server.js          Express routes (createApp() is exported, takes dbPath and clock)
src/errors.js      Error classes with HTTP status codes
src/validation.js  Input validation + LIMITS
src/status.js      Equipment status transition table
src/auth.js        Login, password hashing, role permissions
src/equipment.js   Equipment CRUD, search, status change
src/bookings.js    Booking creation, conflict detection, cancellation
src/faults.js      Fault reporting and fault status
src/maintenance.js Scheduling, completion, overdue detection
src/reports.js     Summary calculations
src/store.js       JSON file persistence
src/seed.js        Seed data
public/            Frontend (every control has a data-cy attribute)
```

All `src/` functions take a plain `db` object (`{ users, equipment, bookings, faults, maintenance }`) and, where time matters, a `now` date, so they can be called directly with in-memory data.

## Business rules

### Validation limits

| Field | Rule |
|---|---|
| Equipment name | 3–100 characters (trimmed) |
| Equipment location | 2–50 characters (trimmed) |
| Equipment description | 0–500 characters |
| Equipment ID | Format `EQ-###`, auto-generated, max EQ-999 |
| Duplicate equipment | Same name + same location (case-insensitive) rejected (409) |
| Fault description | 10–500 characters |
| Fault severity | low, medium, high (case-insensitive) |
| Maintenance task | 3–200 characters, technician must be an existing technician user |
| Booking purpose | 0–200 characters |

### Booking rules

- Start must not be in the past
- End must be after start
- Duration: minimum 30 minutes, maximum 8 hours
- Start no more than 90 days ahead
- Equipment must be `available` or `booked` (not under maintenance / out of service) → else 409
- No overlap with another active booking for the same equipment → 409. Overlap means `startA < endB && startB < endA` (back-to-back bookings are allowed)
- Academics only see and cancel their own bookings; admins can cancel any
- Cancelled or finished bookings cannot be cancelled

### Equipment status transitions

| From | Allowed to |
|---|---|
| available | booked, under_maintenance, out_of_service |
| booked | available, under_maintenance |
| under_maintenance | available, out_of_service |
| out_of_service | under_maintenance |

Same-status changes and unknown statuses are rejected (400).

### Faults

- Status flow: open → in_progress → resolved (open → resolved also allowed). Resolved is final.
- Reporting a **high** severity fault automatically sets the equipment to `out_of_service` if that transition is allowed.

### Maintenance

- Overdue = scheduled date is before now and task not completed
- Completing a task sets equipment from `under_maintenance` back to `available`
- A completed task cannot be completed again

### Deleting equipment

Blocked (409) if the equipment has an active booking that has not ended.

### Roles

| Permission | admin | technician | academic |
|---|---|---|---|
| View equipment | ✓ | ✓ | ✓ |
| Create / edit / delete equipment | ✓ | | |
| Change equipment status | ✓ | ✓ | |
| Create bookings | ✓ | | ✓ |
| Cancel own booking | ✓ | | ✓ |
| Cancel any booking | ✓ | | |
| Report faults | ✓ | ✓ | ✓ |
| Update fault status | ✓ | ✓ | |
| View / schedule / complete maintenance | ✓ | ✓ | |
| View reports | ✓ | ✓ | |

### Error codes

400 validation · 401 not logged in · 403 forbidden · 404 not found · 409 conflict · 500 unexpected
