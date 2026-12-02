#!/bin/bash
# Teardown HW05 tooling + test artefacts (chạy sau khi nộp bài xong).
# 1. Dừng backend HW05:        ./teardown.sh [--keep-db]
# 2. Gỡ JMeter + JDK:          ./teardown.sh --uninstall-tools
set -u
cd "$(dirname "$0")/../.."  # repo root
if [ "${1:-}" = "--uninstall-tools" ]; then
  brew uninstall jmeter 2>/dev/null || echo "(jmeter chưa cài / đã gỡ)"
  # openjdk@21 là dependency brew tự kéo về cho jmeter; gỡ luôn cho sạch
  # (bỏ qua nếu bạn còn dùng cho việc khác):
  brew uninstall openjdk@21 2>/dev/null || echo "(giữ lại openjdk@21)"
  echo "--- kiểm tra ---"
  which jmeter 2>&1 || echo "OK: jmeter đã sạch"
  exit 0
fi
pkill -f "node.*backend/server.js" 2>/dev/null && echo "backend đã dừng" || echo "(backend không chạy)"
if [ "${1:-}" != "--keep-db" ]; then
  cp backend/database.hw05.backup.sqlite backend/database.sqlite
  echo "DB đã restore từ backup HW05"
fi
echo "Xong. Muốn gỡ tool: bash homework/hw05/ncuong/scripts/teardown.sh --uninstall-tools"
