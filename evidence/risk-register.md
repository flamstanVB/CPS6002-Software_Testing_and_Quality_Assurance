# Risk Register and Traceability

Risks were identified from the system requirements and scored as **Likelihood (1–3) × Impact (1–3)**. High-scoring risks were tested first and by more than one technique.

Test locations:
- Unit: `tests/UnitTesting/`
- Component: `tests/ComponentTesting/`
- Integration: `tests/IntegrationTesting/`
- BDD: `tests/features/` (steps in `tests/features/step_definitions/`)
- UI: `cypress/e2e/`
- Evidence: `evidence/q1/` to `evidence/q4/`

## Risk register

| ID | Risk | L | I | Score | Mitigation (tests) | Quadrant | Status |
|---|---|:-:|:-:|:-:|---|---|---|
| R1 | Double booking of the same equipment (overlapping times) | 3 | 3 | 9 | ECP overlap classes and back-to-back boundaries (`ComponentTesting/bookings.test.js`); API conflict tests (`IntegrationTesting/bookings.integration.test.js`); BDD scenario (`features/booking-workflow.feature`); UI journey (`cypress/e2e/booking-journey.cy.js`) | Q1, Q2, Q3 | Mitigated |
| R2 | Booking accepted outside rules (under 30 min, over 8 h, in the past, over 90 days ahead) | 3 | 2 | 6 | Robust BVA (`UnitTesting/bookingValidation.test.js`); 400 responses (`IntegrationTesting/bookings.integration.test.js`) | Q1, Q2 | Mitigated |
| R3 | Unauthorised user performs restricted action (e.g. academic deletes equipment) | 2 | 3 | 6 | Role × permission decision table (`UnitTesting/auth.test.js`); 401/403 API tests (`IntegrationTesting/auth.integration.test.js`); `IntegrationTesting/security.test.js` | Q1, Q2, Q4 | Mitigated |
| R4 | Invalid equipment status transition (e.g. out of service → booked) | 2 | 3 | 6 | Decision table of all transitions (`UnitTesting/status.test.js`); `PATCH /status` tests (`IntegrationTesting/equipment.integration.test.js`) | Q1, Q2 | Mitigated |
| R5 | Booking or using equipment that has a high-severity fault | 2 | 3 | 6 | Severity × status decision table (`ComponentTesting/faults.test.js`); fault workflow (`features/fault-maintenance.feature`, `cypress/e2e/fault-maintenance.cy.js`) | Q1, Q2, Q3 | Mitigated |
| R6 | Overdue maintenance not flagged | 2 | 3 | 6 | BVA on the overdue boundary with fixed clock (`ComponentTesting/maintenance.test.js`); `/overdue` API tests (`IntegrationTesting/maintenance.integration.test.js`) | Q1, Q2 | Mitigated |
| R7 | Invalid or malicious input stored (empty, too long, wrong type, script tags) | 3 | 2 | 6 | BVA/ECP (`UnitTesting/inputValidation.test.js`); invalid JSON → 400, injection tests (`IntegrationTesting/security.test.js`) | Q1, Q2, Q4 | Mitigated |
| R8 | Data loss or corruption of `db.json` on crash or bad write | 2 | 3 | 6 | Atomic write and corrupt-file handling (`ComponentTesting/store.reliability.test.js`); restart recovery (`IntegrationTesting/recovery.test.js`) | Q4 | Mitigated |
| R9 | Incorrect reports (counts, availability %, open faults) | 2 | 2 | 4 | Component tests (`ComponentTesting/reports.test.js`); API tests (`IntegrationTesting/reports.integration.test.js`) | Q1, Q2 | Mitigated |
| R10 | Slow or failing responses under load | 2 | 2 | 4 | JMeter load (50 users) and stress (200/500/1000 users) tests (`evidence/q4/`) | Q4 | Partially mitigated (see residual risks) |
| R11 | Vulnerable third-party dependencies | 2 | 2 | 4 | `npm audit` (`evidence/q4/npm-audit.txt`, `evidence/q4/security-findings.md`); critical `cross-spawn` finding fixed by dependency update | Q4 | Mitigated (18 moderate, dev only) |
| R12 | UI not accessible (contrast, labels, keyboard focus) | 2 | 2 | 4 | cypress-axe checks (`cypress/e2e/a11y-smoke.cy.js`, `cypress/e2e/a11y-smoke-2.cy.js`); exploratory sessions; focus issues #32, #33 raised | Q3 | Partially mitigated |
| R13 | UI shows forms/controls to the wrong role | 2 | 2 | 4 | Cypress role checks; defect #21 found and fixed (PR #25) | Q3 | Mitigated |
| R14 | Accidental destructive actions (delete without confirmation) | 2 | 2 | 4 | Exploratory testing; issue #28 raised | Q3 | Open (logged) |
| R15 | Regression from new changes merged to main | 2 | 3 | 6 | GitHub Actions CI (`.github/workflows/ci.yml`: lint, Jest with coverage thresholds, BDD) on every push and PR; PR reviews | All | Mitigated |

## Traceability matrix

| Requirement | Risks | Unit / Component (Q1) | Integration / BDD (Q2) | UI / Exploratory (Q3) | Non-functional (Q4) |
|---|---|---|---|---|---|
| Login and roles | R3 | `UnitTesting/auth.test.js` | `IntegrationTesting/auth.integration.test.js` | `cy.login` in all specs | `IntegrationTesting/security.test.js` |
| Equipment management | R4, R7, R14 | `ComponentTesting/equipment.test.js`, `UnitTesting/status.test.js` | `IntegrationTesting/equipment.integration.test.js` | exploratory (#28, #29, #30) | — |
| Bookings | R1, R2 | `UnitTesting/bookingValidation.test.js`, `ComponentTesting/bookings.test.js` | `IntegrationTesting/bookings.integration.test.js`, `features/booking-workflow.feature` | `cypress/e2e/booking-journey.cy.js` | JMeter load/stress |
| Fault reporting | R5, R7 | `ComponentTesting/faults.test.js`, `UnitTesting/inputValidation.test.js` | `IntegrationTesting/faults.integration.test.js`, `features/fault-maintenance.feature` | `cypress/e2e/fault-maintenance.cy.js`, exploratory (#32) | — |
| Maintenance | R6 | `ComponentTesting/maintenance.test.js` | `IntegrationTesting/maintenance.integration.test.js` | `cypress/e2e/fault-maintenance.cy.js`, exploratory (#33) | — |
| Reports | R9 | `ComponentTesting/reports.test.js` | `IntegrationTesting/reports.integration.test.js` | — | — |
| Data persistence | R8 | — | — | — | `ComponentTesting/store.reliability.test.js`, `IntegrationTesting/recovery.test.js` |
| Accessibility and usability | R12, R13, R14 | — | — | `cypress/e2e/a11y-smoke.cy.js`, `cypress/e2e/a11y-smoke-2.cy.js`, exploratory sessions | — |

## Residual risks
- **R10 Performance:** the system handled 500 concurrent users with 0% errors (avg 37 ms), but at 1000 users the average response time was 522 ms and 74% of requests exceeded the 500 ms target. All requests still returned 200 OK, so it degrades gracefully, but the capacity limit lies between 500 and 1000 users. The JSON file store is the likely bottleneck; a database would be needed for larger deployments.
- **R11 Dependencies:** the initial `npm audit` reported 19 vulnerabilities, including 1 critical in `cross-spawn`. Updating `cross-spawn` cleared the critical finding; the follow-up audit reports 18 moderate findings, all in development tooling, and `npm audit --omit=dev` reports 0, so production is unaffected.
- **R12 / R14 Usability:** issues found in exploratory testing were logged but not fixed in this iteration: #28 delete has no confirmation or undo, #29 equipment ID must be typed from memory, #30 actions column cut off on narrow screens, #32 focus hard to see on the Report fault button, #33 focus unclear after marking maintenance complete. These are prioritised for the next iteration.
- **Default time parameters:** `now = new Date()` defaults are not covered by tests because tests deliberately use a fixed clock.