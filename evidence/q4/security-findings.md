# Q4 Security Testing – Flamstan

## Scope

I used Jest and Supertest to check API access controls, input handling, and whether rejected requests changed saved data. I also used `npm audit` to check for known vulnerabilities in the project's dependencies.

## API security tests

I ran `tests/IntegrationTesting/security.test.js`. All six tests passed.

| Risk | Check | Result |
|---|---|---|
| Unauthenticated access | Requested Faults and Maintenance while signed out | Both routes returned `401`. |
| Unauthorised deletion | Tried to delete equipment as an academic | Returned `403`. The saved database was unchanged. |
| Unauthorised report access | Requested the reports summary as an academic | Returned `403`. |
| Invalid login input | Sent a non-string username | Returned `401`. A subsequent request to `/api/me` also returned `401`. |
| Overlong input | Submitted a fault description of 501 characters | Returned `400` with a description-length error. The saved database was unchanged. |
| Literal markup handling | Submitted a fault description containing `<b>` tags | Returned `201`. The description was saved and returned unchanged as data. |

The Q2 auth integration suite provides related evidence for consistent login errors, logout, omission of `passwordHash` from responses, and rejection of malformed JSON.

## Dependency audit and remediation

The [initial audit](npm-audit.txt) reported **19 findings**, including one critical finding in `cross-spawn` and 18 moderate findings associated with `glob` and Jest's dependency chain.

`npm explain cross-spawn` showed that ESLint, Jest, and Cypress brought in `cross-spawn@7.0.6` through development dependency paths. I previewed the update with `npm audit fix --dry-run`, then ran `npm audit fix`. The lockfile diff and a second `npm explain cross-spawn` confirmed that the installed version changed to `7.1.2`.

| Audit scope | Before the update | After the update |
|---|---|---|
| Full dependency tree | 1 critical, 18 moderate | 0 critical, 18 moderate |
| Production dependencies only (`npm audit --omit=dev`) | 0 reported | 0 reported |

The [follow-up audit](npm-audit-after.txt) confirmed that the critical finding had cleared. The moderate findings remain open. npm's suggested forced fix would downgrade Jest from `29.7.0` to `25.0.0`, so I kept the existing Jest version to avoid a breaking change to the test setup. The remaining findings still matter for local development and CI.

## Regression checks after the update

| Command | Result |
|---|---|
| `npm run lint` | Passed. |
| `npm run test:coverage` | 322 tests passed across 17 suites, including all six security tests. Global line coverage was 94.48% and branch coverage was 88.43%. |
| `npm run test:bdd` | 6 scenarios and 48 steps passed. |
| `npx cypress run --spec "cypress/e2e/smoke.cy.js"` | Both smoke tests passed. The existing `allowCypressEnv` warning still appeared. |

## Limitations

The API tests cover the routes, roles, and inputs listed above. The literal-markup test verifies storage and retrieval. It does not verify how the browser renders the description. The dependency audit reports known advisories for the dependency tree scanned at the time of the run.