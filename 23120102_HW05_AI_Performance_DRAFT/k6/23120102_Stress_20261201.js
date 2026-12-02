import { runWorkflow, reportRows } from './workflow.js';
export const options = { scenarios: { workflow: { executor: 'ramping-vus', startVUs: 0, stages: [{ duration: '90s', target: 30 }, { duration: '1s', target: 30 }, { duration: '1s', target: 0 }], gracefulRampDown: '10s' } } };
export default function () { runWorkflow(); }
export function handleSummary(data) {
  const csv = [['metric', 'value_a', 'value_b'], ...reportRows(data)].map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n') + '\n';
  return { 'results/stress/report.csv': csv, stdout: JSON.stringify(data, null, 2) };
}

