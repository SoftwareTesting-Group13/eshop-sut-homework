# CI/CD Report

## Pipeline configuration

The student's branch-specific workflows are `.github/workflows/newman-ci-pass-23120102.yml` and `.github/workflows/newman-ci-fail-23120102.yml`; the test collection is `HW06/EShop_HW06_CI.postman_collection.json`. They ran on branch `ci/newman-evidence`, separately from another group member's pull-request check. Each workflow starts the backend in GitHub Actions and runs Newman against `http://127.0.0.1:3000`.

- **Repository:** https://github.com/SoftwareTesting-Group13/eshop-sut-homework
- **Branch:** `ci/newman-evidence`
- **Commit shown for the passing run:** `0eff74a`
- **Trigger:** push to the evidence branch
- **Runtime:** Node.js 20. GitHub displayed a deprecation warning for the Actions Node 20 runtime; the pass workflow still completed successfully.
- **Student ID header:** collection pre-request script supplies `X-Student-Id` from GitHub Actions secret `STUDENT_ID`.
- **Backend:** workflow starts `node backend/server.js`; the runner uses seeded backend data.
- **Artifact:** both workflows configure Newman HTML artifact upload. Direct run and artifact URLs still need to be added.

## Run evidence

| Run | Observed result | Screenshot currently in `HW06/evidence/` | Run URL / artifact |
|---|---|---|---|
| Passing smoke suite | Success; summary shows one uploaded artifact | `CI_Pass.png` | Add actual GitHub Actions run URL and artifact link |
| Expected FR-05 SQL-like failure | Failed at the intended assertion because the query returned all five products | `CI_Fail.png` shows the workflow failure and assertion log | Add actual GitHub Actions run URL and artifact link |

The pass and failure are separate workflows. The failure screenshot is the job log; capture a run-summary screenshot with the workflow name, status, and artifact count if the assignment requires a summary image.

## Before final submission

1. Add both actual run URLs and links to downloaded HTML artifacts.
2. Capture the failing run summary page if it is not already included.
3. Verify each run's SHA, branch, workflow, and artifact name against GitHub.
