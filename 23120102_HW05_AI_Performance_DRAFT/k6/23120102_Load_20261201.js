import { runWorkflow, reportRows } from './workflow.js';
export const options = { scenarios: { workflow: { executor: 'ramping-vus', startVUs: 0, stages: [{ duration: '60s', target: 8 }, { duration: '1s', target: 8 }, { duration: '1s', target: 0 }], gracefulRampDown: '10s' } } };
export default function () { runWorkflow(); }
export function handleSummary(data) {
  const rows = reportRows(data);
  const body = rows.map(([n, a, b]) => `<tr><td>${n}</td><td>${a}</td><td>${b}</td></tr>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><title>HW05 Load report</title><h1>Load scenario - summary</h1><table border="1" cellpadding="6"><tr><th>Metric</th><th>Value A</th><th>Value B</th></tr>${body}</table><p>Source: measured k6 summary. Value B is p95 for duration rows and rate for request/iteration rows.</p>`;
  return { 'results/load/report.html': html, stdout: JSON.stringify(data, null, 2) };
}

