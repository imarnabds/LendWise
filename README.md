# IRA — Financial Loan Management Platform

**IRA** is a full-stack loan management and financial operations platform for lenders and borrowers, built with Node.js 24 LTS / Express 5, MongoDB 8.x replica sets, React 18 / TypeScript / Vite, and Expo / React Native.

> **Release Status:** The fresh-history migration to **`https://github.com/imarnabds/LendWise`** is **complete** (root commit `93b04acdba50703a3e3dd75e9aab256b378a03c7`; P0 CI replica-set fix commit `ce76a87` green across all 3 jobs on [run 51753582650](https://github.com/imarnabds/LendWise/actions/runs/51753582650)). The app targets a strict **$0/month pilot architecture** and must **not** be treated as production-grade real-money infrastructure without completing the owner approvals documented in [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) and [IRA_FINAL_HANDOFF/IRA_OWNER_ACTION_AND_APPROVAL_REGISTER.md](./IRA_FINAL_HANDOFF/IRA_OWNER_ACTION_AND_APPROVAL_REGISTER.md).

## Key Capabilities

- **Authentication & Security:** Email/password, Google sign-in via Firebase Spark, secure borrower invitation & account activation, self-service password reset, native `bcrypt` password hashing, and server-side `tokenVersion` JWT revocation across REST and Socket.IO.
- **Canonical Interest Model (`FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH`):**
  - `totalInterest = principalAmount * (interestRate / 100) * durationMonths`
  - `totalPayable = principalAmount + totalInterest`
  - `remainingBalance = totalPayable - amountPaid`
  - Historical loans without an explicit model resolve to `LEGACY_STORED_VALUES`.
- **Payment Integrity:** Lender-only completed payment recording, MongoDB ACID transactions (`REQUIRE_TRANSACTIONS=true`), `(lenderId, idempotencyKey)` deduplication, SHA-256 payload-conflict rejection (`409 IDEMPOTENCY_CONFLICT`), deterministic failover error precedence (`503 DB_ELECTION_UNAVAILABLE > 409 TRANSACTION_CONFLICT`), and safe key-preserving retry across web and mobile.
- **Operations & UX:** Lender & borrower dashboards, loan search/filtering/pagination, pending/overdue tracking, borrower history, role-scoped reports, PDF/Excel exports, EN/BN localization, real-time Socket.IO events, AI assistant, Prometheus metrics relay, and encrypted `IRA1` v1 (`AES-256-GCM` + `HMAC-SHA256`) backup scripts.

## Repository Structure

```text
├── backend/              # Express 5 API, Mongoose models, services, Socket.IO, Jest tests (27 suites)
├── frontend/             # React 18 + TypeScript + Vite SPA (EN/BN locales)
├── mobile/               # Expo / React Native borrower & lender apps + @lendwise/shared workspace (8 suites)
├── infra/                # Nginx configs, Prometheus relay & alert rules, AES-256-GCM backup scripts
├── loadtest/             # k6 sustained & mixed failover scripts
├── .github/workflows/    # GitHub Actions CI (backend, mobile, frontend)
├── render.yaml           # Render Free Web Service blueprint ($0/mo pilot)
├── docker-compose*.yml   # Local dev, replica-set, loadtest, HA, and $0 free-tier stacks
├── .env*.example         # Placeholder-only environment templates
├── IRA_FINAL_HANDOFF/    # Master completion & readiness documentation
└── IRA_ZERO_COST_ARCHITECTURE/ # Verified $0/month architecture & Render Free runbook
```

## Quick Local Setup

### Prerequisites
- Node.js **24 LTS**
- MongoDB 8.x replica set (use `docker compose -f docker-compose.replica-set.yml up -d` for local ACID transactions)
- Optional: Redis 7 (separate `allkeys-lru` cache and `noeviction` rate-limit stores)

### Database Isolation & Transaction Safety Rules (Enforced at Startup)

IRA enforces an explicit **`ira_*` database namespace** and **fail-closed ACID transactions** (`backend/config/db.js`, `backend/config/validateEnv.js`, `backend/services/paymentService.js`):

- **Allowed namespace:** every application database name must match `/^ira_[a-zA-Z0-9_-]{1,60}$/` (e.g., `ira_dev`, `ira_test`, `ira_staging`, `ira_pilot`, `ira_rs_dev`, `ira_ha_test`, `ira_loadtest`, `ira_backup_src`, `ira_backup_dst`).
- **Rejected:** arbitrary non-IRA names (`customer_prod`, `production`, `another_application`), protected legacy/system names (`microlend`, `lendwise`, `admin`, `local`, `config`), malformed URIs, missing database names (query params like `?authSource=admin` are never treated as the database name), and conflicting `MONGO_DB_NAME` vs URI database names.
- **Transaction safety:** `REQUIRE_TRANSACTIONS` defaults to **`true`** (fail closed). If MongoDB does not support transactions, payment writes return retryable **`503 DB_ELECTION_UNAVAILABLE`** with zero partial writes. Setting `REQUIRE_TRANSACTIONS=false` is forbidden in `production` and `staging`.
- **No credential leaks:** validation errors never print connection strings or passwords.

### Docker Compose Stacks (`--env-file .env.compose`)

```bash
cp .env.compose.example .env.compose   # Populate CSPRNG values — NEVER commit .env.compose

# Option A — Full-stack local dev (loopback 127.0.0.1: 5000 / 3000 / 27017 / 6379; standalone Mongo fails closed on payments)
docker compose --env-file .env.compose -f docker-compose.yml up -d

# Option B — Backend-only alternative (NON-OVERLAPPING loopback 127.0.0.1: 5001 / 27018 / 6380; standalone Mongo fails closed on payments)
docker compose --env-file .env.compose -f backend/docker-compose.yml up -d

# Isolated replica set for FULL ACID payment testing (loopback 127.0.0.1:27020, DB: ira_rs_dev)
docker compose -f docker-compose.replica-set.yml up -d
```

> **Optional Firebase Admin:** Leave `FIREBASE_SERVICE_ACCOUNT_PATH` and `FIREBASE_SERVICE_ACCOUNT_JSON` blank to run email/password auth and core APIs without Firebase credentials. Google and Firebase Phone ID-token verification endpoints return `503` until external credentials are provided.

### Backend
```bash
cd backend
cp .env.example .env   # Fill local values only — NEVER commit .env
npm ci
npm start
```
Health endpoint: `http://localhost:5000/api/health` | API docs: `http://localhost:5000/api-docs`

### Frontend
```bash
cd frontend
cp .env.example .env   # Set VITE_API_URL=http://localhost:5000/api
npm ci
npm run dev
```

### Mobile (Fail-Closed Explicit URLs)
```bash
# Unix / macOS / Linux (use http://10.0.2.2:5000/api for Android emulator, http://localhost:5000/api for iOS simulator, or LAN IP for physical devices)
cd mobile && npm ci
EXPO_PUBLIC_APP_ENV=development EXPO_PUBLIC_API_URL=http://localhost:5000/api npm run start:borrower
```
```powershell
# Windows PowerShell (Android emulator example)
Set-Location mobile; npm ci
$env:EXPO_PUBLIC_APP_ENV='development'; $env:EXPO_PUBLIC_API_URL='http://10.0.2.2:5000/api'; npm run start:borrower
```

## Verification Commands

```bash
# Backend Jest (requires disposable JWT_SECRET when no local .env is present)
cd backend && NODE_ENV=test JWT_SECRET="disposable-test-jwt-secret-min-32-chars" npx jest --runInBand --forceExit

# Mobile Jest & TypeScript check
cd mobile && npx jest --config jest.config.js && npx tsc --noEmit

# Frontend production build & lint
cd frontend && npm run build && npm run lint
```

## Documentation Index

- [RELEASE_MANIFEST.md](./RELEASE_MANIFEST.md) — Complete component and file inventory
- [SECURITY.md](./SECURITY.md) — Secret handling, public-repo hygiene, and rotation guidance
- [DEPLOYMENT_FREE_TIER.md](./DEPLOYMENT_FREE_TIER.md) — Strict $0/month pilot architecture & limitations
- [TEST_REPORT.md](./TEST_REPORT.md) — Exact verified test, build, lint, and audit results
- [MIGRATION_NOTES.md](./MIGRATION_NOTES.md) — Future fresh-history migration plan (NOT executed)
- [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) — Outstanding lint, dependency, and integration items
- [SHA256SUMS.txt](./SHA256SUMS.txt) — SHA-256 checksums for all release files
