# HW04 Automation Testing Report

**Student:** Nguyễn Ngọc Minh Tuấn (`23120102`)  
**System under test:** EShop web application  
**Automation framework:** Playwright  
**Browsers:** Chromium, Firefox, WebKit  
**Selected features:** FR-04 Profile, FR-09 Coupons, FR-15 Product CRUD

## Executive summary

This suite automates 38 test cases across three web features. Each feature runs on Chromium, Firefox, and WebKit, producing nine HTML reports and 114 browser executions. The final run produced **78 passes and 36 failures**. Four frontend behavior candidates were recorded as GitHub Issues (#124–#127); the tests use intercepted API responses, so they do not establish backend behavior or persistence.

## Scope and test design

The features represent Pools A, B, and C as required by the assignment. Test inputs are stored separately in JSON files. Assertions cover visible content and state, form values, disabled/focused controls, arithmetic, and outgoing request payloads.

| Feature | Cases | Chromium | Firefox | WebKit |
|---|---:|---|---|---|
| FR-04 Profile | 13 | 7 passed / 6 failed | 7 passed / 6 failed | 7 passed / 6 failed |
| FR-09 Coupons | 12 | 12 passed / 0 failed | 12 passed / 0 failed | 12 passed / 0 failed |
| FR-15 Product CRUD | 13 | 7 passed / 6 failed | 7 passed / 6 failed | 7 passed / 6 failed |
| **Total** | **38** | **26 passed / 12 failed** | **26 passed / 12 failed** | **26 passed / 12 failed** |

**Overall:** 114 executions, 78 passed, 36 failed. Each report records `Run by: 23120102` and an ISO timestamp. The machine-readable summary is `matrix-results.json`; the nine reports are in `reports/`.

## Results and review findings

- **FR-04:** Across all three browsers, the form rejected valid phone examples beginning with `0` and submitted an invalid 10-digit number beginning with `1`.
- **FR-09:** All 36 browser executions passed against controlled API responses. These results cover frontend interaction and display behavior only.
- **FR-15:** The frontend submitted a 256-character name, zero/negative/empty prices, and a request when the category list was empty. The edit-isolation assertion also failed in all three browsers.

During review, the generated tests were refined to use exact coupon amount matching, reject an empty phone value, model the empty-category state directly, and use a value that can be entered in an HTML number field. The edit-isolation check was strengthened to assert that the edited product changes while the other product remains unchanged.

The four GitHub Issues below report frontend/mock-test candidates. They are not independent confirmation of backend defects; the test suite intercepts the API routes.

| GitHub issue | Observation | Repository evidence |
|---|---|---|
| [#124 FR-04 phone validation](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/124) | Valid and invalid phone formats appear inconsistently accepted | [Issue-page image](bugs/evidence/github-issue-124-fr04-phone-validation.png) |
| [#125 FR-15 name length](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/125) | A 256-character product name appears to be submitted | [Issue-page image](bugs/evidence/github-issue-125-fr15-name-length.png) |
| [#126 FR-15 price validation](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/126) | Zero, negative, and empty prices appear to reach the request | [Issue-page image](bugs/evidence/github-issue-126-fr15-price-validation.png) |
| [#127 FR-15 required category](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/issues/127) | Submission appears possible with an empty category list | [Issue-page image](bugs/evidence/github-issue-127-fr15-category-required.png) |

## AI-assisted work and appendices

AI was used to interpret the requirements, draft the Playwright tests and data, and review the generated assertions. Human review corrected the issues described above. The AI interaction record is in `ai-audit.md`; the critique of AI-generated work is in `ai-critique.md`. Their PDF versions are in `output/pdf/`.

The test suite intercepts API responses for repeatability and to avoid modifying the shared SQLite database. It verifies frontend behavior and requests, but does not verify live persistence, server-side coupon eligibility, token enforcement, or database constraints. The assignment's browser-automation task does not require a real-database run; claims in this report are limited to the tested frontend behavior.

## Demo, repository, and commit history

- **Unlisted demo video:** [https://youtu.be/GV_AVXcWjWs](https://youtu.be/GV_AVXcWjWs)
- **GitHub submission branch:** [hw04/23120102](https://github.com/SoftwareTesting-Group13/eshop-sut-homework/tree/hw04/23120102)
- **Test-script commit log:** `git-commit-log.txt` lists eight commits that change `.spec.js` files.
- **Self-assessment:** 90/100, as detailed in the README.
