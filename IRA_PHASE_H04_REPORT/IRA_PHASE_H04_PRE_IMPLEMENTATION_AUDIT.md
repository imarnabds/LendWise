# IRA Phase H-04 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Pre-H-04 Working Tree Entries:** `152` modified/untracked entries (all preserved; checkpoint backed up to `scratch/pre_phase_h04_backup/` including `branch.txt`, `head.txt`, `git_status.txt`, `timestamp.txt`, `backend_package.json`, `backend_package-lock.json`, and `backend_Dockerfile`).

---

## 1. Current Runtime Inventory

| File / Environment | Current Runtime | Status |
|---|---|---|
| Host Development Machine | `Node.js v24.18.0` / `npm 11.16.0` | Maintenance LTS (EOL `2028-04-30`) |
| `backend/Dockerfile` | `FROM node:20-alpine` | **EOL (`2026-04-30`) — Upgrade required** |
| `frontend/Dockerfile` | `FROM node:18-alpine AS builder` | **EOL — Upgrade required** |
| `backend/package.json` | No `"engines"` field | Add `"node": ">=24.0.0"` |
| `docker-compose.yml` | Builds `./backend` and `./frontend` Dockerfiles (`mongo:7`, `redis:7-alpine`) | Inherits updated Dockerfiles (DB topology untouched) |
| `docker-compose.loadtest.yml` | Builds `./backend` Dockerfile (`mongo:8.0`, `redis:7-alpine`) | Inherits updated backend Dockerfile |
| CI Workflows (`.github/`) | None present in repo | N/A |
| `firebase-admin` | `^13.10.0` (legacy namespaced API) | Upgrade to `^14.7.0` (modular subpath API!) |

---

## 2. Firebase Admin SDK Usage Inventory

Repository-wide scan confirmed **all** Firebase Admin imports route through [`backend/config/firebase.js`](file:///<workspace>/backend/config/firebase.js):

- `backend/config/firebase.js` — imports `firebase-admin`, loads service account from `FIREBASE_SERVICE_ACCOUNT_JSON` or `FIREBASE_SERVICE_ACCOUNT_PATH`, calls `admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })`.
- `backend/services/authService.js` — 4 calls to `admin.auth().verifyIdToken(idToken)` (`firebasePhoneAuth`, `firebaseGoogleAuth`, `firebaseGoogleVerifyOtp`, `firebaseGoogleResendOtp`).
- Test suites mocking `admin.auth().verifyIdToken`: `googleOtp.test.js` (4), `phaseA.test.js` (1), `phaseF03SessionRevocation.test.js` (4).
- **Firestore, Storage, Realtime Database, and Instance ID are NOT imported or used anywhere in IRA.**

---

## 3. H-03 Security Baseline

- **Production (`--omit=dev`):** `0` critical, `0` high, **`10` moderate** (8 in `firebase-admin@13.10.0`/`uuid@9` cluster + 2 in `swagger-jsdoc@6.2.8`/`glob@7.1.6`).
- **All (incl. `devDependencies`):** `0` critical, `0` high, **`27` moderate** (adds 17 Jest 29 / `glob@7.1.6` dev-only moderates).
