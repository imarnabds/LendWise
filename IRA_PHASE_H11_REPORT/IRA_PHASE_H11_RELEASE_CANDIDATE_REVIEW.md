# IRA — Phase H-11 Release Candidate Review

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Short-Status Baseline:** **`177`** entries (`0` staged, `0` commits created)  
**Detailed Path-Level Membership Table:** See [`IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md`](file:///<workspace>/IRA_PHASE_H10_REPORT/IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md) *(exact same `177` entries; zero app code changes in H-11!)*

---

## 1. PR 1–5 Governance & Inclusion/Exclusion Review

| Group | Scope | Key Review Focus | Include in RC? | Verification Baseline |
|---|---|---|:---:|---|
| **PR 1** | Financial Integrity & Security Core (`backend/` models, services, auth, `FLAT_MONTHLY_SIMPLE`, `tokenVersion`) | Financial + Security | **Yes** | H-10 Backend Jest (`25/25`, `275/275`) |
| **PR 2** | IRA Branding & Web/Mobile UI (`frontend/`, `mobile/`, `README.md`) | UI + Financial Display | **Yes** | H-10 Frontend build (`3,054` modules) + Mobile Jest (`8/8`, `33/33`) |
| **PR 3** | Runtime, Redis/HA, Firebase v14, Observability, Dockerfiles (`node:24-alpine`, `docker-compose.*.yml`, `infra/`) | Infrastructure + Security | **Yes** *(keep `docker-compose.ha.yml` local-only)* | H-06/H-09/H-10 Docker HA evidence |
| **PR 4** | H-07/H-09/H-10 Resilience Hardening (AES-256-GCM strict backup, offsite policy, PII redaction, `503 > 409`, legacy mobile retry, metrics relay) | Security + Financial | **Yes** | H-09/H-10 live Docker + Jest suites |
| **PR 5** | Phase Reports (`IRA_PHASE_*_REPORT/`, `MICROLEND_AUDIT_REPORT/`) | Documentation | **Optional / Docs PR** | Zero secrets printed |
| **Excluded** | `.env`, `.env.ha-test`, `backend/routes/dial2verify.js` (unmounted legacy), root debug scripts (`debug_*.js`, `fix*.js`, `inspect_db.js`), `frontend/dist/`, `node_modules/` | Hygiene / Security | **EXCLUDE** | Do not bundle in release image |

## 2. Overlapping Files Requiring Hunk-Level Staging (`git add -p`)

- `backend/middleware/errorHandler.js` (PR 1 + PR 4)
- `backend/config/security.js` (PR 1 + PR 4)
- `backend/services/paymentService.js` (PR 1 + PR 4)
- `backend/routes/internal.js` (PR 3 + PR 4)
- `frontend/src/api.ts` & `frontend/src/pages/Lender/RecordPayment.tsx` (PR 2 + PR 4)
- `mobile/src/api/client.ts` & `mobile/src/screens/Lender/RecordPaymentScreen.tsx` (PR 2 + PR 4)
- `mobile/packages/shared/` (untracked dir; split at file level between PR 2 & PR 4)

## 3. Release Blockers Identified

- **Technical (code):** None blocking staging entry (H-08/H-09/H-10 closed all local code blockers).
- **Governance:** Working tree remains uncommitted (`177` entries); **no immutable release SHA tag exists yet**.
- **Environment/External:** All external staging services remain unprovisioned (see [`IRA_PHASE_H11_OWNER_PROVISIONING_STATUS.md`](file:///<workspace>/IRA_PHASE_H11_REPORT/IRA_PHASE_H11_OWNER_PROVISIONING_STATUS.md)).
