# HW06 — CI/CD Report (dự thảo, chưa có runs)

> File workflow: `.github/workflows/hw06-api-tests.yml`
> Chạy Newman trên GitHub Actions (ubuntu-latest, Node 20): checkout → cài backend deps → `node backend/server.js` nền + chờ `curl /api/categories` → `newman run collection.json + environment.local.json + register-data.csv` → upload `newman-report.html`.

## Cấu hình pipeline

- Trigger: `push` khi đụng `homework/hw06/**` hoặc workflow, + `workflow_dispatch`.
- Backend: `npm --prefix backend install`, start nền, poll tối đa ~60s.
- Newman: `npx newman + newman-reporter-htmlextra`, reporters `cli,htmlextra`, export cùng path local.
- Artifact: `hw06-newman-report` (file `newman-report.html`).

## Run xanh (pass)

- Commit: `7089ec9` docs(hw06): add excel test cases, ci workflow and final report (collection gốc, 250/250 pass local).
- Kết quả: job `newman` ✅ success, assertions failed 0.
- Link: https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48092292817
- Screenshot: `evidence/cicd-pass.png`

## Run đỏ demo (fail cố ý, đã revert)

- Commit: `2bf93b3` ci(hw06): red demo with one failing assertion (sửa `C1-list` `status(200)` → `status(201)`).
- Kết quả: job `newman` ❌ failure, 1 assertion failed đúng như dự kiến.
- Link: https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48092462339
- Screenshot: `evidence/cicd-fail.png`
- Revert: `5ec961b` Revert "ci(hw06): red demo ..." → run xanh lại https://github.com/SoftwareTesting-Group13/eshop-sut-homework/actions/runs/48092606060 ✅

## Cách tạo 2 runs (copy-paste)

```bash
# 1. Push workflow (lần đầu trigger xanh)
git add .github/workflows/hw06-api-tests.yml homework/hw06/ncuong/reports/cicd-report.md
git commit -m "ci(hw06): run newman in actions"
git push origin ncuong
# mở Actions, chờ ✅, lưu link + chụp cicd-pass.png

# 2. Đỏ cố ý (sửa 1 dòng test rồi revert)
# ... sửa collection.json: to.have.status(200) -> to.have.status(201) ở 1 request ...
git commit -am "ci(hw06): red demo with one failing assertion"
git push origin ncuong
# mở Actions, chờ ❌, lưu link + chụp cicd-fail.png
git revert HEAD --no-edit && git push origin ncuong
```
