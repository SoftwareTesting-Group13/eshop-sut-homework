#!/bin/bash
# Chạy Newman local + xuất HTML. Yêu cầu: backend đang chạy ở localhost:3000.
# Dùng npx để khỏi cài global: npx newman ...
set -eu
cd "$(dirname "$0")/../../../.."
npx --yes --package newman --package newman-reporter-htmlextra newman run homework/hw06/ncuong/postman/collection.json \
  -e homework/hw06/ncuong/postman/environment.local.json \
  -d homework/hw06/ncuong/postman/register-data.csv \
  -r cli,htmlextra --reporter-htmlextra-export homework/hw06/ncuong/postman/newman-report.html
