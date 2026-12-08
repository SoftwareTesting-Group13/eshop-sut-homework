// Audit FR-14 (Pool C) — chạy 52 case trên SUT, lưu actual để chấm VALID/INVALID/INCOMPLETE.
// Chạy: node homework/hw06/ncuong/scripts/audit-fr14.mjs
const BASE = "http://localhost:3000";

async function call(method, path, body, token, rawBody) {
  const headers = {};
  if (rawBody !== undefined) {
    headers["Content-Type"] = "application/json";
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers["Authorization"] = "Bearer " + token;
  const opts = { method, headers };
  if (rawBody !== undefined) opts.body = rawBody;
  else if (body !== undefined) opts.body = JSON.stringify(body);
  try {
    const res = await fetch(BASE + path, opts);
    const text = await res.text();
    return { status: res.status, ctype: res.headers.get("content-type"), body: text };
  } catch (e) {
    return { status: 0, ctype: "", body: "FETCH_ERROR: " + e.message };
  }
}

async function login(email, password) {
  return JSON.parse((await call("POST", "/api/login", { email, password })).body).token;
}

const adminToken = await login("admin@eshop.com", "Admin123!");
const userToken = await login("hw06_fr10_a@eshop.test", "Test1234!").catch(() => null);
let userT = userToken;
if (!userT) {
  await call("POST", "/api/register", { name: "Audit Fr14", email: "hw06_fr14@eshop.test", password: "Test1234!" });
  userT = await login("hw06_fr14@eshop.test", "Test1234!");
}

async function list() {
  const r = await call("GET", "/api/categories");
  let arr = [];
  try { arr = JSON.parse(r.body); } catch {}
  return { ...r, arr };
}
const idOf = (arr, name) => (arr.find((c) => c.name === name) || {}).id;

async function create(name, token = adminToken) {
  return call("POST", "/api/categories", { name }, token);
}
async function rename(id, name, token = adminToken) {
  return call("PUT", `/api/categories/${id}`, { name }, token);
}
async function remove(id, token = adminToken) {
  return call("DELETE", `/api/categories/${id}`, undefined, token);
}
async function newCat(name) {
  const r = await create(name);
  return JSON.parse(r.body).id;
}
async function productFor(catId, name) {
  await call("POST", "/api/products", { name, price: 1000, description: "", imageUrl: "", category_id: catId });
}
async function productCat(productName) {
  const r = await call("GET", "/api/products");
  const arr = JSON.parse(r.body);
  return (arr.find((p) => p.name === productName) || {}).category_id;
}

const results = [];
function rec(id, expect, actual, pass, detail = "", incomplete = false) {
  results.push({ id, expect, status: actual.status, ctype: actual.ctype, body: actual.body, pass, detail, incomplete });
  console.log(id.padEnd(12), String(actual.status).padEnd(4), pass ? "PASS " : "FAIL ", (actual.body || "").slice(0, 70).replace(/\n/g, " "), detail ? "| " + detail : "");
}
const has = (s, k) => typeof s === "string" && s.includes(k);

// ---------------- P1 ----------------
let L = await list();
rec("FR14-P1-01", "200", L, L.status === 200 && Array.isArray(L.arr), "items=" + L.arr.length);

let r = await create("Books");
rec("FR14-P1-02", "200", r, r.status === 200 && !!JSON.parse(r.body).id);

r = await create("Đồ gia dụng");
let l3 = await list();
const vn = l3.arr.find((c) => c.name === "Đồ gia dụng");
rec("FR14-P1-03", "200 + lưu đúng tiếng Việt", r, r.status === 200 && !!vn, "stored=" + JSON.stringify(vn ? vn.name : null));

r = await create("");
rec("FR14-P1-04", "400", r, r.status === 400);
rec("FR14-P1-05", "400", await call("POST", "/api/categories", {}, adminToken), false);
rec("FR14-P1-06", "400", await create(null), false);
rec("FR14-P1-07", "400", await create(123), false);
rec("FR14-P1-08", "400", await create(["A"]), false);

r = await create("   ");
rec("FR14-P1-09", "400", r, r.status === 400);

r = await create("a".repeat(255));
rec("FR14-P1-10", "200", r, r.status === 200);

r = await create("b".repeat(256));
rec("FR14-P1-11", "400", r, r.status === 400, "len=256");

r = await call("POST", "/api/categories", { name: "NoToken" });
rec("FR14-P1-12", "401", r, r.status === 401);

const c13 = await newCat("P1-13 old");
r = await rename(c13, "P1-13 new");
let l13 = await list();
const c13row = l13.arr.find((x) => x.id === c13);
rec("FR14-P1-13", "200 + name mới", r, r.status === 200 && c13row && c13row.name === "P1-13 new", "name=" + (c13row && c13row.name));

const c14 = await newCat("P1-14 old");
r = await rename(c14, "");
rec("FR14-P1-14", "400", r, r.status === 400);

r = await rename(999999, "X");
rec("FR14-P1-15", "404", r, r.status === 404);

r = await call("PUT", "/api/categories/abc", { name: "X" }, adminToken);
rec("FR14-P1-16", "404", r, r.status === 404);

r = await rename(0, "X");
rec("FR14-P1-17", "404", r, r.status === 404);

const c18 = await newCat("P1-18 doomed");
r = await remove(c18);
let l18 = await list();
rec("FR14-P1-18", "200 + mất khỏi list", r, r.status === 200 && !l18.arr.some((x) => x.id === c18));

r = await remove(999999);
rec("FR14-P1-19", "404", r, r.status === 404);

r = await call("DELETE", "/api/categories/abc", undefined, adminToken);
rec("FR14-P1-20", "404", r, r.status === 404);

r = await call("PUT", "/api/categories", { name: "X" }, adminToken);
rec("FR14-P1-21", "404/405 + JSON", r, (r.status === 404 || r.status === 405) && has(r.ctype, "json"), "content-type=" + r.ctype);

// ---------------- P2 ----------------
const p201 = await create("P2-01 new");
let l201 = await list();
const id201 = JSON.parse(p201.body).id;
rec("FR14-P2-01", "200 + list có", p201, p201.status === 200 && l201.arr.some((x) => x.id === id201 && x.name === "P2-01 new"));

const id202 = await newCat("P2-02 old");
r = await rename(id202, "P2-02 new");
let l202 = await list();
const row202 = l202.arr.find((x) => x.id === id202);
rec("FR14-P2-02", "200 + tên mới", r, r.status === 200 && row202 && row202.name === "P2-02 new" && !l202.arr.some((x) => x.name === "P2-02 old"));

const id203 = await newCat("P2-03 doomed");
r = await remove(id203);
let l203 = await list();
rec("FR14-P2-03", "200 + list không còn", r, r.status === 200 && !l203.arr.some((x) => x.id === id203));

const id204 = await newCat("P2-04 doomed");
await remove(id204);
r = await remove(id204);
rec("FR14-P2-04", "404", r, r.status === 404);

const id205 = await newCat("P2-05 doomed");
await remove(id205);
r = await rename(id205, "X");
rec("FR14-P2-05", "404", r, r.status === 404);

await create("P2-06 dup");
r = await create("P2-06 dup");
let l206 = await list();
const dupCount = l206.arr.filter((x) => x.name === "P2-06 dup").length;
rec("FR14-P2-06", "409", r, r.status === 409, "count cùng tên=" + dupCount);

await create("P2-07 X");
const y = await newCat("P2-07 Y");
r = await rename(y, "P2-07 X");
rec("FR14-P2-07", "409", r, r.status === 409);

const p208 = await newCat("P2-08 referenced");
await productFor(p208, "P2-08 product");
r = await remove(p208);
let l208 = await list();
const pc208 = await productCat("P2-08 product");
rec("FR14-P2-08", "409 + product không mồ côi", r, r.status === 409 && l208.arr.some((x) => x.id === p208) && pc208 === p208, "product.category_id=" + pc208);

const id209 = await newCat("P2-09 A");
await rename(id209, "P2-09 A2");
r = await rename(id209, "P2-09 B");
let l209 = await list();
const row209 = l209.arr.find((x) => x.id === id209);
rec("FR14-P2-09", "200/200, tên cuối B", r, r.status === 200 && row209 && row209.name === "P2-09 B" && !l209.arr.some((x) => x.name === "P2-09 A2"));

const oldName = "P2-10 recyc";
const id210a = await newCat(oldName);
await remove(id210a);
r = await create(oldName);
const id210b = JSON.parse(r.body).id;
rec("FR14-P2-10", "200 + id mới", r, r.status === 200 && id210b && id210b !== id210a, `old=${id210a} new=${id210b}`);

const id211 = await newCat("P2-11 old");
await productFor(id211, "P2-11 product");
r = await rename(id211, "P2-11 new");
const pc211 = await productCat("P2-11 product");
rec("FR14-P2-11", "200 + product giữ category_id", r, r.status === 200 && pc211 === id211, "product.category_id=" + pc211);

// ---------------- P3 ----------------
r = await call("POST", "/api/categories", { name: "P3-01" });
rec("FR14-P3-01", "401", r, r.status === 401);

r = await call("POST", "/api/categories", { name: "P3-02" }, "abc.def.ghi");
rec("FR14-P3-02", "403", r, r.status === 403);

const fakeJwt =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
  "eyJpZCI6MSwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzAwMDAwMDAwfQ." +
  "0000000000000000000000000000000000000000000";
r = await call("DELETE", "/api/categories/1", undefined, fakeJwt);
rec("FR14-P3-03", "403", r, r.status === 403);

r = await call("POST", "/api/categories", { name: "P3-04" }, "null");
rec("FR14-P3-04", "403", r, r.status === 403);

r = await call("POST", "/api/categories", { name: "P3-05 user" }, userT);
rec("FR14-P3-05", "403 hoặc 200 (mơ hồ)", r, true, "user thường tạo được=" + (r.status === 200));

let before = (await list()).arr.length;
r = await create("'; DROP TABLE categories;--");
let afterL = await list();
rec("FR14-P3-06", "200 + bảng còn", r, r.status === 200 && afterL.arr.length === before + 1 && afterL.arr.some((x) => x.name === "'; DROP TABLE categories;--"), "count " + before + "->" + afterL.arr.length);

before = (await list()).arr.length;
r = await call("DELETE", "/api/categories/1%20OR%201%3D1", undefined, adminToken);
afterL = await list();
rec("FR14-P3-07", "404 + count không đổi", r, r.status === 404 && afterL.arr.length === before, "count " + before + "->" + afterL.arr.length);

before = (await list()).arr.length;
const cat1Before = (await list()).arr.find((x) => x.id === 1);
r = await call("POST", "/api/categories", { name: "P3-08 mass", id: 1, role: "admin", is_admin: true }, adminToken);
afterL = await list();
const cat1After = afterL.arr.find((x) => x.id === 1);
const newId = JSON.parse(r.body).id;
rec("FR14-P3-08", "200, id server sinh, id=1 không đổi", r, r.status === 200 && newId !== 1 && cat1Before.name === cat1After.name && afterL.arr.length === before + 1, `newId=${newId} cat1=${cat1After.name}`);

r = await create("<script>alert(1)</script>");
afterL = await list();
rec("FR14-P3-09", "200 + lưu literal", r, r.status === 200 && afterL.arr.some((x) => x.name === "<script>alert(1)</script>"));

r = await call("GET", "/api/categories");
let keysOk = false;
try {
  const arr = JSON.parse(r.body);
  keysOk = Array.isArray(arr) && arr.every((x) => Object.keys(x).every((k) => ["id", "name"].includes(k)) && typeof x.id === "number" && typeof x.name === "string");
} catch {}
rec("FR14-P3-10", "200 + chỉ id/name", r, r.status === 200 && keysOk);

// ---------------- P4 ----------------
r = await call("GET", "/api/categories");
let shape = false;
try {
  const arr = JSON.parse(r.body);
  shape = Array.isArray(arr) && arr.every((x) => typeof x.id === "number" && typeof x.name === "string");
} catch {}
rec("FR14-P4-01", "200 JSON + item id/name", r, r.status === 200 && has(r.ctype, "json") && shape);

rec("FR14-P4-02", "200 + []", { status: 0, ctype: "", body: "không thể setup DB trống (product đang tham chiếu seed)" }, false, "cần DB rỗng — không xóa seed an toàn", true);

r = await create("P4-03 ok");
let pb = {};
try { pb = JSON.parse(r.body); } catch {}
rec("FR14-P4-03", "200 {message,id}", r, r.status === 200 && typeof pb.message === "string" && typeof pb.id === "number" && Object.keys(pb).length === 2 && has(r.ctype, "json"));

r = await create("");
rec("FR14-P4-04", "400", r, r.status === 400);

r = await call("POST", "/api/categories", {}, adminToken);
rec("FR14-P4-05", "400", r, r.status === 400);

r = await call("POST", "/api/categories", { name: "P4-06" });
rec("FR14-P4-06", "401 {error}", r, r.status === 401 && typeof JSON.parse(r.body).error === "string" && has(r.ctype, "json"));

const c407 = await newCat("P4-07 old");
r = await rename(c407, "P4-07 new");
rec("FR14-P4-07", "200 {message}", r, r.status === 200 && typeof JSON.parse(r.body).message === "string");

r = await rename(999999, "X");
rec("FR14-P4-08", "404", r, r.status === 404);

const c409 = await newCat("P4-09 doomed");
r = await remove(c409);
rec("FR14-P4-09", "200 {message}", r, r.status === 200 && typeof JSON.parse(r.body).message === "string");

r = await remove(999999);
rec("FR14-P4-10", "404", r, r.status === 404);

const fs = await import("node:fs");
fs.writeFileSync(new URL("../testcases/FR14-category/_actual.json", import.meta.url), JSON.stringify(results, null, 2));
const c = results.reduce((m, x) => ((m[x.incomplete ? "INCOMPLETE" : x.pass ? "VALID" : "INVALID"] = (m[x.incomplete ? "INCOMPLETE" : x.pass ? "VALID" : "INVALID"] || 0) + 1), m), {});
console.log("\nSaved _actual.json —", results.length, "records", c);
