# IRA — Final Infrastructure Configuration Reference

**Date:** 2026-12-22

---

## 1. Docker Compose Validation (Executed Fresh Today)

| File | Command Result | Notes |
|---|---|---|
| [`docker-compose.yml`](file:///<workspace>/docker-compose.yml) | Fail-closed exit `1` without `JWT_SECRET`; **exit `0`** with placeholder `JWT_SECRET` | Minor warning: obsolete `version` attribute can be removed in cleanup PR |
| [`docker-compose.replica-set.yml`](file:///<workspace>/docker-compose.replica-set.yml) | **Exit `0`** | Isolated dev/staging single-node RS template |
| [`docker-compose.loadtest.yml`](file:///<workspace>/docker-compose.loadtest.yml) | **Exit `0`** | Isolated k6 load-test stack |
| [`docker-compose.ha.yml`](file:///<workspace>/docker-compose.ha.yml) | **Exit `0`** (with `.env.ha-test.example`) | Zero hardcoded creds; loopback-only local HA test stack |

## 2. Monitoring, Proxy & Alerting Validation

- [`infra/monitoring/prometheus.yml`](file:///<workspace>/infra/monitoring/prometheus.yml): **`promtool check config` PASS** (zero secrets in config; scrapes `ira-metrics-relay:9100`).
- [`infra/monitoring/ira_alerts.yml`](file:///<workspace>/infra/monitoring/ira_alerts.yml): **`promtool check rules` PASS — `9` rules valid** (added `IRABackupLocalOnlyBreakGlass`, tightened `IRABackupMissed` to `{scope="offsite_verified"}`).
- [`infra/monitoring/nginx-metrics-relay.conf.template`](file:///<workspace>/infra/monitoring/nginx-metrics-relay.conf.template): `nginx -t` PASS (H-09); injects `X-Internal-Metrics-Key` privately with RFC1918/loopback ACLs.
- [`infra/nginx.production.conf`](file:///<workspace>/infra/nginx.production.conf): TLS 1.2/1.3, header dedup, `limit_req`, overwrites `X-Forwarded-For`, blocks `/api/internal/` (`403`), redacted `ira_safe` access log.

## 3. Configuration Items Requiring Owner Update Before Staging/Prod

1. **Mobile `eas.json`:** `mobile/eas.json` currently points `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SOCKET_URL` at legacy Render URL (`[legacy LendWise hostname redacted]`) — update to owner-provisioned IRA staging/production domains before building EAS APKs/IPAs.
2. **Backend Secrets:** Never copy local `backend/.env` (`JWT_SECRET` is `< 32` chars; `SMTP_HOST` is personal Gmail; `MONGO_URI` is local-only). Inject all staging/production values from KMS/Secrets Manager.
3. **Frontend Build:** Set `VITE_API_URL` to staging/production HTTPS origin and apply Google Cloud HTTP-referrer & API restrictions to `VITE_FIREBASE_API_KEY`.
