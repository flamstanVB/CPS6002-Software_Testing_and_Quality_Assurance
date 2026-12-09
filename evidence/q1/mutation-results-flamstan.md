# Mutation Testing – Flamstan

Method: one deliberate defect was introduced into `src/` at a time, the full test suite was run, the result recorded, and the change reverted with `git restore src/`. All tests across the five suites passed before and after the experiment.

| Mutant | File | Change | Killed? | Killed by |
|---|---|---|---|---|
| M1 | `auth.js` | Added `technician` to the `booking:create` permission | Yes | `can` › checks permissions for `booking:create` |
| M2 | `maintenance.js` | Changed `<` to `<=` in `isOverdue` | Yes | `isOverdue` › a task due at exactly `now` is not overdue |
| M3 | `validation.js` | Changed `FAULT_DESCRIPTION_MIN` from `10` to `9` | Yes | `validateFaultInput` › rejects a 9-character description |
| M4 | `faults.js` | Removed the `open` → `resolved` transition | Yes | `canChangeFaultStatus` › applies the rules from `open`; `updateFaultStatus` › timestamps resolution from `open` |
| M5 | `reports.js` | Changed `Math.round` to `Math.floor` in `availabilityRate` | Yes | `availabilityRate` › rounds two available items out of three to `67%` |

Mutation score — 5/5 (100%).

M2 and M3 were detected by boundary value tests. M1 was detected by the permissions decision table, M4 by the fault transition tests, and M5 by a case that requires rounding up.

## Screenshots

![M1 – Booking permission](mutation-flamstan/M1-auth-booking-permission.png)
![M2 – Overdue boundary Part 1](mutation-flamstan/M2-maintenance-overdue-boundary-1.png)
![M2 – Overdue boundary Part 2](mutation-flamstan/M2-maintenance-overdue-boundary-2.png)
![M3 – Fault description minimum](mutation-flamstan/M3-validation-fault-description-min.png)
![M4 – Fault resolution transition](mutation-flamstan/M4-faults-resolution-transition.png)
![M5 – Availability rounding](mutation-flamstan/M5-reports-availability-rounding.png)