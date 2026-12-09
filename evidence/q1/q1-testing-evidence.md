# Q1 Unit and Component Testing

## Approach
We used **Jest** to test the business logic in `src/` directly, without starting the server. Each module exports plain functions that take a data object and, where time matters, a fixed `now` date, so tests are fast, isolated and repeatable.

- **Unit tests** (`tests/UnitTesting/`) test single functions on their own.
- **Component tests** (`tests/ComponentTesting/`) test a whole module with its real dependencies (equipment, status, validation, auth) against seeded data rebuilt in `beforeEach`.

Test cases were designed from the business rules using the black-box techniques from week 3 (boundary value analysis, equivalence partitioning, decision tables), then checked with white-box coverage (week 4) and mutation testing.

## Test suites

| Owner | File | Type | Tests | Technique and what was verified |
|---|---|---|---:|---|
| Danielius | `status.test.js` | Unit | 22 | Decision table of all 16 status transitions, plus invalid statuses and exceptions; ECP for `isBookable` |
| Danielius | `bookingValidation.test.js` | Unit | 33 | Robust BVA on booking duration (29/30/31 min, 479/480/481 min), days ahead (89/90/91) and start time (1 ms before / exactly now); ECP for equipment IDs and invalid input |
| Danielius | `bookings.test.js` | Component | 32 | ECP of 9 overlap classes incl. back-to-back boundaries; decision tables for `createBooking` (status × conflict) and `cancelBooking` (role × owner × state) |
| Danielius | `equipment.test.js` | Component | 35 | BVA on ID generation (EQ-001 to EQ-999); ECP for search; decision table for deletion; CRUD validation with no partial saves |
| | **Danielius subtotal** | | **122** | |
| Flamstan | `auth.test.js` | Unit | | Decision table of role × permission; login equivalence classes; password hashing |
| Flamstan | `inputValidation.test.js` | Unit | | BVA on name, location and fault description lengths; ECP for severity and invalid input classes |
| Flamstan | `faults.test.js` | Component | | Fault status transitions; high-severity fault × equipment status decision table; status filter |
| Flamstan | `maintenance.test.js` | Component | | BVA on the overdue boundary with a fixed clock; scheduling and completion rules |
| Flamstan | `reports.test.js` | Component | | Status counts, availability rounding, open faults by severity, unknown values ignored |
| | **Flamstan subtotal** | | **124** | |
| **Total** | | | **246** | All 9 suites passed |

## Coverage analysis

| Owner | File | Lines | Branches | Uncovered and justification |
|---|---|---:|---:|---|
| Danielius | `status.js` | 100% | 100% | — |
| Danielius | `bookings.js` | 100% | 93.1% | Lines 27, 55: `now = new Date()` default parameters, left uncovered deliberately so tests use a fixed clock |
| Danielius | `equipment.js` | 100% | 96.96% | Line 63: `now` default parameter (as above) |
| Flamstan | `auth.js` | 100% | 100% | — |
| Flamstan | `faults.js` | 100% | 90.9% | Lines 24, 41: `now` default parameters (as above) |
| Flamstan | `maintenance.js` | 100% | 80% | Lines 11, 18, 37, 54–58: `now` default parameters (as above) |
| Flamstan | `reports.js` | 100% | 88.88% | Line 41: `now` default parameter (as above) |
| Shared | `validation.js` | 69.01% (Flamstan's suite only) | 72.22% | Lines 70–100 are booking validation, tested in Danielius's suite; covered when both suites run together |

Every remaining uncovered branch is a `now = new Date()` default parameter. Covering these would require using the real system clock, which would make time-based tests unrepeatable, so they were deliberately left uncovered.

Coverage was used to improve the tests, not just measured:
- **`equipment.js` line 36:** the `|| ""` branch was never run, because statement coverage ignores short-circuit operators (week 4). A test with equipment that has no description, searched by description text, raised branch coverage from **93.93% to 96.96%**.
- **`validation.js` line 26:** non-text input was never tested. An ECP invalid-class test (numeric purpose) covered it.
- **Flamstan's suites:** uncovered branches identified by the coverage report were closed with targeted tests (invalid input classes in validation, the fault status filter, the random-salt branch in password hashing, the maintenance completion status branch and unknown fault severities).

## Mutation testing
Deliberate defects were introduced one at a time, the suite was run, and the code was restored with `git restore src/`.

| Owner | Mutants | Killed | Score |
|---|---:|---:|---:|
| Danielius | 5 | 5 | 100% |
| Flamstan | 5 | 5 | 100% |
| **Total** | **10** | **10** | **100%** |

Off-by-one mutants (`<` → `<=`, 999 → 1000, `FAULT_DESCRIPTION_MIN` 10 → 9) were only killed by boundary-value tests, which shows that BVA was necessary. Decision-table tests killed the permission and fault-transition mutants, and a rounding case killed the `Math.round` → `Math.floor` mutant. Details and screenshots are in `mutation-danielius/` and `mutation-flamstan/`.

## Defects found
- Flamstan's faults test initially expected a high-severity fault to take *booked* equipment out of service. Investigation against the status transition table showed **the test, not the code, was wrong**; corrected before it was committed.

## Execution evidence
| File | Contents |
|---|---|
| `q1-results-danielius.txt` | Danielius's Q1 suites: 4 suites, 122 tests, all passing |
| `q1-coverage-danielius.txt` | Coverage for status, bookings, equipment, validation |
| `q1-results-flamstan.txt` | Flamstan's Q1 suites: 5 suites, 124 tests, all passing |
| `q1-coverage-flamstan.txt` | Coverage for auth, faults, maintenance, reports, validation |
| `mutation-danielius/`, `mutation-flamstan/` | Mutation tables and screenshots |

API behaviour, persistence and workflows were tested separately in Q2.