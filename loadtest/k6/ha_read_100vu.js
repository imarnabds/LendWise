import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://ira-ha-proxy:443';
const TOKENS = JSON.parse(open('/scripts/ha_tokens.json'));

const readLatency = new Trend('ira_ha_read_latency_ms', true);
const nodeAHits = new Counter('ira_ha_node_a_hits');
const nodeBHits = new Counter('ira_ha_node_b_hits');
const reqErrors = new Counter('ira_ha_errors');

export const options = {
  insecureSkipTLSVerify: true,
  stages: [
    { duration: '15s', target: 25 },
    { duration: '15s', target: 75 },
    { duration: '60s', target: 100 },
    { duration: '10s', target: 0 }
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    ira_ha_read_latency_ms: ['p(95)<500']
  }
};

const LENDER_ROUTES = ['/api/loans/dashboard', '/api/loans?page=1&limit=20', '/api/payments?page=1&limit=20', '/api/payments/reports', '/api/auth/me'];
const BORROWER_ROUTES = ['/api/loans?page=1&limit=20', '/api/payments?page=1&limit=20', '/api/payments/reports', '/api/auth/me'];

export default function () {
  const vu = __VU - 1;
  const isLender = vu % 5 === 0;
  const actor = isLender
    ? TOKENS.lenderTokens[vu % TOKENS.lenderTokens.length]
    : TOKENS.borrowerTokens[vu % TOKENS.borrowerTokens.length];
  const routes = isLender ? LENDER_ROUTES : BORROWER_ROUTES;
  const res = http.get(`${BASE_URL}${routes[__ITER % routes.length]}`, {
    headers: { Authorization: `Bearer ${actor.token}` },
    timeout: '10s'
  });
  readLatency.add(res.timings.duration);
  const inst = res.headers['X-Instance-Id'] || '';
  if (inst === 'ira-ha-node-a') nodeAHits.add(1);
  else if (inst === 'ira-ha-node-b') nodeBHits.add(1);
  if (!check(res, { 'status is 200': (r) => r.status === 200 })) reqErrors.add(1);
  sleep(0.5 + Math.random());
}
