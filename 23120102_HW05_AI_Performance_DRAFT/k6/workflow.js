import http from 'k6/http';
import { check, sleep } from 'k6';

const lines = open('../data/users.csv').trim().split(/\r?\n/);
const headers = lines[0].split(',');
const rows = lines.slice(1).map((line) => Object.fromEntries(line.split(',').map((v, i) => [headers[i], v])));
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export function runWorkflow() {
  // One order per VU: the demo backend has no clear-cart endpoint and stores its cart in memory.
  if (__ITER > 0) { sleep(86400); return; }
  const user = rows[(__VU - 1) % rows.length];
  const jsonHeaders = { headers: { 'Content-Type': 'application/json', Accept: 'application/json' } };

  const login = http.post(`${BASE_URL}/api/login`, JSON.stringify({ email: user.email, password: user.password }), jsonHeaders);
  check(login, { 'login status is 200': (r) => r.status === 200 });
  let token = '';
  try { token = login.json('token') || ''; } catch (_) { /* keep empty token so downstream auth failures remain visible */ }
  const auth = { headers: { ...jsonHeaders.headers, Authorization: `Bearer ${token}` } };
  sleep(1);

  const listing = http.get(`${BASE_URL}/api/products?search=${encodeURIComponent(user.searchTerm)}`);
  check(listing, { 'product listing status is 200': (r) => r.status === 200 });
  sleep(1);

  const detail = http.get(`${BASE_URL}/api/products/${user.productId}`);
  check(detail, { 'product detail status is 200': (r) => r.status === 200 });
  let product = {};
  try { product = detail.json(); } catch (_) { /* check below captures invalid body/data */ }
  check(product, { 'product detail matches requested id': (p) => String(p.id) === String(user.productId), 'product has a numeric price': (p) => Number.isFinite(Number(p.price)) });
  sleep(1);

  const add = http.post(`${BASE_URL}/api/cart`, JSON.stringify({ id: Number(user.productId), name: product.name, price: Number(product.price), quantity: Number(user.quantity) }), auth);
  check(add, { 'add-to-cart status is 200': (r) => r.status === 200 });
  sleep(1);

  const checkout = http.post(`${BASE_URL}/api/checkout`, JSON.stringify({ total_amount: Number(product.price) * Number(user.quantity), shipping_address: user.shippingAddress }), auth);
  check(checkout, { 'checkout status is 200': (r) => r.status === 200, 'checkout returns order id': (r) => { try { return Boolean(r.json('orderId')); } catch (_) { return false; } } });
}

function value(data, metric, key) {
  return data.metrics?.[metric]?.values?.[key] ?? '';
}

export function reportRows(data) {
  return [
    ['http_reqs', value(data, 'http_reqs', 'count'), value(data, 'http_reqs', 'rate')],
    ['http_req_duration_ms', value(data, 'http_req_duration', 'avg'), value(data, 'http_req_duration', 'p(95)')],
    ['http_req_failed_rate', value(data, 'http_req_failed', 'rate'), ''],
    ['checks_passed_rate', value(data, 'checks', 'rate'), ''],
    ['iterations', value(data, 'iterations', 'count'), value(data, 'iterations', 'rate')],
  ];
}

