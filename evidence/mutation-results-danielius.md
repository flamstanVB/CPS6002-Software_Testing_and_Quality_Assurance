# Mutation Testing – Danielius

Method: one deliberate defect was introduced into src/ at a time, the full test suite was run, the result recorded, and the change reverted with `git restore src/`.

| Mutant | File | Change | Killed? | Killed by |
|---|---|---|---|---|
| M1 | bookings.js | `<` → `<=` in overlaps | Yes | overlaps › back to back (starting exactly at end) |
| M2 | validation.js | `<` → `<=` in booking minimum duration | Yes | duration BVA › 30 minutes is accepted (min) |
| M3 | status.js | booked → out_of_service allowed | Yes | booked to out_of_service is blocked; faults › preserves booked status |
| M4 | bookings.js | removed `b.status === "active"` | Yes | findConflicts › ignores cancelled bookings; createBooking › R6 |
| M5 | equipment.js | `999` → `1000` in ID limit | Yes | EQ-999 throws limit reached |

Mutation score: 5/5 (100%)

M1, M2 and M5 are off-by-one defects detected only by boundary value tests.

## Screenshots
![M1](mutation-danielius/M1-bookings-overlaps.png)
![M2](mutation-danielius/M2-validation-min-duration.png)
![M3](mutation-danielius/M3-status-transition.png)
![M4](mutation-danielius/M4-bookings-cancelled.png)
![M5](mutation-danielius/M5-equipment-id-limit.png)