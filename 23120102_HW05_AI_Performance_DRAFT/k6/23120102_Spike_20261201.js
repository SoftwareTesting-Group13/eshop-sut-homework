import { runWorkflow, reportRows } from './workflow.js';
export const options = { scenarios: { workflow: { executor: 'ramping-vus', startVUs: 0, stages: [{ duration: '5s', target: 30 }, { duration: '5s', target: 30 }, { duration: '5s', target: 0 }], gracefulRampDown: '10s' } } };
export default function () { runWorkflow(); }
export function handleSummary(data) {
  const lines = ['# Spike scenario - summary', '', '| Metric | Value A | Value B |', '|---|---:|---:|', ...reportRows(data).map(([n, a, b]) => `| ${n} | ${a} | ${b} |`), '', 'Source: measured k6 summary. Value B is p95 for duration rows and rate for request/iteration rows.'];
  return { 'results/spike/report.md': lines.join('\n') + '\n', stdout: JSON.stringify(data, null, 2) };
}

