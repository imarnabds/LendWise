import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://ira-ha-proxy:443';
const TOKENS = JSON.parse(open('/scripts/ha_tokens.json'));

const readLat = new Trend('ira_ha_mixed_read_ms', true);
const writeLat = new Trend('ira_ha_mixed_write_ms', true);
const writesOk = new Counter('ira_ha_writes_201');
const writes409 = new Counter('ira_ha_writes_409');
const writesErr = new Counter('ira_ha_writes_err');

export const options = {
  insecureSkipTLSVerify: true,
  stages: [
    { duration: '15s', target: 30 },
    { duration: '45s', target: 60 },
    { duration: '10s', target: 0 }
  ],
  thresholds: {
    ira_ha_writes_err: ['count==0'],
    ira_ha_mixed_read_ms: ['p(95)<500']
  }
};

export default function () {
  const vu = __VU - 1;
  // 85% reads, 15% transactional writes (tiny ₹10 payments across 15 dedicated write loans)
  if (__ITER % 7 === 0) {
    const wl = TOKENS.writeLoans[vu % TOKENS.writeLoans.length];
    const lender = TOKENS.lenderTokens.find((l) => l.id === wl.lenderId);
    if (lender) {
      const res = http.post(
        `${BASE_URL}/api/payments`,
        JSON.stringify({
          loanId: wl.loanId,
          amount: 10,
          principalPortion: 8,
          interestPortion: 2,
          paymentDate: new Date().toISOString().split('T')[0],
          mode: 'UPI'
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${lender.token}`,
            'Idempotency-Key': `ha-mix-${__VU}-${__ITER}`
          },
          timeout: '10s'
        }
      );
      writeLat.add(res.timings.duration);
      if (res.status === 201) writesOk.add(1);
      else if (res.status === 409) writes409.add(1);
      else writesErr.add(1);
      check(res, { 'write 201 or 409': (r) => r.status === 201 || r.status === 409 });
    }
  } else {
    const actor = TOKENS.borrowerTokens[vu % TOKENS.borrowerTokens.length];
    const res = http.get(`${BASE_URL}/api/loans?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${actor.token}` },
      timeout: '10s'
    });
    readLat.add(res.timings.duration);
    check(res, { 'read 200': (r) => r.status === 200 });
  }
  sleep(0.3 + Math.random() * 0.4);
}
