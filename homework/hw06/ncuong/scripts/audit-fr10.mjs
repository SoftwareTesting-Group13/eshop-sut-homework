// Audit FR-10 (Pool B) — chạy 40 case trên SUT, lưu actual để chấm VALID/INVALID/INCOMPLETE.
// Chạy: node homework/hw06/ncuong/scripts/audit-fr10.mjs
const BASE = "http://localhost:3000";
const OUT = new URL("../testcases/FR10-cancel/_actual.json", import.meta.url);

async function call(method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = "Bearer " + token;
  const opts = { method, headers };
  if (body !== undefined)
    opts.body = typeof body === "string" ? body : JSON.stringify(body);
  try {
    const res = await fetch(BASE + path, opts);
    const text = await res.text();
    return { status: res.status, ctype: res.headers.get("content-type"), body: text };
  } catch (e) {
    return { status: 0, ctype: "", body: "FETCH_ERROR: " + e.message };
  }
}

async function login(email, password) {
  const r = await call("POST", "/api/login", { email, password });
  const j = JSON.parse(r.body);
  return j.token;
}

const adminToken = await login("admin@eshop.com", "Admin123!");
const tokenA = await login("hw06_fr10_a@eshop.test", "Test1234!");
const tokenB = await login("hw06_fr10_b@eshop.test", "Test1234!");
const idB = JSON.parse((await call("GET", "/api/users/me", undefined, tokenB)).body).id;

async function newOrder(token, note = "audit") {
  const r = await call("POST", "/api/checkout", {
    total_amount: 100000,
    shipping_address: "123 Le Loi, Q1 (" + note + ")",
  }, token);
  return JSON.parse(r.body).orderId;
}

const CHAIN = {
  pending: [],
  confirmed: ["confirmed"],
  shipping: ["confirmed", "shipping"],
  delivered: ["confirmed", "shipping", "delivered"],
  canceled: ["confirmed", "canceled"],
};

async function orderIn(state, token = tokenA) {
  const id = await newOrder(token, state);
  for (const s of CHAIN[state]) {
    const r = await call("PUT", `/api/admin/orders/${id}/status`, { status: s }, adminToken);
    if (r.status !== 200) throw new Error(`drive ${id}->${s}: ${r.status} ${r.body}`);
  }
  return id;
}

const results = [];
function rec(id, expect, steps, actual, detail = "") {
  results.push({ id, expect, steps, status: actual.status, ctype: actual.ctype, body: actual.body, detail });
  console.log(id.padEnd(12), String(actual.status).padEnd(4), (actual.body || "").slice(0, 90).replace(/\n/g, " "), detail ? "| " + detail : "");
}

// ---------------- P1 ----------------
let o = await orderIn("pending");
rec("FR10-P1-01", 200, "cancel đơn pending", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

rec("FR10-P1-02", 404, "id 999999", await call("PUT", "/api/orders/999999/cancel", undefined, tokenA));
rec("FR10-P1-03", 404, "id 0", await call("PUT", "/api/orders/0/cancel", undefined, tokenA));
rec("FR10-P1-04", 404, "id -1", await call("PUT", "/api/orders/-1/cancel", undefined, tokenA));
rec("FR10-P1-05", 404, "id abc", await call("PUT", "/api/orders/abc/cancel", undefined, tokenA));
rec("FR10-P1-06", 404, "id 1.5", await call("PUT", "/api/orders/1.5/cancel", undefined, tokenA));
rec("FR10-P1-07", 404, "id 99999999999999999999", await call("PUT", "/api/orders/99999999999999999999/cancel", undefined, tokenA));
rec("FR10-P1-08", 404, "id SQLi", await call("PUT", "/api/orders/1%20OR%201%3D1/cancel", undefined, tokenA));
rec("FR10-P1-09", 404, "id ' 1 '", await call("PUT", "/api/orders/%201%20/cancel", undefined, tokenA));

o = await orderIn("pending");
rec("FR10-P1-10", 401, "không header", await call("PUT", `/api/orders/${o}/cancel`), "id=" + o);
rec("FR10-P1-11", 403, "Bearer abc.def.ghi", await call("PUT", `/api/orders/${o}/cancel`, undefined, "abc.def.ghi"));

o = await orderIn("pending");
const extra = await call("PUT", `/api/orders/${o}/cancel`, { status: "delivered" }, tokenA);
const after = await call("GET", `/api/orders/${o}`);
let st = "";
try { st = JSON.parse(after.body).status; } catch {}
rec("FR10-P1-12", 200, "body thừa", extra, "id=" + o + " status_sau=" + st);

// ---------------- P2 ----------------
o = await orderIn("pending");
rec("FR10-P2-01", 200, "pending", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("confirmed");
rec("FR10-P2-02", 200, "confirmed", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("shipping");
rec("FR10-P2-03", 400, "shipping", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("delivered");
rec("FR10-P2-04", 400, "delivered", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("canceled");
rec("FR10-P2-05", 400, "canceled", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("pending");
const d1 = await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA);
const d2 = await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA);
rec("FR10-P2-06", "200 rồi 400", "double cancel", d2, `lần1=${d1.status} lần2=${d2.status} id=${o}`);

o = await orderIn("pending");
await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA);
const readBack = await call("GET", `/api/orders/${o}`);
let st2 = "";
try { st2 = JSON.parse(readBack.body).status; } catch {}
rec("FR10-P2-07", 200, "cancel rồi GET", readBack, "status_sau=" + st2 + " id=" + o);

o = await orderIn("confirmed");
const c1 = await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA);
const c2 = await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA);
rec("FR10-P2-08", "200 rồi 400", "confirmed double cancel", c2, `lần1=${c1.status} lần2=${c2.status} id=${o}`);

o = await orderIn("canceled");
rec("FR10-P2-09", 400, "canceled -> admin shipping", await call("PUT", `/api/admin/orders/${o}/status`, { status: "shipping" }, adminToken), "id=" + o);

o = await orderIn("canceled");
rec("FR10-P2-10", 400, "canceled -> admin delivered (thiếu precondition admin token)", await call("PUT", `/api/admin/orders/${o}/status`, { status: "delivered" }, adminToken), "id=" + o);

// ---------------- P3 ----------------
o = await orderIn("pending");
rec("FR10-P3-01", 401, "no token", await call("PUT", `/api/orders/${o}/cancel`), "id=" + o);
rec("FR10-P3-02", 403, "bad token", await call("PUT", `/api/orders/${o}/cancel`, undefined, "abc.def.ghi"));

// JWT tự chế, ký sai secret
const fakeJwt =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
  "eyJpZCI6MSwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzAwMDAwMDAwfQ." +
  "0000000000000000000000000000000000000000000";
rec("FR10-P3-03", 403, "jwt tự chế", await call("PUT", `/api/orders/${o}/cancel`, undefined, fakeJwt));

const oB = await orderIn("pending", tokenB);
rec("FR10-P3-04", 404, "B hủy đơn A", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenB), "id=" + o);
rec("FR10-P3-05", 404, "A hủy đơn B", await call("PUT", `/api/orders/${oB}/cancel`, undefined, tokenA), "id=" + oB);
rec("FR10-P3-06", 404, "admin hủy đơn A", await call("PUT", `/api/orders/${o}/cancel`, undefined, adminToken), "id=" + o);
rec("FR10-P3-07", 404, "SQLi path", await call("PUT", "/api/orders/1%20OR%201%3D1/cancel", undefined, tokenA));

const enumStatuses = [];
for (let i = 1; i <= 5; i++) {
  const r = await call("PUT", `/api/orders/${i}/cancel`, undefined, tokenB);
  enumStatuses.push(r.status);
}
rec("FR10-P3-08", "404 tất cả", "enumerate 1..5", { status: enumStatuses.join("/"), ctype: "", body: "" }, "statuses=" + enumStatuses.join(","));

const detail = await call("GET", `/api/orders/${o}`);
rec("FR10-P3-09", 401, "GET detail không token", detail, "id=" + o);

o = await orderIn("pending");
const mass = await call("PUT", `/api/orders/${o}/cancel`, { user_id: idB, status: "canceled" }, tokenA);
const massRead = await call("GET", `/api/orders/${o}`);
let massJson = {};
try { massJson = JSON.parse(massRead.body); } catch {}
rec("FR10-P3-10", 200, "mass assignment body", mass, `id=${o} owner=${massJson.user_id} (A=${JSON.parse((await call("GET", "/api/users/me", undefined, tokenA)).body).id}) status=${massJson.status}`);

// ---------------- P4 ----------------
o = await orderIn("pending");
rec("FR10-P4-01", 200, "success ctype", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("pending");
rec("FR10-P4-02", 200, "success keys", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("pending");
rec("FR10-P4-03", 200, "message text", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

o = await orderIn("delivered");
rec("FR10-P4-04", 400, "error 400", await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA), "id=" + o);

rec("FR10-P4-05", 404, "error 404", await call("PUT", "/api/orders/999999/cancel", undefined, tokenA));

const e401 = await call("PUT", "/api/orders/1/cancel");
const e403 = await call("PUT", "/api/orders/1/cancel", undefined, "abc.def.ghi");
rec("FR10-P4-06", "401/403", "auth errors", { status: `${e401.status}/${e403.status}`, ctype: e401.ctype + " | " + e403.ctype, body: e401.body + " | " + e403.body });

o = await orderIn("delivered");
const err400 = await call("PUT", `/api/orders/${o}/cancel`, undefined, tokenA);
const err404 = await call("PUT", "/api/orders/999999/cancel", undefined, tokenA);
rec("FR10-P4-07", "4xx", "ctype của lỗi", { status: `${err400.status}/${err404.status}/${e401.status}/${e403.status}`, ctype: [err400.ctype, err404.ctype, e401.ctype, e403.ctype].join(" | "), body: "" });

const own404 = await call("PUT", `/api/orders/${oB}/cancel`, undefined, tokenA);
rec("FR10-P4-08", 404, "404 nhất quán", own404, "id_nguoi_khac=" + oB);

const fs = await import("node:fs");
fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
console.log("\nSaved _actual.json —", results.length, "records");
