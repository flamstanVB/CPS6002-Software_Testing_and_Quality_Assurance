# Q4 Security Testing – Flamstan

## API test results

All six Supertest checks passed.

| Check | Result |
|---|---|
| Signed-out access to Faults and Maintenance | Both routes returned 401. |
| Academic attempts to delete equipment | Returned 403 and the saved database stayed unchanged. |
| Academic requests the reports summary | Returned 403. |
| Login with a non-string username | Returned 401 and no authenticated session was created. |
| Fault description exceeds 500 characters | Returned 400 and the saved database stayed unchanged. |
| Fault description contains literal markup | The description was saved and returned unchanged as data. |

## Dependency audit

The full audit reported 19 findings, including one critical finding in
`cross-spawn` and 18 moderate findings. `npm audit --omit=dev` reported zero
vulnerabilities in the production dependency tree. The findings still matter
for local development and CI.

npm offered a regular fix for `cross-spawn`. The suggested forced fix for
the `glob` findings would downgrade Jest to 25.0.0.

**Dependency path and remediation** — [Add the path from `npm explain
cross-spawn`, the action taken, and the audit result after any fix.]

## Limitations

The tests cover selected API behaviours. The markup check verifies storage
and retrieval. Browser rendering was outside that check. The audit covers
known advisories for the dependencies scanned.

## Dependency audit and remediation

The initial audit reported 18 moderate findings and one critical finding.
`npm explain cross-spawn` showed that ESLint, Jest, and Cypress brought in
`cross-spawn@7.0.6` through development dependency paths.

I ran `npm audit fix` and verified that `package-lock.json` updated
`cross-spawn` to `7.1.2`. The follow-up audit no longer reported the
critical finding. The production-only audit reported zero vulnerabilities
before and after the update.

The 18 moderate findings associated with `glob` and Jest's dependency
chain remain open. The suggested forced fix would downgrade Jest from
29.7.0 to 25.0.0, so I kept the existing Jest version.

Audit evidence is recorded in `npm-audit.txt` and `npm-audit-after.txt`.