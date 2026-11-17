# HW04 bug candidates and GitHub issue log

Four candidate issues were created on GitHub after the Playwright mock-API run. They report frontend observations, not confirmed backend defects. The images in `evidence/` document the issue pages; keep a separate screenshot of the SUT reproduction attached to each issue when available.

| GitHub issue | Candidate | Issue-page evidence |
|---|---|---|
| [#124 FR-04 phone validation](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/124) | Valid and invalid phone formats appear inconsistently accepted | [Issue-page screenshot](evidence/github-issue-124-fr04-phone-validation.png) |
| [#125 FR-15 name length](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/125) | A 256-character name appears to be submitted | [Issue-page screenshot](evidence/github-issue-125-fr15-name-length.png) |
| [#126 FR-15 price validation](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/126) | Zero, negative, and empty prices appear to reach the request | [Issue-page screenshot](evidence/github-issue-126-fr15-price-validation.png) |
| [#127 FR-15 category required](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/127) | Submission appears possible with an empty category list | [Issue-page screenshot](evidence/github-issue-127-fr15-category-required.png) |

## Remaining candidate

The FR15-13 edit-isolation failure remains a local test candidate. No issue-page screenshot for it was provided, so this log does not mark it as filed.


## Scope and confirmation status

All four issues above originate from Playwright tests that intercept API responses. The current matrix has 78 passed and 36 failed executions; a failed mocked assertion alone does not confirm a product defect.

## Issue-page screenshots

### #124 — FR-04 phone validation

![GitHub issue #124 page](evidence/github-issue-124-fr04-phone-validation.png)

### #125 — FR-15 name length

![GitHub issue #125 page](evidence/github-issue-125-fr15-name-length.png)

### #126 — FR-15 price validation

![GitHub issue #126 page](evidence/github-issue-126-fr15-price-validation.png)

### #127 — FR-15 required category

![GitHub issue #127 page](evidence/github-issue-127-fr15-category-required.png)
