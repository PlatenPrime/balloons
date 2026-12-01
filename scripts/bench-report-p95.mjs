#!/usr/bin/env node
/**
 * Phase 10 p95 bench for key catalog/report routes.
 *
 * Usage:
 *   1. Start API (memory or ANALYTICS_MONGO_URI): npm run dev:api
 *   2. node scripts/bench-report-p95.mjs
 *
 * Env:
 *   BENCH_BASE_URL   default http://localhost:3000
 *   BENCH_ITERS      default 21 (odd for simple median/p95)
 *   AUTH_USERNAME / AUTH_PASSWORD  default admin/admin
 *
 * Targets: docs/CUTOVER.md §6.
 */

const baseUrl = (process.env.BENCH_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const iters = Math.max(5, Number(process.env.BENCH_ITERS ?? 21) || 21);
const username = process.env.AUTH_USERNAME ?? 'admin';
const password = process.env.AUTH_PASSWORD ?? 'admin';

const TARGETS_MS = {
  'GET /catalog/konks': 150,
  'GET /catalog/skus': 150,
  'GET /reports/sales-series': 500,
  'GET /reports/stock-series': 800,
  'GET /reports/manufacturers-pie': 400,
  'GET /reports/prod-konks-pie': 400,
  'GET /reports/selection-pie': 1200,
  'GET /reports/konk-prod-groups': 1000,
};

const ROUTES = [
  { name: 'GET /catalog/konks', path: '/catalog/konks' },
  { name: 'GET /catalog/skus', path: '/catalog/skus' },
  {
    name: 'GET /reports/sales-series',
    path: '/reports/sales-series?konk=air&prod=sample-prod&dateFrom=2026-07-14&dateTo=2026-07-16',
  },
  {
    name: 'GET /reports/stock-series',
    path: '/reports/stock-series?konk=air&prod=sample-prod&dateFrom=2026-07-14&dateTo=2026-07-16',
  },
  {
    name: 'GET /reports/manufacturers-pie',
    path: '/reports/manufacturers-pie?konk=air&dateFrom=2026-07-14&dateTo=2026-07-16',
  },
  {
    name: 'GET /reports/prod-konks-pie',
    path: '/reports/prod-konks-pie?prod=sample-prod&dateFrom=2026-07-14&dateTo=2026-07-16',
  },
  {
    name: 'GET /reports/selection-pie',
    path: '/reports/selection-pie?dateFrom=2026-07-14&dateTo=2026-07-16&selectAll=true&konkName=air',
  },
  {
    name: 'GET /reports/konk-prod-groups',
    path: '/reports/konk-prod-groups?konk=air&prod=sample-prod&dateFrom=2026-07-14&dateTo=2026-07-16',
  },
];

function percentile(sorted, p) {
  if (sorted.length === 0) return NaN;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function login() {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    throw new Error(`login failed: ${res.status} ${await res.text()}`);
  }
  const body = await res.json();
  return body.token;
}

async function timeGet(token, path) {
  const start = performance.now();
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const ms = performance.now() - start;
  if (!res.ok) {
    throw new Error(`${path} → ${res.status}`);
  }
  await res.arrayBuffer();
  return ms;
}

async function main() {
  console.log(`bench base=${baseUrl} iters=${iters}`);
  const token = await login();
  let failed = 0;

  for (const route of ROUTES) {
    const samples = [];
    for (let i = 0; i < iters; i += 1) {
      samples.push(await timeGet(token, route.path));
    }
    samples.sort((a, b) => a - b);
    const p50 = percentile(samples, 50);
    const p95 = percentile(samples, 95);
    const target = TARGETS_MS[route.name];
    const ok = p95 <= target;
    if (!ok) failed += 1;
    console.log(
      `${ok ? 'OK' : 'FAIL'}  ${route.name.padEnd(36)} p50=${p50.toFixed(1)}ms  p95=${p95.toFixed(1)}ms  target≤${target}ms`,
    );
  }

  if (failed > 0) {
    console.error(
      `\n${failed} route(s) over p95 target (memory should pass easily; live dump may vary).`,
    );
    process.exitCode = 1;
  } else {
    console.log('\nAll routes within Phase 10 p95 budgets.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
