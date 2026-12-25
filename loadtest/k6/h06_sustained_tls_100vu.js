import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://ira-ha-proxy:443';
const TOKENS = JSON.parse(open('/scripts/ha_tokens.json'));

const readLatency = new Trend('ira_h06_read_ms', true);
const nodeAHits = new Counter('ira_h06_node_a_hits');
const nodeBHits = new Counter('ira_h06_node_b_hits');
const unexpectedErr = new Counter('ira_h06_unexpected_err');

export const options = {
  insecureSkipTLSVerify: true,
  stages: [
    { duration: '20s', target: 25 },
    { duration: '20s', target: 60 },
    { duration: '20s', target: 100 },
    { duration: '10m', target: 100 }, // Mandatory >=10 continuous minutes at 100 VUs over TLS 1.2/1.3
    { duration: '15s', target: 0 }
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    ira_h06_read_ms: ['p(95)<500']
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

  const res = http.get(`${BASE_URL}${routes[__ITER % routes.length]}`, {
    headers: { Authorization: `Bearer ${actor.token}` },
    timeout: '20s'
  });

  readLatency.add(res.timings.duration);
  const inst = res.headers['X-Instance-Id'] || '';
  if (inst === 'ira-ha-node-a') nodeAHits.add(1);
  else if (inst === 'ira-ha-node-b') nodeBHits.add(1);

  if (!check(res, { 'status 200': (r) => r.status === 200 })) {
    unexpectedErr.add(1);
  }
  sleep(0.5 + Math.random());
}
