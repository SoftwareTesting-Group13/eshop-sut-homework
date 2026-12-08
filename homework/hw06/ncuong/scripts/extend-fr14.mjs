// Extend FR-14 — 5 case AI bỏ sót (concurrency, type coercion, token revoke, orphan read-back, routing).
// Chạy: node homework/hw06/ncuong/scripts/extend-fr14.mjs
const BASE = "http://localhost:3000";

async function call(method, path, body, token, raw) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = "Bearer " + token;
  const opts = { method, headers };
  if (body !== undefined) opts.body = typeof body === "string" ? body : JSON.stringify(body);
  try {
    const res = await fetch(BASE + path, opts);
    return { status: res.status, ctype: res.headers.get("content-type"), body: await res.text() };
  } catch (e) {
    return { status: 0, ctype: "", body: "FETCH_ERROR: " + e.message };
  }
}
const login = async (email, pw) =>
  JSON.parse((await call("POST", "/api/login", { email, password: pw })).body).token;

const admin = await login("admin@eshop.com", "Admin123!");
const out = [];
function rec(id, tech, input, expect, actual, miss, verdict) {
  out.push({ id, tech, input, expect, status: actual.status, ctype: actual.ctype, body: actual.body, miss, verdict });
  console.log(id.padEnd(10), String(actual.status).padEnd(4), verdict.padEnd(4), (actual.body || "").slice(0, 80).replace(/\n/g, " "));
}

// E1 — race tạo trùng tên
const raceName = "E1-race-" + Date.now();
const [r1, r2] = await Promise.all([
  call("POST", "/api/categories", { name: raceName }, admin),
  call("POST", "/api/categories", { name: raceName }, admin),
]);
const list1 = JSON.parse((await call("GET", "/api/categories")).body);
const dup = list1.filter((x) => x.name === raceName).length;
const e1pass = [r1.status, r2.status].sort().join("/") === "200/409" || dup === 1;
rec("FR14-E1", "Race condition (2 POST trùng tên song song)", "2 POST cùng name cùng lúc",
  "1 request 200 + 1 request 409 (chỉ 1 dòng)", { status: r1.status * 1000 + r2.status, ctype: "", body: `${r1.status} ${r1.body} | ${r2.status} ${r2.body} | count=${dup}` },
  "AI chỉ tạo trùng tuần tự (P2-06), không thử song song.", e1pass ? "PASS" : "BUG");

// E2 — type coercion path id
const c2 = JSON.parse((await call("POST", "/api/categories", { name: "E2-coerce-" + Date.now() }, admin)).body);
const id2 = c2.id;
const rE2 = await call("PUT", `/api/categories/0${id2}`, { name: "E2-hacked" }, admin);
const after2 = JSON.parse((await call("GET", "/api/categories")).body).find((x) => x.id === id2);
rec("FR14-E2", "Type coercion của path id", `PUT id='0${id2}' thay vì '${id2}'`, "404 (id phải khớp tuyệt đối)",
  rE2, "AI chỉ thử id chữ/số/0 (P1-16/17), không thử tiền tố 0.",
  rE2.status === 404 ? "PASS" : "BUG");
out[out.length - 1].detail = `name sau PUT=${after2 && after2.name}`;

// E3 — token user đã bị xóa
await call("POST", "/api/register", { name: "E3 Temp", email: "fr14e3@eshop.test", password: "Test1234!" });
const t3 = await login("fr14e3@eshop.test", "Test1234!");
const me3 = JSON.parse((await call("GET", "/api/users/me", undefined, t3)).body);
await call("DELETE", `/api/admin/users/${me3.id}`, undefined, admin);
const rE3 = await call("POST", "/api/categories", { name: "E3-after-delete" }, t3);
rec("FR14-E3", "Vòng đời token (revoke)", "Admin xóa user, dùng token cũ POST category", "401/403 — token phải vô hiệu",
  rE3, "AI chỉ test thiếu/sai token (P3-01→04), không test token của user đã xóa.", rE3.status === 401 || rE3.status === 403 ? "PASS" : "BUG");

// E4 — orphan read-back
const c4 = JSON.parse((await call("POST", "/api/categories", { name: "E4-ref-" + Date.now() }, admin)).body);
await call("POST", "/api/products", { name: "E4-prod-" + Date.now(), price: 1000, description: "", imageUrl: "", category_id: c4.id });
const prods = JSON.parse((await call("GET", "/api/products")).body);
const p4 = prods.find((p) => p.category_id === c4.id);
const del4 = await call("DELETE", `/api/categories/${c4.id}`, undefined, admin);
const prodAfter = JSON.parse((await call("GET", `/api/products/${p4.id}`)).body);
const catGone = !JSON.parse((await call("GET", "/api/categories")).body).some((x) => x.id === c4.id);
const orphan = catGone && prodAfter && prodAfter.category_id === c4.id;
rec("FR14-E4", "FK orphan read-back", "Tạo cat→product→xóa cat→GET lại product", "409 khi xóa, product không mồ côi",
  { status: del4.status, ctype: del4.ctype, body: `${del4.body} || product sau xóa=${JSON.stringify(prodAfter).slice(0, 80)}` },
  "AI chỉ check status xóa (P2-08), không GET lại product để chứng minh mồ côi.", orphan ? "BUG" : "PASS");
out[out.length - 1].detail = `catGone=${catGone} orphan=${orphan}`;

// E5 — sai method/route
const rE5 = await call("POST", `/api/categories/${id2}`, { name: "X" }, admin);
rec("FR14-E5", "Sai HTTP method/route", "POST /api/categories/:id thay vì PUT", "404/405 JSON",
  rE5, "AI chỉ test đúng method, không test routing sai (P1-21 chỉ thử thiếu id).", (rE5.status === 404 || rE5.status === 405) && (rE5.ctype || "").includes("json") ? "PASS" : "BUG");

const fs = await import("node:fs");
fs.writeFileSync(new URL("../testcases/FR14-category/_extended-actual.json", import.meta.url), JSON.stringify(out, null, 2));
console.log("\nSaved _extended-actual.json —", out.length, "records");
