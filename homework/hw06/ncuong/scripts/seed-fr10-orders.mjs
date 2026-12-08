// Seed dữ liệu cho Pool B (FR-10 cancel): tạo order ở đủ 5 trạng thái cho user A,
// 1 order của user B (test IDOR), và in ra id để dùng cho test case.
// Chạy: node homework/hw06/ncuong/scripts/seed-fr10-orders.mjs
const BASE = "http://localhost:3000";

async function call(method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = "Bearer " + token;
  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(BASE + path, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}

async function ensureUser(name, email, password) {
  await call("POST", "/api/register", { name, email, password });
  const lg = await call("POST", "/api/login", { email, password });
  if (lg.status !== 200 || !lg.json?.token) {
    throw new Error(`login ${email} that bai: ${lg.status} ${lg.text}`);
  }
  return lg.json.token;
}

const A = { name: "HW06 User A", email: "hw06_fr10_a@eshop.test", password: "Test1234!" };
const B = { name: "HW06 User B", email: "hw06_fr10_b@eshop.test", password: "Test1234!" };

const tokenA = await ensureUser(A.name, A.email, A.password);
const tokenB = await ensureUser(B.name, B.email, B.password);

const admin = await call("POST", "/api/login", { email: "admin@eshop.com", password: "Admin123!" });
if (admin.status !== 200) throw new Error("admin login that bai");
const adminToken = admin.json.token;

async function newOrder(token, note) {
  const r = await call("POST", "/api/checkout", {
    total_amount: 100000,
    shipping_address: "123 Le Loi, Q1, HCM (" + note + ")",
  }, token);
  if (r.status !== 200) throw new Error("checkout that bai: " + r.text);
  return r.json.orderId;
}

async function drive(id, chain) {
  for (const s of chain) {
    const r = await call("PUT", "/api/admin/orders/" + id + "/status", { status: s }, adminToken);
    if (r.status !== 200) throw new Error(`set ${id} -> ${s} that bai: ${r.status} ${r.text}`);
  }
}

const orders = {};

orders.pending = await newOrder(tokenA, "pending");

orders.confirmed = await newOrder(tokenA, "confirmed");
await drive(orders.confirmed, ["confirmed"]);

orders.shipping = await newOrder(tokenA, "shipping");
await drive(orders.shipping, ["confirmed", "shipping"]);

orders.delivered = await newOrder(tokenA, "delivered");
await drive(orders.delivered, ["confirmed", "shipping", "delivered"]);

orders.canceled = await newOrder(tokenA, "canceled");
await drive(orders.canceled, ["confirmed", "canceled"]);

orders.otherUser = await newOrder(tokenB, "user B");

const out = {
  createdAt: new Date().toISOString(),
  userA: { email: A.email, password: A.password, token: tokenA },
  userB: { email: B.email, password: B.password, token: tokenB },
  adminToken,
  orders,
};

const fs = await import("node:fs");
fs.writeFileSync(
  new URL("../testcases/FR10-cancel/_seed.json", import.meta.url),
  JSON.stringify(out, null, 2),
);

console.log("orders:", orders);
console.log("\nLuu: testcases/FR10-cancel/_seed.json");
