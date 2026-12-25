import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://host.docker.internal:8088';
const TOKENS = JSON.parse(open('/scripts/tokens.json'));

const readLatency = new Trend('ira_read_latency_ms', true);
const nodeAHits = new Counter('ira_node_a_hits');
const nodeBHits = new Counter('ira_node_b_hits');
const unexpectedErrors = new Counter('ira_unexpected_errors');

export const options = {
  stages: [
    { duration: '20s', target: 5 },    // Smoke
    { duration: '20s', target: 10 },   // Baseline
    { duration: '20s', target: 25 },   // Load 1
    { duration: '20s', target: 50 },   // Load 2
    { duration: '20s', target: 75 },   // Load 3
    { duration: '10m', target: 100 },  // Mandatory 10-minute sustained 100-VU hold!
    { duration: '15s', target: 0 }     // Ramp down & recovery
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    ira_read_latency_ms: ['p(95)<500'],
    ira_unexpected_errors: ['count==0']
  }
};

const LENDER_ROUTES = [
  '/api/loans/dashboard',
  '/api/loans?page=1&limit=20',
  '/api/loans?search=Borrower',
  '/api/payments?page=1&limit=20',
  '/api/payments/reports',
  '/api/auth/me'
];

const BORROWER_ROUTES = [
  '/api/loans?page=1&limit=20',
  '/api/payments?page=1&limit=20',
  '/api/payments/reports',
  '/api/auth/me'
];

export default function () {
  const vu = __VU - 1;
  const isLender = vu % 5 === 0;
  const actor = isLender
    ? TOKENS.lenderTokens[vu % TOKENS.lenderTokens.length]
    : TOKENS.borrowerTokens[vu % TOKENS.borrowerTokens.length];
  const routes = isLender ? LENDER_ROUTES : BORROWER_ROUTES;
  const route = routes[__ITER % routes.length];

  const res = http.get(`${BASE_URL}${route}`, {
    headers: { Authorization: `Bearer ${actor.token}` },
    timeout: '10s'
  });

  readLatency.add(res.timings.duration);
  const inst = res.headers['X-Instance-Id'] || '';
  if (inst === 'ira-node-a') nodeAHits.add(1);
  else if (inst === 'ira-node-b') nodeBHits.add(1);

  const ok = check(res, {
    'status is 200': (r) => r.status === 200,
    'has json body': (r) => r.body && r.body.length > 2
  });
  if (!ok) unexpectedErrors.add(1);

  // Realistic human think time (0.5s - 1.5s)
  sleep(0.5 + Math.random());
}
