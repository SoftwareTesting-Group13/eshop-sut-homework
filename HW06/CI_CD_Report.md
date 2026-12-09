# CI/CD Report

## Pipeline configuration

The student's two branch-scoped workflows are `newman-ci-pass-23120102.yml` and `newman-ci-fail-23120102.yml`; the CI collection is `EShop_HW06_CI.postman_collection.json`. They ran on branch `ci/newman-evidence`, separate from another group member's pull-request check. Each workflow starts the backend in GitHub Actions and runs Newman against `http://127.0.0.1:3000`; it does not connect to the student's local computer.

- **Repository:** [Add public GitHub URL]
- **Branch:** `ci/newman-evidence`
- **Commit shown for pass run:** `0eff74a`
- **Workflows:** `.github/workflows/newman-ci-pass-23120102.yml`, `.github/workflows/newman-ci-fail-23120102.yml`
- **Trigger:** push to the evidence branch
- **Runtime:** Node.js 20; GitHub displayed a deprecation warning for the Node 20 Actions runtime, but the passing run completed successfully.
- **Student ID header:** collection pre-request script supplies `X-Student-Id` from GitHub Actions secret `STUDENT_ID`.
- **Backend:** workflow starts `node backend/server.js`; the runner uses seeded backend data.
- **Artifact:** Newman HTML report is configured to upload from each run; download links have not yet been added here.

## Run evidence

| Run | Actual result | Evidence currently available | Run URL / artifact |
|---|---|---|---|
| Passing smoke suite | Success; pass-run summary displayed one artifact | `evidence/CI_23120102_Pass_Summary.png` | [Add GitHub Actions run URL and artifact link] |
| Expected FR-05 SQL-like failure | Failed at the intended assertion: SQL-like search returned all five products | `evidence/CI_23120102_FR05_Failure_Log.png` shows job log/assertion | [Add GitHub Actions run URL and artifact link] |

The failure log screenshot shows the actual request, HTTP 200, JSON array, and failed assertion. Capture the failing run summary page with workflow name/status/artifact count and attach it as well. The known failure is intentional evidence of the observed product-search behavior; it is not evidence that the passing smoke workflow failed.

## Before final submission

1. Add the public repository URL and both run URLs.
2. Download and retain the HTML artifact from each run.
3. Add the failure-summary screenshot if not already present.
4. Verify the run SHA, branch, workflow names, and artifact filenames against GitHub before submitting.
