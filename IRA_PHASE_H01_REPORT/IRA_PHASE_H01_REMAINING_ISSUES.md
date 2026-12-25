# IRA Phase H-01 — Remaining Issues & Recommendations

**Date:** 2026-12-21

---

## 1. Closed by Phase H-01

- ~~**`F03-LIM-1` (`@socket.io/redis-adapter`):**~~ **CLOSED** — live verified across 2 nodes for both `payment.created` broadcast and cross-instance session revocation (`disconnectUserSockets`).
- ~~**`F03-LIM-2` (Redis `KEYS` in `invalidatePattern()`):**~~ **CLOSED** — replaced with cursor-based `SCAN` (`COUNT 100`) + bounded `DEL` batches (`500`).
- ~~**`F02-ENV-2` (Live native Redis daemon check):**~~ **CLOSED** against `redis:7-alpine` (`99.02%` hit rate, `250`-key multi-page `SCAN` PASS).
- ~~**`WriteConflict` HTTP `500` on concurrent hot-loan transactions:**~~ **CLOSED** — cleanly mapped to HTTP `409 Conflict` (`0 × 500` verified live!).
- ~~**Shared-IP global rate-limiter noisy-neighbor lockout:**~~ **CLOSED** via `verifiedUserOrIpKey()` + `trust proxy`.

---

## 2. Open Follow-Ups (Prioritized Before Public Launch)

| ID | Status | Description |
|---|---|---|
| **H01-PERF-1** | **Recommended** | **Replace pure-JS `bcryptjs` with native `bcrypt` or `crypto.scrypt`/`argon2`** — `bcryptjs` async still consumes main event loop (`~191 ms` mean EL lag on 20 concurrent logins). |
| **H01-TEST-1** | **Environment / Staging** | Run a **full 10–30 minute steady-state soak test** using **`k6`** (not installed locally; lab target stage ran `20 s` via Node.js harness) to confirm zero slow memory leaks. |
| **H01-INFRA-1** | **Production Architecture** | Provision **3-member MongoDB replica set / Atlas** (not 1-node RS) + managed TLS Redis + secret manager + external HTTPS `FRONTEND_URL`. |
| **H01-NOTE-1** | **Security / Ops Note** | `npm ci` inside `backend/Dockerfile` reported transitive npm audit findings (26 total across prod deps, incl. pre-existing `firebase-admin` tree). Review in a dedicated networked dependency-hardening pass. |
| **H01-NOTE-2** | **Deferred** | Optional bounded retry (`1–2` jittered attempts) on `TransientTransactionError` inside `paymentService.recordPayment()` for ultra-hot single-loan contention. |
| **G02-APR-1** | **Approval Required (`UNRESOLVED`)** | Historical loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) remains untouched pending owner decision. |
| **G02-APR-2 / APR-3** | **Approval Required** | 6 legacy indexes on `microlend` + production backup encryption/retention/RPO/RTO policy sign-off. |
| **F02-ENV-1** | **Environment Blocked** | External real-mailbox SMTP verification with designated test inbox. |
| **Pre-existing** | **Out of Scope** | 10 pre-existing frontend ESLint errors in untouched files; unreferenced legacy assets (`logoBase64.ts`, `public/` PNGs). |
