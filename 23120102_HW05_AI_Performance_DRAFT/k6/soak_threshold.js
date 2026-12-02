import http from 'k6/http';
import { check, sleep } from 'k6';

const lines = open('../data/users.csv').trim().split(/\r?\n/);
const columns = lines[0].split(',');
const user = Object.fromEntries(lines[1].split(',').map((value, index) => [columns[index], value]));
const base = __ENV.BASE_URL || 'http://localhost:3000';
export const options = { vus: 8, duration: '10m' };

export default function () {
  const list = http.get(`${base}/api/products?search=${encodeURIComponent(user.searchTerm)}`);
  check(list, { 'soak product listing status 200': (r) => r.status === 200 });
  sleep(1);
  const detail = http.get(`${base}/api/products/${user.productId}`);
  check(detail, { 'soak product detail status 200': (r) => r.status === 200 });
  sleep(1);
}

export function handleSummary(data) {
  const m = data.metrics;
  const rows = [
    ['Duration (ms)', data.state.testRunDurationMs],
    ['Virtual users (max)', m.vus_max?.values?.max ?? ''],
    ['HTTP requests', m.http_reqs?.values?.count ?? ''],
    ['Throughput (RPS)', m.http_reqs?.values?.rate ?? ''],
    ['HTTP duration avg (ms)', m.http_req_duration?.values?.avg ?? ''],
    ['HTTP duration p95 (ms)', m.http_req_duration?.values?.['p(95)'] ?? ''],
    ['HTTP failed rate', m.http_req_failed?.values?.rate ?? ''],
    ['Check pass rate', m.checks?.values?.rate ?? ''],
  ];
  const csv = [['metric', 'value'], ...rows].map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n') + '\n';
  return { 'results/soak/report.csv': csv, stdout: JSON.stringify(data, null, 2) };
}

