// 5 case extend FR-10 (tự bổ sung chỗ AI miss). Chạy: node scripts/extend-fr10.mjs
const BASE = "http://localhost:3000";
const out = [];

async function call(method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = "Bearer " + token;
  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(BASE + path, opts);
  const text = await res.text();
  return { status: res.status, ctype: res.headers.get("content-type"), body: text };
}

async function login(email, password) {
  return JSON.parse((await call("POST", "/api/login", { email, password })).body).token;
}
const adminToken = await login("admin@eshop.com", "Admin123!");
const tokenA = await login("hw06_fr10_a@eshop.test", "Test1234!");
const tokenB = await login("hw06_fr10_b@eshop.test", "Test1234!");
const meB = JSON.parse((await call("GET", "/api/users/me", undefined, tokenB)).body);

async function newOrder(token, note) {
  const r = await call("POST", "/api/checkout", { total_amount: 100000, shipping_address: "ext " + note }, token);
  return JSON.parse(r.body).orderId;
}
async function drive(id, chain) {
  for (const s of chain) await call("PUT", `/api/admin/orders/${id}/status`, { status: s }, adminToken);
}
const rec = (id, r, note = "") => {
  out.push({ id, status: r.status, ctype: r.ctype, body: r.body, note });
  console.log(id, "->", r.status, (r.body || "").slice(0, 120).replace(/\n/g, " "), note ? "| " + note : "");
};

// E1 — 2 request cancel song song trên cùng 1 đơn pending
const e1 = await newOrder(tokenA, "race");
const [r1, r2] = await Promise.all([
  call("PUT", `/api/orders/${e1}/cancel`, undefined, tokenA),
  call("PUT", `/api/orders/${e1}/cancel`, undefined, tokenA),
]);
rec("FR10-E1", { status: `${r1.status}/${r2.status}`, ctype: r1.ctype, body: r1.body + " | " + r2.body }, "id=" + e1);

// E2 — id có số 0 đứng đầu (ép kiểu của SQLite với cột INTEGER)
const e2 = await newOrder(tokenA, "leading-zero");
const r2b = await call("PUT", `/api/orders/0${e2}/cancel`, undefined, tokenA);
rec("FR10-E2", r2b, "id thật=" + e2 + " gọi id=0" + e2);

// E3 — token của user đã bị xóa vẫn hủy được đơn (JWT không revoke)
const orphan = await newOrder(tokenB, "orphan");
await call("DELETE", `/api/admin/users/${meB.id}`, undefined, adminToken);
const r3 = await call("PUT", `/api/orders/${orphan}/cancel`, undefined, tokenB);
rec("FR10-E3", r3, `user B id=${meB.id} đã bị xóa, order=${orphan}`);

// E4 — admin đẩy đơn canceled sang confirmed (hồi sinh trạng thái)
const e4 = await newOrder(tokenA, "resurrect");
await drive(e4, ["confirmed", "canceled"]);
const r4 = await call("PUT", `/api/admin/orders/${e4}/status`, { status: "confirmed" }, adminToken);
const after4 = await call("GET", `/api/orders/${e4}`);
let st4 = "";
try { st4 = JSON.parse(after4.body).status; } catch {}
rec("FR10-E4", r4, "id=" + e4 + " status sau=" + st4);

// E5 — sai method (POST thay vì PUT)
const e5 = await newOrder(tokenA, "method");
const r5 = await call("POST", `/api/orders/${e5}/cancel`, undefined, tokenA);
rec("FR10-E5", r5, "id=" + e5 + " method=POST");

const fs = await import("node:fs");
fs.writeFileSync(new URL("../testcases/FR10-cancel/_extended-actual.json", import.meta.url), JSON.stringify(out, null, 2));
console.log("\nSaved _extended-actual.json");
