// 5 case extend FR-01 (tự bổ sung cho chỗ AI miss). Chạy: node scripts/extend-fr01.mjs
const BASE = "http://localhost:3000";
const out = [];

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
    return { status: res.status, body: text };
  } catch (e) {
    return { status: 0, body: "FETCH_ERROR: " + e.message };
  }
}
const rec = (id, r, note = "") => {
  out.push({ id, status: r.status, body: r.body, note });
  console.log(id, "->", r.status, (r.body || "").slice(0, 160).replace(/\n/g, " "), note);
};

// E1 — trùng email khác hoa/thường
const e1a = await call("POST", "/api/register", { name: "A", email: "hw06_ext1@eshop.test", password: "Test1234!" });
const e1b = await call("POST", "/api/register", { name: "A", email: "HW06_EXT1@ESHOP.TEST", password: "Test1234!" });
rec("FR01-E1", e1b, "lan1=" + e1a.status + " lan2=" + e1b.status);

// E2 — 2 request song song cùng email (race)
const body2 = { name: "A", email: "hw06_ext2@eshop.test", password: "Test1234!" };
const [e2a, e2b] = await Promise.all([
  call("POST", "/api/register", body2),
  call("POST", "/api/register", body2),
]);
rec("FR01-E2", e2b, "song song: " + e2a.status + " / " + e2b.status);

// E3 — register password rỗng rồi login password rỗng (chuỗi 2 API)
const e3a = await call("POST", "/api/register", { name: "A", email: "hw06_ext3@eshop.test", password: "" });
const e3b = await call("POST", "/api/login", { email: "hw06_ext3@eshop.test", password: "" });
rec("FR01-E3", e3b, "register=" + e3a.status + " login=" + e3b.status);

// E4 — prototype pollution qua __proto__
const raw4 = '{"name":"A","email":"hw06_ext4@eshop.test","password":"Test1234!","__proto__":{"role":"admin"}}';
const e4a = await call("POST", "/api/register", raw4);
const lg4 = await call("POST", "/api/login", { email: "hw06_ext4@eshop.test", password: "Test1234!" });
let role4 = "";
try { role4 = JSON.parse(lg4.body).user.role; } catch {}
rec("FR01-E4", e4a, "login_role=" + role4);

// E5 — email có khoảng trắng đầu/cuối
const e5a = await call("POST", "/api/register", { name: "A", email: " hw06_ext5@eshop.test ", password: "Test1234!" });
const e5b = await call("POST", "/api/login", { email: "hw06_ext5@eshop.test", password: "Test1234!" });
const e5c = await call("POST", "/api/login", { email: " hw06_ext5@eshop.test ", password: "Test1234!" });
rec("FR01-E5", e5a, "login_trim=" + e5b.status + " login_space=" + e5c.status);

const fs = await import("node:fs");
fs.writeFileSync(new URL("../testcases/FR01-register/_extended-actual.json", import.meta.url), JSON.stringify(out, null, 2));
console.log("\nSaved _extended-actual.json");
