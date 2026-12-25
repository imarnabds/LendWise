import http from 'k6/http';
import { check } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://host.docker.internal:8088';
const USERS = JSON.parse(open('/scripts/auth_users.json'));

const loginLatency = new Trend('ira_login_latency_ms', true);
const okLogins = new Counter('ira_login_ok');
const rateLimited = new Counter('ira_login_429');
const loginErrors = new Counter('ira_login_unexpected_err');

export const options = {
  scenarios: {
    auth_burst: {
      executor: 'per-vu-iterations',
      vus: 20,
      iterations: 2,
      maxDuration: '30s'
    }
  },
  thresholds: {
    ira_login_unexpected_err: ['count==0'],
    ira_login_latency_ms: ['p(95)<1500']
  }
};

export default function () {
  const user = USERS[(__VU - 1 + __ITER * 20) % USERS.length];
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ mobileOrEmail: user.email, password: user.password }),
    { headers: { 'Content-Type': 'application/json' }, timeout: '10s' }
  );
  loginLatency.add(res.timings.duration);
  if (res.status === 200) okLogins.add(1);
  else if (res.status === 429) rateLimited.add(1);
  else loginErrors.add(1);

  check(res, {
    'login 200 or 429': (r) => r.status === 200 || r.status === 429
  });
}
