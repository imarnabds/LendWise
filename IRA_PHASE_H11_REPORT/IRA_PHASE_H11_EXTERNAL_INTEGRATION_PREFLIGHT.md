# IRA — Phase H-11 External Integration Preflight

**Date:** 2026-12-22  
**Preflight Policy:** Safe read-only checks only; zero fabricated tokens, zero personal Gmail usage, zero `microlend` DB connections.

---

## 1. Integration Preflight Matrix

| Integration | Status | Reason / Exact Next Step |
|---|---|---|
| **Firebase Admin SDK + Live User Token** | **Blocked / Not Tested** | Local `FIREBASE_SERVICE_ACCOUNT_PATH` exists, **but** no confirmed dedicated staging Firebase project and no genuine interactive user-signed ID token are available. After owner provisions staging Firebase, verify Admin SDK init + real client sign-in + expired/revoked rejection. |
| **Transactional SMTP (SPF/DKIM/DMARC)** | **Blocked / Not Tested** | Configured `SMTP_HOST`/`SMTP_FROM` are `PERSONAL_GMAIL_PROHIBITED` — intentionally NOT tested. After owner provisions SES/Postmark/Resend/Brevo/SendGrid on an IRA-owned domain, verify TLS connectivity, real inbox delivery, and raw `spf=pass`, `dkim=pass`, `dmarc=pass` headers. |
| **MongoDB Atlas (TLS, RS, Primary, TX)** | **Blocked / Not Tested** | `MONGO_URI` is `LOCAL_ONLY` (original `microlend` DB untouched). After owner provisions Atlas M10+ 3-node 8.x RS, perform read-only `hello: 1` check confirming TLS, `setName != null`, `isWritablePrimary: true`, and transaction support. |
| **Managed Redis (Cache + Dedicated `noeviction`)** | **Blocked / Not Tested** | Both `REDIS_URL`/`REDIS_SENTINELS` and `RATELIMIT_REDIS_URL` are `MISSING`. After owner provisions separate managed instances, verify TLS, AUTH, eviction policies (`allkeys-lru` vs `noeviction`), and independent readiness metrics. |
| **Private Monitoring Relay & Alertmanager** | **Blocked / Not Tested** | No staging VPC/Prometheus deployed yet. After deployment, verify `/api/internal/metrics/prom` returns `403` publicly, `200` privately via `nginx-metrics-relay`, scrapes both nodes, and surfaces `scope="offsite_verified"` vs `scope="local_only"` accurately. |

*(No external connectivity was claimed based on local mocks or local Docker containers.)*
