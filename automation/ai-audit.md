# AI Audit Report - working log

**AI tool:** OpenAI Codex (GPT-6)
**Dates covered:** 2026-11-16 to 2026-11-17 (Asia/Saigon)
**Student ID used in this draft:** 23120102 (from the existing HW03 submission folder; verify before submission)

This log records the prompts and outputs in this Codex conversation. The assistant used the HW04 PDF and the repository SRS as source material. The test suite uses mocked API responses, so its current reports are browser-level UI evidence, not evidence that the backend coupon/profile/product rules pass.

## Interaction 1 - requirement interpretation

**Time:** 2026-11-16 11:17 (Asia/Saigon; approximate conversation time)

**Prompt:** “Các FR ở HW2 là FR 04 09 15, b có thể giúp mình tạo các file spec test kèm data test không”

**Output summary:** Codex read the attached HW04 brief, mapped FR-04/09/15 to Pools A/B/C, extracted the three-feature, 12-case-per-feature, separate-data, three-assertion-pattern for each FR.

## Interaction 2 - implementation request

**Time:** 2026-11-16 11:19 (Asia/Saigon; approximate conversation time)

**Prompt:** “b có thể hoàn thành và mục ai-audit sẽ prompt theo mục 6 của b không”

**Output summary:** Codex inspected the EShop UI and SRS, created a Playwright project with separate JSON data and FR-04/09/15 specs, installed Playwright and Chromium/Firefox/WebKit, then executed an initial 114-run matrix (70 passed, 44 failed). Review found both SUT defects and automation issues. The corrected run produced nine HTML reports and a JSON summary: 114 runs, 79 passed, 35 failed. FR-09 had 36 UI passes against mocked responses; FR-04 had 18 failures; FR-15 had 17 failures.

### Interaction 3 - remaining submission items

**AI tool:** OpenAI Codex (GPT-6)  
**Date and time:** 2026-11-16 16:03 (Asia/Saigon)  
**Prompt:** “hãy kiểm tra requirements của lab và nêu ra các file mình còn thiếu trong repo”  
**Output summary:** Codex listed rerunning the final matrix, recording the video, checking required files, and publishing the GitHub repository. It noted that some HW03 working-tree changes were unrelated to HW04.

### Interaction 4 - video preparation and report review

**AI tool:** OpenAI Codex (GPT-6)  
**Date and time:** 2026-11-17 11:27–11:50 (Asia/Saigon)  
**Prompts:** “hãy viết script trình bày phần demo."  
**Output summary:** Codex extracted the video requirements, drafted a timed Vietnamese narration, verified the pasted file as a standalone Playwright FR-04 Chromium report (13 tests, 7 passed and 6 failed, with a run annotation and timestamp), identified the exact coupon discount assertion, and suggested displaying identity details in PowerShell.
