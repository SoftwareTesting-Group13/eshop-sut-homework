# HW06 - API Testing Report

**Student ID:** 23120102  
**Student name:** Nguyễn Ngọc Minh Tuấn  
**Public GitHub repository:** https://github.com/SoftwareTesting-Group13/eshop-sut-homework/tree/ci/newman-evidence  
**SUT:** EShop API, `http://localhost:3000`  
**Selected APIs:** FR-05, FR-11, FR-19

## Executive summary

This submission covers one API from each required pool: FR-05 product search, FR-11 order history, and FR-19 admin user listing. The workbook contains 35 designed cases per API (105 total), including **15 student-authored cases: five for each API**. Manual results recorded in the workbook are 90 Pass, 4 Fail, 8 Blocked, 1 N/A, and 2 Not run. Newman automation covers 94 executable requests, excluding cases that could not be run or were not applicable.

The tested behavior revealed three findings: apostrophe search caused an HTTP 500/SQLite error; SQL-like search returned the entire product catalog; and a regular-user token was accepted by the admin user-list endpoint. The Newman HTML currently in the kit is genuine but predates the latest collection assertion changes. The final run and missing evidence links/screenshots must be refreshed before the submission can be called rubric-complete.

## 1. Scope and selection

| Pool | Feature | Endpoint | Selection rationale |
|---|---|---|---|
| A | FR-05 Product listing and search | `GET /api/products`, optional `search` | Read-only route with meaningful search-input coverage. |
| B | FR-11 User order history | `GET /api/orders/my-orders` | Read-only route for authentication and ownership/isolation checks. |
| C | FR-19 Admin user management | `GET /api/admin/users` | Read-only route for role authorization and privacy checks. |

Excluded features per the student's selection: FR-01, FR-02, FR-04, FR-08, FR-09, FR-10, FR-14, FR-15, and FR-18.

## 2. Test design, AI audit, and student-authored cases

The Excel workbook contains 35 test cases for each selected feature. It records 30 AI-draft cases and five `Student-Authored` cases per feature, for 15 student-authored cases total. Each student-authored case is identified in the workbook's source column.

| Feature | Designed | Student-authored | VALID | INVALID | INCOMPLETE |
|---|---:|---:|---:|---:|---:|
| FR-05 | 35 | 5 | 24 | 0 | 11 |
| FR-11 | 35 | 5 | 28 | 0 | 7 |
| FR-19 | 35 | 5 | 26 | 0 | 9 |
| **Total** | **105** | **15** | **78** | **0** | **27** |

The student-authored count meets the stated minimum of five cases per API. The 27 `INCOMPLETE` AI-audit labels still need review; do not describe all AI cases as fully audited until those decisions are completed. The workbook is the source of record for case-level labels, reasoning, and execution observations.

## 3. Manual execution results

The following are manual outcomes currently recorded in `Test_Cases_and_Summary.xlsx`:

| Feature | Pass | Fail | Blocked | N/A | Not run |
|---|---:|---:|---:|---:|---:|
| FR-05 | 31 | 3 | 0 | 0 | 1 |
| FR-11 | 31 | 0 | 3 | 1 | 0 |
| FR-19 | 28 | 1 | 5 | 0 | 1 |
| **Total** | **90** | **4** | **8** | **1** | **2** |

These case outcome totals are not the same metric as Postman assertion counts or Newman request counts.

## 4. SUT, specification, and baseline

Base URL: `http://localhost:3000`. Endpoint requirements are based on the repository's `api_specification.md` and the assignment brief. Where the specification does not define an exact status code or response schema, workbook expectations distinguish observed behavior from contractual requirements.

| Check | Observed baseline |
|---|---|
| `GET /api/products` | HTTP 200; JSON array of five products. |
| Search for `iphone` | HTTP 200; matching iPhone product returned. |
| `GET /api/orders/my-orders` without token | HTTP 401. |
| Authenticated user order history | HTTP 200; results depend on the authenticated user's orders. |
| `GET /api/admin/users` without token | HTTP 401. |
| Admin user list | HTTP 200; records returned without a `password` field. |

## 5. Automation and tools

The Postman collection `EShop_HW06.postman_collection.json` has 94 executable requests. The local Newman runner is `run-newman.ps1`; the safe environment template is `EShop_HW06.postman_environment.json`. Live tokens and fixture IDs belong only in a local, untracked environment file.

A previous Newman run produced `reports/newman-report.html` with 94 requests, 281 assertions, and 9 failed tests. This report predates the latest assertion adjustments for FR11-031 and FR19-009. A fresh Newman run using the final collection and valid fixtures is required before this report's automation section is final. Postman Web Runner figures (281 assertions, 266 passed, 15 failed) are separate from Newman and should not be represented as a CLI run.

Postman features used: collection-level request organization, environment variables, bearer-token authorization, request headers (including `X-Student-Id`), request bodies/query parameters, and test scripts/assertions. Confirm this list against actual use before final submission.

## 6. Findings

1. **FR-05 apostrophe search:** the query returned HTTP 500 and a SQLite error page. Record the exact request/response screenshot and issue URL.
2. **FR-05 SQL-like search:** SQL-like inputs returned the full five-product catalog. This is an observed filter-bypass/security finding; preserve the actual probe and response evidence.
3. **FR-19 regular-user access:** a regular-user token received HTTP 200 from `GET /api/admin/users`. Preserve the request authorization details and response screenshot, and link a genuine issue if filed.

These are observed test findings. Final issue URLs and evidence attachments should be added only when they exist.

## 7. CI/CD evidence

The student's branch-scoped GitHub Actions workflows ran on `ci/newman-evidence`. The pass workflow completed successfully; a separate expected-failure workflow failed at the FR-05 SQL-like assertion because the response contained all five products. Current screenshots are stored in `evidence/`. The run URLs and downloaded HTML artifacts are not yet listed in `CI_CD_Report.md`; add those before submission. The unrelated shared-repository PR check owned by another student is not this student's evidence.

## 8. AI test-generator artifact

`Test_Generator_Pseudocode.md` describes the generator. The student-drawn diagram is included at `evidence/Diagram.png`; verify that the included image is the final version.

## 9. AI audit, critique, and interaction log

`AI_Audit_Report.md` and `AI_Critique.md` are supporting materials. Review them against the actual workbook and execution evidence. Complete the interaction log and ensure the critique meets the required 200-300 word range. Export both final Markdown documents to PDF after review.

## 10. Git history and self-assessment

Add the public repository URL and real commit IDs. Complete the self-assessment table in `README.md` based on the rubric and evidence. Do not award points for unfinished evidence or audit work.

## Submission readiness

The three APIs, 105 case rows, 15 student-authored cases, manual results, and two student-specific CI demonstrations are recorded. Remaining work is to complete 27 audit labels, rerun Newman against the final collection, add run/issue/repository links and missing evidence, include the student-drawn diagram, finish the interaction log/self-assessment, and regenerate final PDFs/ZIP. Until those are complete, this is a review-ready package, not a claim that every rubric item is finished.


