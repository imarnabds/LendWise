# IRA — Phase H-09 Docker Acceptance Report

**Date:** 2026-12-22  
**Docker Engine:** **`29.6.2 Docker Desktop linux`** (LIVE — unblocked H-08!)  
**Isolation:** Uniquely named disposable `ira-h09-*` containers/networks/temp dirs; original `microlend` DB, existing user containers, and unrelated volumes completely untouched and all H-09 resources cleaned up automatically.

---

## 1. Fresh Phase H-09 Docker Execution Matrix

| Section | Test | Status | Exact Measured Evidence |
|---|---|---|---|
| **8A** | Full `mongodump` → strict `node:24-alpine` `AES-256-GCM` + independent `HMAC-SHA256` (`keyId=kms-h09-2026`, `strictPolicy=true`) → `verify` → tamper rejected & cleaned → `decrypt` exact bytes → `mongorestore` (`ira_h09_src` → `ira_h09_dst`) → index & balance parity | **PASS** *(Locally Tested Only)* | `encryptedBytes: 767`, `decryptedBytes: 689`, `hmacVerified: true`, `sha256Verified: true`, `tamperRejectedAndCleaned: true`, `exactBytes: true`, `users: 1, loans: 1, payments: 1, userIndexParity: true, payIndexParity: true, paymentTotal: 500, balanceOk: true` |
| **8B** | Live dedicated `redis:7-alpine` (`--maxmemory 64mb --maxmemory-policy noeviction`) stop → fallback → restart → automatic recovery | **PASS** *(Locally Tested Only)* | `maxmemoryPolicy: "noeviction"`, before: `hits: [1, 2], degraded: false`, during outage: `hits: 1, degraded: true, fallbackOps: 1, fallbackActivations: 1`, after restart: `hits: 1, degraded: false, recoveries: 1`. *(Limitation: cross-instance lockout NOT preserved during local-memory fallback.)* |
| **8C** | `promtool check config` (`prometheus.yml`) + `promtool check rules` (`ira_alerts.yml`) + `nginx -t` rendered `nginx-metrics-relay.conf.template` | **PASS** *(Locally Tested Only)* | `SUCCESS: /etc/prometheus/prometheus.yml is valid prometheus config file syntax`, `SUCCESS: 8 rules found`, `nginx: syntax is ok / test is successful / RELAY_OK` |
| **8D** | Fresh H-09 live 3-node MongoDB replica-set primary election + payment retry | **Not Tested Freshly in H-09** *(Earlier Phase Evidence: H-06)* | H-06 previously verified `11.68 s` election (`ira-ha-mongo-1 → ira-ha-mongo-2`), `500` loans / `5,823` payments, `0` fails; H-09 verified deterministic `503 > 409` precedence & retry idempotency via Jest. Re-run live on staging MongoDB Atlas. |

## 2. Cleanup Verification
- All disposable `ira-h09-bkp-mongo`, `ira-h09-rl-redis`, `ira-h09-bkp-net`, and temp key/archive dirs removed inside `finally` cleanup blocks.
