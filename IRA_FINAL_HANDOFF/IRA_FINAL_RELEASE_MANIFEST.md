# IRA — Final Release Manifest

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Immutable Release SHA:** **`NOT YET CREATED`** *(no commits performed without owner authorization)*  
**Working-Tree State:** **`178`** short-status entries / **`493`** expanded files / **`0`** staged / **`0`** deleted *(+1 `IRA_PHASE_H11_REPORT/` since H-10; Master Completion adds `IRA_FINAL_HANDOFF/`)*

---

## 1. Release Group Structure (PR 1–PR 5)

Full path-level mapping verified in [`IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md`](file:///<workspace>/IRA_PHASE_H10_REPORT/IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md):

1. **PR 1 — Financial Integrity & Security Core** (`backend/` models, services, auth, `FLAT_MONTHLY_SIMPLE`, `tokenVersion`, core tests).
2. **PR 2 — IRA Branding & Web/Mobile UI** (`frontend/`, `mobile/`, `README.md`).
3. **PR 3 — Runtime, Redis/HA, Firebase v14 & Infrastructure** (`backend/Dockerfile`, `package*.json`, `redis.js`, `firebase.js`, `docker-compose.*.yml`, `infra/`).
4. **PR 4 — Resilience, Backup, Observability & Retry Hardening** (`backup_crypto.js`, `backup_encrypt_verify.sh`, `nginx-metrics-relay.conf.template`, `prometheus.yml`, `ira_alerts.yml` incl. `IRABackupLocalOnlyBreakGlass`, `paymentRetry.ts`, `legacyPaymentRetry.test.ts`, `phaseH07/09/10` tests, `.env.ha-test.example`).
5. **PR 5 — Engineering Documentation & Final Handoff** (`IRA_PHASE_*_REPORT/`, `MICROLEND_AUDIT_REPORT/`, `IRA_FINAL_HANDOFF/`).

## 2. Strictly Excluded from Release Artifacts / Images

- `.env`, `.env.local`, `.env.ha-test` (local credentials/config)
- `node_modules/`, `frontend/dist/` (build fresh from immutable SHA)
- `backend/routes/dial2verify.js` (unmounted legacy file logging raw phone numbers)
- Root ad-hoc debug scripts (`backend/debug_*.js`, `find_lender.js`, `fix*.js`, `inspect_db.js`, `test_soft_delete.js`)
- Local disposable test keys & backups (`*.key`, `*.enc`, `*.archive.gz`, `ha_tokens.json`)

## 3. Recommended Pre-Commit Additions

- Scoped frontend dependency remediation PR addressing the `11` live `npm audit --omit=dev` advisories before tagging the final staging RC.
- Remove obsolete `version` attribute in `docker-compose.yml` to clear Compose warning.
- Update `mobile/eas.json` URLs from `[legacy LendWise hostname redacted]` to staging/production IRA domains prior to EAS builds.
