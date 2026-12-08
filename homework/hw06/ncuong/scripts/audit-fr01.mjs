// Chạy toàn bộ 38 case FR-01 register trên SUT, in actual để audit.
// Dùng: node homework/hw06/ncuong/scripts/audit-fr01.mjs
const BASE = "http://localhost:3000";
const results = [];
let adminToken = "";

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
    return {
      status: res.status,
      ctype: res.headers.get("content-type"),
      body: text,
    };
  } catch (e) {
    return { status: 0, ctype: "", body: "FETCH_ERROR: " + e.message };
  }
}

function rec(id, label, r, note) {
  results.push({
    id,
    label,
    status: r.status,
    ctype: r.ctype,
    body: r.body,
    note: note || "",
  });
  console.log(
    id.padEnd(12),
    String(r.status).padEnd(5),
    (r.body || "").slice(0, 150).replace(/\n/g, " "),
    note ? "| " + note : "",
  );
}

const base = (email, extra = {}) => ({
  name: "Nguyen Van A",
  email,
  password: "Test1234!",
  ...extra,
});

// ---------- admin token ----------
const lg = await call("POST", "/api/login", {
  email: "admin@eshop.com",
  password: "Admin123!",
});
try {
  adminToken = JSON.parse(lg.body).token;
} catch {}
console.log("admin login:", lg.status, adminToken ? "token OK" : "NO TOKEN");

// ---------- P1 partition ----------
rec("FR01-P1-01", "valid", await call("POST", "/api/register", base("hw06_p1_01@eshop.test")));
rec("FR01-P1-02", "name rong", await call("POST", "/api/register", base("hw06_p1_02@eshop.test", { name: "" })));
rec("FR01-P1-03", "name space", await call("POST", "/api/register", base("hw06_p1_03@eshop.test", { name: "   " })));
rec("FR01-P1-04", "name 256", await call("POST", "/api/register", base("hw06_p1_04@eshop.test", { name: "a".repeat(256) })));
rec("FR01-P1-05", "email no @", await call("POST", "/api/register", base("plainaddress")));
rec("FR01-P1-06", "email a@", await call("POST", "/api/register", base("a@")));
rec("FR01-P1-07", "email space", await call("POST", "/api/register", base("a b@x.com")));
rec("FR01-P1-08", "email 255", await call("POST", "/api/register", base("a".repeat(249) + "@x.com")));
rec("FR01-P1-09", "pass rong", await call("POST", "/api/register", base("hw06_p1_09@eshop.test", { password: "" })));
rec("FR01-P1-10", "pass 1", await call("POST", "/api/register", base("hw06_p1_10@eshop.test", { password: "1" })));
rec("FR01-P1-11", "pass space", await call("POST", "/api/register", base("hw06_p1_11@eshop.test", { password: "   " })));
rec("FR01-P1-12", "thieu pass", await call("POST", "/api/register", { name: "A", email: "hw06_p1_12@eshop.test" }));
rec("FR01-P1-13", "thieu name", await call("POST", "/api/register", { email: "hw06_p1_13@eshop.test", password: "Test1234!" }));
rec("FR01-P1-14", "email array", await call("POST", "/api/register", base("x", { email: [] })));
rec("FR01-P1-15", "name number", await call("POST", "/api/register", base("hw06_p1_15@eshop.test", { name: 123 })));

// ---------- P2 state ----------
const p2 = base("hw06_p2@eshop.test");
rec("FR01-P2-01", "lan 1", await call("POST", "/api/register", p2));
rec("FR01-P2-02", "lan 2 cung body", await call("POST", "/api/register", p2));
rec("FR01-P2-03", "lan 2 khac info", await call("POST", "/api/register", { name: "Tran Thi B", email: "hw06_p2@eshop.test", password: "Other9999!" }));
const p2b = base("hw06_p2_04@eshop.test");
const p2b1 = await call("POST", "/api/register", p2b);
const p2b2 = await call("POST", "/api/register", p2b);
rec("FR01-P2-04", "gui lap 2 lan", p2b2, "lan1=" + p2b1.status + " lan2=" + p2b2.status);
const p2c = base("hw06_p2_05@eshop.test");
const p2c1 = await call("POST", "/api/register", p2c);
let id2c = 0;
try { id2c = JSON.parse(p2c1.body).id; } catch {}
const del = await call("DELETE", "/api/admin/users/" + id2c, undefined, adminToken);
const p2c2 = await call("POST", "/api/register", p2c);
rec("FR01-P2-05", "dang ky lai sau khi xoa", p2c2, "id=" + id2c + " delete=" + del.status);

// ---------- P3 security ----------
rec("FR01-P3-01", "SQLi email", await call("POST", "/api/register", base("' OR '1'='1")));
rec("FR01-P3-02", "SQLi name", await call("POST", "/api/register", base("hw06_p3_02@eshop.test", { name: "'; DROP TABLE users;--" })));
rec("FR01-P3-03", "XSS name", await call("POST", "/api/register", base("hw06_p3_03@eshop.test", { name: "<script>alert(1)</script>" })));
rec("FR01-P3-04", "mass role", await call("POST", "/api/register", base("hw06_p3_04@eshop.test", { role: "admin" })));
const lg4 = await call("POST", "/api/login", { email: "hw06_p3_04@eshop.test", password: "Test1234!" });
let role4 = "";
try { role4 = JSON.parse(lg4.body).user.role; } catch {}
rec("FR01-P3-04b", "role sau login", lg4, "role=" + role4);
rec("FR01-P3-05", "mass is_admin", await call("POST", "/api/register", base("hw06_p3_05@eshop.test", { is_admin: true })));
rec("FR01-P3-06", "takeover email", await call("POST", "/api/register", { name: "Ke Tan Cong", email: "hw06_p3_04@eshop.test", password: "Hacked123!" }));
rec("FR01-P3-07", "email object", await call("POST", "/api/register", base("", { email: { $gt: "" } })));
rec("FR01-P3-08", "enumeration", await call("POST", "/api/register", { name: "Ke Tan Cong", email: "hw06_p3_04@eshop.test", password: "Hacked123!" }));
rec("FR01-P3-09", "null byte", await call("POST", "/api/register", base("hw06_p3_09@eshop.test", { name: "A\u0000B" })));
rec("FR01-P3-10", "email $ne", await call("POST", "/api/register", base("", { email: { $ne: null } })));
const alive = await call("GET", "/api/products");
rec("FR01-P3-check", "bang users con?", alive, "products sau SQLi name=" + alive.status);

// ---------- P4 schema ----------
const p4a = await call("POST", "/api/register", base("hw06_p4_01@eshop.test"));
rec("FR01-P4-01", "status+ctype", p4a, "ctype=" + p4a.ctype);
rec("FR01-P4-02", "body schema", await call("POST", "/api/register", base("hw06_p4_02@eshop.test")));
rec("FR01-P4-03", "message text", await call("POST", "/api/register", base("hw06_p4_03@eshop.test")));
const p4d = await call("POST", "/api/register", base("hw06_p4_04@eshop.test"));
let id4 = 0;
try { id4 = JSON.parse(p4d.body).id; } catch {}
const users = await call("GET", "/api/admin/users", undefined, adminToken);
let found4 = false;
try { found4 = JSON.parse(users.body).some((u) => u.id === id4); } catch {}
rec("FR01-P4-04", "id semantics", p4d, "id=" + id4 + " found=" + found4);
rec("FR01-P4-05", "error schema", await call("POST", "/api/register", base("hw06_p4_05@eshop.test", { name: "" })));
rec("FR01-P4-06", "duplicate status", await call("POST", "/api/register", base("hw06_p4_01@eshop.test")));
rec("FR01-P4-07", "malformed json", await call("POST", "/api/register", '{"name": "A", '));
const p4h1 = await call("POST", "/api/register", base("hw06_p4_08@eshop.test", { name: "" }));
const p4h2 = await call("POST", "/api/register", base("hw06_p4_09@eshop.test", { password: "" }));
rec("FR01-P4-08", "consistency", p4h2, "name-rong=" + p4h1.status + " pass-rong=" + p4h2.status);

// ---------- dump ----------
const fs = await import("node:fs");
fs.writeFileSync(
  new URL("../testcases/FR01-register/_actual.json", import.meta.url),
  JSON.stringify(results, null, 2),
);
console.log("\nSaved _actual.json —", results.length, "records");
