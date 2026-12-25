# IRA — PHASE A REMAINING & BLOCKED TASKS

**Execution Date:** 2026-12-21

---

## 1. Blocked Within Phase A (Require Decision, Environment, or Approval)

| Task ID | Status | Exact Blocker | Next Action Required |
|---|---|---|---|
| **A-01** | **COMPLETED (Phase A-01)** | ~~Conflicting in-repo specs~~ — **Approved by Product Owner:** canonical **`FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH`** model implemented in Phase A-01 (`totalInterest = principalAmount * (interestRate / 100) * durationMonths`). Historical loans without `interestModel` remain `LEGACY_STORED_VALUES`. | See `IRA_PHASE_A01_INTEREST_MODEL_REPORT/` |
| **A-02 (RS test)** | **ENVIRONMENT BLOCKED** | Local MongoDB `8.3.4` is standalone (`setName: null`) | Run multi-document transaction commit + forced mid-transaction abort test on a disposable MongoDB Replica Set / Atlas test cluster |
| **A-03 (Prod DB sync)** | **APPROVAL / MIGRATION** | Original `microlend` DB must not be touched by `syncIndexes()` without backup/plan | Take `mongodump` backup, verify 0 duplicates, then run controlled `User.syncIndexes()`, `Payment.syncIndexes()`, `Otp.syncIndexes()` on target DB |
| **A-04** | **APPROVAL BLOCKED** | Loan `6a9d345a75596161d6701f44` has `amountPaid: 2000`, `0` payments (`createdAt === updatedAt`, 0 log hits) | Product owner chooses Option A (remove seed record), B (record verified historical payment), or C (reset balance) |
| **Phase A Browser Checks** | **ENVIRONMENT BLOCKED** | Windows sandbox isolates localhost servers from external browser tool | Run manual click-through on `ActivateAccount`, `AddBorrower`, `RecordPayment`, `ErrorBoundary`, and verify IRA branding visually |
| **Dependency Scan (`npm audit`)** | **ENVIRONMENT BLOCKED** | Sandbox network policy returns `403 Forbidden` to npm registry | Run `npm audit` for `backend/`, `frontend/`, `mobile/` in networked shell/CI |

---

## 2. Out of Scope for Phase A (Scheduled in Roadmap Phases B–H)

- **Phase B:** Real `ForgotPassword` flow, automatic `Active` → `Overdue` cron, borrower-scoped reports, multi-page `pdfkit` PDFs & binary `exceljs` `.xlsx`, wire/remove dead buttons (`Header` bell, `PaymentHistory` Filters/Export, `AIBot` paperclip).
- **Phase C (100-User Critical):** Switch `bcrypt` sync → **async** (fixes 4.94s login freeze!), configure `trust proxy` + Redis-backed rate limiter, remove `dial2verify.js` & ~20 ad-hoc scripts, serve local `swagger-ui-express`.
- **Phase D:** Enable Redis in dev/Docker/prod, replace `KEYS *` with `SCAN`, add `{ lenderId, deletedAt, createdAt }` & `{ borrowerId, deletedAt, createdAt }` sort indexes, drop 6 legacy `lender_*`/`loan_*` indexes, add `@socket.io/redis-adapter`.
- **Phase E:** Remove **2.97 MB** `logoBase64.ts` from eager bundle (`index-*.js` currently **3.12 MB**), replace legacy `W` raster logos with official **IRA** SVG/WebP assets, build responsive mobile drawer & `Login.tsx`, unify dual theme hooks, fix Light Mode filter contrast, clean remaining 35 ESLint errors.
- **Phase F/G:** HttpOnly cookie evaluation, Docker MongoDB ReplicaSet + DB/Redis auth + remove host port exposure + TLS + CI/CD + automated `mongodump` backups.
- **Phase H:** Full `k6` staging 100-concurrent-user ramp/soak/spike & Lighthouse Core Web Vitals certification.
