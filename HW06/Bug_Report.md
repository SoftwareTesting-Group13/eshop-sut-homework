# Bug Report

## Confirmed during FR-05 execution: search filter bypass

- **Title:** SQL-like search input returns the full product list
- **Endpoint / feature:** `GET /api/products?search=...`, FR-05
- **Requirement violated:** SEC-05 requires parameterized database queries. FR-05 requires search by product name.
- **Environment / commit:** Local EShop backend at `http://localhost:3000`; commit/version not recorded yet.
- **Preconditions:** Product catalog contains products; request sent with the required `X-Student-Id` header.
- **Steps to reproduce:** Send `GET /api/products` with `search=Pro-Max'`, then repeat with `search=' OR 1=1--` and `search=' OR '1'='1`.
- **Expected result:** Search remains constrained to product names matching the supplied term, or safely returns no matches. It must not return unrelated catalog rows because of query syntax.
- **Actual result:** `search=Pro-Max'` returned HTTP 500 and an HTML SQLite database error. The two SQL-like payloads returned HTTP 200 with the full product list.
- **Impact / severity:** Search predicate can be bypassed; query construction may be vulnerable to SQL injection. Severity to be assessed after confirming affected data and implementation.
- **Evidence screenshots:** `evidence/FR05_SQLi_014.png`, `evidence/FR05_SQLi_015.png`, and `evidence/Postman_Runner_NewmanSuite_first_run.png`. The first two show full-list results; the Runner screenshot shows the apostrophe query returning HTTP 500 with a SQLite error assertion.
- **GitHub Issue URL:** Pending; create after attaching the genuine screenshot.

These three cases (`TC-FR05-012`, `TC-FR05-014`, and `TC-FR05-015`) point to unsafe handling of search input. They may share a root cause; confirm in code before filing separate issues.

## Confirmed during FR-19 execution: regular user can list all users

- **Title:** A regular user token is accepted by the admin users endpoint
- **Endpoint / feature:** `GET /api/admin/users`, FR-19
- **Requirement violated:** SEC-02/SEC-03 authorization boundary; only an admin should be able to list user accounts.
- **Environment / commit:** Local EShop backend at `http://localhost:3000`; commit/version not recorded.
- **Preconditions:** User A has a valid `role: user` JWT; `X-Student-Id` is present.
- **Steps to reproduce:** Send `GET /api/admin/users` with `Authorization: Bearer <User A token>`.
- **Expected result:** Access denied (401 or 403); the endpoint must not return user records to a regular account.
- **Actual result:** HTTP 200 and the user list was returned. The user reported this as TC-FR19-002.
- **Impact / severity:** User-account data is exposed to an authenticated non-admin. Review returned fields and deployment exposure before final severity assignment.
- **Evidence screenshot:** Pending a screenshot of this exact request/response. The existing `evidence/FR19_StudentId_Header.png` only demonstrates the student ID header and does not prove this authorization issue.
- **GitHub Issue URL:** Pending; create after capturing the exact evidence.

Treat this as a separate issue from FR-05. Do not claim the FR-19 evidence is complete until the User A token and the 200 response are visible in a safely redacted screenshot.

## Bug template

- **Title:** [concise affected behavior]
- **Endpoint / feature:** [TODO]
- **Requirement violated:** [FR / SEC ID and clause]
- **Environment / commit:** [TODO]
- **Preconditions:** [TODO]
- **Steps to reproduce:** [TODO]
- **Expected result:** [from specification]
- **Actual result:** [observed]
- **Impact / severity:** [TODO]
- **Evidence screenshot:** [attach actual screenshot]
- **GitHub Issue URL:** [TODO]
