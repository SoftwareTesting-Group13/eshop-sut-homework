#!/bin/bash
# Seed HW06: tạo user, login lấy token, tạo 1 order pending, liệt kê categories.
# Chạy từ root repo: ./homework/hw06/ncuong/scripts/seed-hw06.sh
set -u
BASE=http://localhost:3000
curl -s -X POST $BASE/api/register -H 'Content-Type: application/json' \
  -d '{"name":"HW06 User","email":"hw06@eshop.test","password":"Test1234!"}'; echo
echo "--- login user:"
curl -s -X POST $BASE/api/login -H 'Content-Type: application/json' \
  -d '{"email":"hw06@eshop.test","password":"Test1234!"}' | head -c 200; echo
echo "--- categories:"
curl -s $BASE/api/categories | head -c 200; echo
