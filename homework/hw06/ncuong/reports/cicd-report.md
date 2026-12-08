# HW06 — CI/CD Report (dự thảo, chưa có runs)

> File workflow: `.github/workflows/hw06-api-tests.yml`
> Chạy Newman trên GitHub Actions (ubuntu-latest, Node 20): checkout → cài backend deps → `node backend/server.js` nền + chờ `curl /api/categories` → `newman run collection.json + environment.local.json + register-data.csv` → upload `newman-report.html`.

## Cấu hình pipeline

- Trigger: `push` khi đụng `homework/hw06/**` hoặc workflow, + `workflow_dispatch`.
- Backend: `npm --prefix backend install`, start nền, poll tối đa ~60s.
- Newman: `npx newman + newman-reporter-htmlextra`, reporters `cli,htmlextra`, export cùng path local.
- Artifact: `hw06-newman-report` (file `newman-report.html`).

## Run xanh (TODO — cần push)

- Commit: `docs(hw06): ...` (collection hiện tại, 250/250 pass local).
- Kỳ vọng: job `newman` ✅, assertions failed 0.
- Link: _(dán Actions run URL sau khi push)_
- Screenshot: `evidence/cicd-pass.png` (chưa chụp)

## Run đỏ demo (TODO — cần push rồi revert)

- Đổi cố ý 1 assertion (ví dụ B8 test `200` → `201`) trong `postman/collection.json`, commit `ci(hw06): red demo (intentional fail)` → job ❌ 1 failed.
- Link: _(dán Actions run URL sau khi push)_
- Screenshot: `evidence/cicd-fail.png` (chưa chụp)
- Revert ngay sau khi có link + ảnh.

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
