const fs = require("fs");
const path = require("path");

const BASE_URL = "http://localhost:3000";
const TOTAL_USERS = 20;

async function seedUsers() {
  // Đảm bảo thư mục data/ tồn tại
  const dataDir = path.join(__dirname, "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Bắt đầu danh sách với 2 tài khoản mặc định trong database.js
  const loadRows = [
    "email,password",
    "test@eshop.com,Test1234!",
    "admin@eshop.com,Admin123!",
  ];

  const stressRows = [...loadRows];

  console.log(`Đang tạo ${TOTAL_USERS} tài khoản qua API /api/register...`);

  for (let i = 1; i <= TOTAL_USERS; i++) {
    const user = {
      name: `Perf User ${i}`,
      email: `user${i}@eshop.com`,
      password: `Password${i}!`,
    };

    try {
      const res = await fetch(`${BASE_URL}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user),
      });

      if (res.ok) {
        loadRows.push(`${user.email},${user.password}`);
        stressRows.push(`${user.email},${user.password}`);
      } else {
        console.error(`Lỗi tạo ${user.email}: HTTP ${res.status}`);
      }
    } catch (err) {
      console.error(`Không kết nối được server (${BASE_URL}):`, err.message);
      return;
    }
  }

  // Cố tình chèn 2 dòng SAI mật khẩu vào file CSV cho Stress/Spike để kích hoạt Lockout
  stressRows.push("user1@eshop.com,WrongPass123!");
  stressRows.push("user2@eshop.com,WrongPass123!");

  // Xuất 2 file CSV
  fs.writeFileSync(path.join(dataDir, "users_load.csv"), loadRows.join("\n"));
  fs.writeFileSync(path.join(dataDir, "users_stress.csv"), stressRows.join("\n"));

  console.log("Xong! Đã tạo 20 user và xuất 2 file:");
  console.log("- data/users_load.csv (22 tài khoản hợp lệ -> dùng cho Load Test)");
  console.log("- data/users_stress.csv (có 2 dòng sai mật khẩu -> dùng cho Stress & Spike Test)");
}

seedUsers();