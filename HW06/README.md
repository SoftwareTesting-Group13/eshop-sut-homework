# HW06 API Testing Submission Kit

## Current review status

The selected API testing work is organized for FR-05, FR-11, and FR-19. The workbook now records 35 designed cases for each feature, including **5 student-authored cases per API (15 total)**. Manual outcome counts are 90 Pass, 4 Fail, 8 Blocked, 1 N/A, and 2 Not run. The workbook still has 27 AI-audit labels marked INCOMPLETE, so the package should be treated as a review-ready draft rather than a fully rubric-verified final submission.

The two student-specific GitHub Actions runs have executed on branch `ci/newman-evidence`: a passing smoke run succeeded and a separate FR-05 SQL-like probe failed at the expected assertion. Screenshots received so far are saved in `evidence/`. Capture/upload the remaining run links and artifacts when ready.

## Scope

| Pool | Feature | Endpoint | Purpose |
|---|---|---|---|
| A | FR-05 Product listing/search | `GET /api/products` | Listing, search input, and SQL-like search behavior |
| B | FR-11 User order history | `GET /api/orders/my-orders` | Authentication and user-order ownership |
| C | FR-19 Admin user list | `GET /api/admin/users` | Admin authorization and sensitive-field exposure |

Excluded per the student's selection: FR-01, FR-02, FR-04, FR-08, FR-09, FR-10, FR-14, FR-15, and FR-18.

## Test design and manual results

| Feature | Designed | Student-authored | Pass | Fail | Blocked | N/A | Not run | AI audit incomplete |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| FR-05 | 35 | 5 | 31 | 3 | 0 | 0 | 1 | 11 |
| FR-11 | 35 | 5 | 31 | 0 | 3 | 1 | 0 | 7 |
| FR-19 | 35 | 5 | 28 | 1 | 5 | 0 | 1 | 9 |
| **Total** | **105** | **15** | **90** | **4** | **8** | **1** | **2** | **27** |

These are the manual outcomes entered in `Test_Cases_and_Summary.xlsx`. Newman assertions/request counts are a separate measurement and must not be presented as the manual case totals.

### Known findings

- FR-05 apostrophe search produced HTTP 500 with a SQLite error.
- FR-05 SQL-like search probes returned the full five-product catalog instead of a filtered result.
- FR-19 regular-user token was observed receiving HTTP 200 from the admin user-list endpoint. Preserve the actual response/header evidence and issue URL in the final version.

## Newman and CI

`EShop_HW06.postman_collection.json` contains 94 executable requests from the selected features; cases that were Blocked, N/A, or Not run in the workbook are excluded. `reports/newman-report.html` is a genuine Newman report from an earlier collection revision (94 requests, 281 assertions, 9 failed tests). It predates subsequent assertion changes; rerun Newman with the final collection and private environment before replacing this report for submission. The private environment must not be committed.

The branch-scoped workflows are `newman-ci-pass-23120102.yml` and `newman-ci-fail-23120102.yml`; the CI collection is `EShop_HW06_CI.postman_collection.json`. The pass run succeeded. The expected-failure probe produced an assertion failure because the SQL-like query returned all five products. The current report lists run links as pending because they have not been provided in the kit yet. The pass summary and failure log screenshots are under `evidence/`.

## Contents

- `Main_Report.md` and `Main_Report.pdf` - exported from the current report Markdown.
- `README.md` - scope, counts, evidence status, and submission checklist.
- `SUBMISSION_STATUS.md` - concise completed/pending checklist.
- `Test_Cases_and_Summary.xlsx` - 105 cases, audit decisions, manual results, and 15 student-authored rows.
- `EShop_HW06.postman_collection.json` - Newman collection for FR-05/11/19.
- `EShop_HW06_CI.postman_collection.json` - CI smoke and expected-failure collection.
- `EShop_HW06.postman_environment.json` - safe template; never publish live tokens.
- `run-newman.ps1` - local Newman runner.
- `reports/newman-report.html` - genuine, but superseded, Newman output; replace after final rerun.
- `CI_CD_Report.md` - pipeline configuration and current run evidence.
- `newman-ci-pass-23120102.yml`, `newman-ci-fail-23120102.yml` - student-specific workflows.
- `AI_Audit_Report.md`, `AI_Critique.md` and their PDFs - audit/critique materials for student review.
- `Bug_Report.md` - observed API findings and evidence placeholders.
- `Test_Generator_Pseudocode.md` and `evidence/Diagram.png` - generator pseudocode and student-drawn diagram.
- `Git_Commit_Log.txt` - commit-log artifact/template.
- `evidence/` - screenshots currently received.

## Final submission checklist

1. Review the 27 INCOMPLETE audit labels and ensure each case has a defensible label and reasoning.
2. Run the latest Newman collection with valid, private fixture values; save the current HTML report and execution summary.
3. Add the public repository URL, both GitHub Actions run URLs, and download/retain each run's HTML artifact. Capture any remaining screenshots (including the failing run summary page).
4. Add FR-19-002's exact user-token/response screenshot and the genuine GitHub issue URL, if the issue is filed.
5. Add the student's self-drawn generator diagram beside the pseudocode; confirm the diagram is included in the kit.
6. Complete the AI interaction log, review the 200-300 word critique, fill the self-assessment using actual work, and record real commit IDs.
7. Regenerate the report PDFs from the final Markdown, then create the final ZIP with the assignment's required filename format.

## Self-assessment

| Criterion | Maximum | Student assessment |
|---|---:|---:|
| API 1 full pipeline | 30 | 30 |
| API 2 full pipeline | 30 | 25 |
| API 3 full pipeline | 30 | 25 |
| Agent skill / test generator | 10 | 5 |
| **Total** | **100** | **85** |


