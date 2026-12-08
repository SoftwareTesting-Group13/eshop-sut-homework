# Hướng dẫn Chạy Data-Driven Testing (Postman Collection Runner & Newman `-d`)

Bộ kiểm thử hướng dữ liệu (Data-Driven Testing — DDT) bổ trợ cho `FR-15 (POST /api/products)` giúp kiểm chứng nhanh **8 giá trị biên & kiểu dữ liệu cho `price` và `category_id`** chỉ với 1 request mẫu duy nhất mà không làm thay đổi số lượng 138 requests của Collection chính `EShop_HW06_23120273.postman_collection.json`.

## 1. Các tệp cấu thành
- **Dữ liệu CSV (8 dòng BVA):** `api_testing/postman/fr15_price_bva_data.csv`
  - Gồm 3 dòng hợp lệ (`expected_status = 200`: `price = 1`, `100000`, `999999999999999`) và 5 dòng không hợp lệ (`expected_status = 400`: `price = 0`, `-1`, `"abc"`, `null`, và `category_id = 99999`).
- **Collection Data-Driven riêng:** `api_testing/postman/FR15_Price_BVA_DataDriven.postman_collection.json`
  - Tự động gắn `X-Student-Id: 23120273`, đăng nhập Admin (`admin@eshop.com`), đối chiếu `expected_status` theo từng dòng CSV, và tự động gọi `DELETE /api/products/:id` dọn sạch mọi sản phẩm tạm (`id > 5`, tuyệt đối không đụng 5 sản phẩm seed `id = 1..5`).

## 2. Cách 1 — Chạy bằng Postman GUI (Collection Runner)
1. Mở **Postman** → Import 2 tệp:
   - `api_testing/postman/FR15_Price_BVA_DataDriven.postman_collection.json`
   - `api_testing/postman/EShop_Local.postman_environment.json` (chọn làm Active Environment).
2. Nhấp chuột phải vào Collection **`FR-15 Price BVA Data-Driven Runner (HW06 - 23120273)`** → chọn **Run collection**.
3. Tại mục **Data** bên phải, nhấn **Select File** → chọn `api_testing/postman/fr15_price_bva_data.csv` (Postman tự nhận `Data File Type: text/csv`, `Iterations: 8`).
4. Nhấn **Preview** để xác nhận đủ 8 dòng (`BVA-01` → `BVA-08`) → nhấn **Run FR-15 Price BVA Data-Driven Runner**.
5. Kỳ vọng trên SUT hiện tại: **3/8 iterations PASS** (`BVA-01`..`BVA-03`) và **5/8 iterations FAIL** (`BVA-04`..`BVA-08`, vì SUT trả `200 OK` thay vì `400 Bad Request`).

## 3. Cách 2 — Chạy bằng Newman CLI (`-d` Iteration Data)
Đảm bảo backend đang chạy tại `http://localhost:3000` (`cd backend && node server.js`), sau đó chạy từ thư mục gốc workspace:

```bash
api_testing\node_modules\.bin\newman.cmd run api_testing/postman/FR15_Price_BVA_DataDriven.postman_collection.json \
  -e api_testing/postman/EShop_Local.postman_environment.json \
  -d api_testing/postman/fr15_price_bva_data.csv \
  -r cli,htmlextra \
  --reporter-htmlextra-export api_testing/reports/FR15_DataDriven_BVA_report.html
```
