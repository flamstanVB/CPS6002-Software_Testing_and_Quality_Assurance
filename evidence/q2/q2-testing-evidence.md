# Q2 Functional and Integration Testing

## Integration tests

We used Jest and Supertest to exercise the HTTP API against a temporary
JSON database. The tests checked responses, business rules, and whether
successful and rejected requests affected the saved data as expected.

| Area | Tests passed | What we verified |
|---|---:|---|
| Shared smoke tests | 3 | Signed-out access is rejected, an admin can list equipment, and new equipment is saved. |
| Authentication | 15 | Login validation, session lifecycle, public profile fields, and role permissions. |
| Equipment | 17 | Role permissions, record creation and updates, validation, status changes, and deletion restrictions. |
| Bookings | 15 | Role permissions, booking conflicts, equipment availability, cancellation, and persistence. |
| Faults | 5 | Fault reporting, description length boundaries, resolution permissions, and status filtering. |
| Maintenance | 6 | Scheduling, technician assignment, overdue boundaries, and completion. |
| Reports | 9 | Access permissions and whether summaries reflect changes to equipment, faults, bookings, and maintenance. |
| **Total** | **70** | **All 7 suites passed.** |

## Test design and isolation

- **Decision-table testing** — We checked which roles could use protected
  routes by pairing each role with an action and its expected response.
- **Boundary value analysis** — We submitted fault descriptions of 9 and
  10 characters and checked maintenance tasks due one millisecond before
  and exactly at the server's fixed time.
- **Equivalence partitioning** — We chose representative inputs from
  different groups, such as valid credentials, wrong passwords, unknown
  usernames, and empty fields. Booking cases included an available slot,
  an overlapping active booking, and a slot made available by cancellation.

The integration tests used a fresh temporary database seeded with known data
and a fixed application clock. This made the results repeatable and kept
changes made by one test from affecting another.

We repeated selected Q1 boundary cases through the API to verify how the
server reports invalid input, whether rejected requests leave saved data
unchanged, and which tasks the overdue endpoint returns.

## Cucumber workflows

- **Danielius — Equipment booking.** Five scenarios verified successful
  booking, rejection of overlapping bookings, reuse of a cancelled slot,
  rejection of bookings for equipment under maintenance, and cancellation
  permissions.
- **Flamstan — Fault to maintenance.** One scenario verified that an
  academic could report a high-severity fault and a technician could
  schedule and complete maintenance, resolve the fault, and return the
  equipment to service.

## Execution evidence

- [Jest and Supertest output](integration-results.txt) — 70 tests passed across 7 suites.
- [Cucumber output](bdd-results.txt) — 6 scenarios and 48 steps passed.

The Q2 checks cover API behaviour and persistence. Browser interaction and
accessibility were tested separately in Q3.