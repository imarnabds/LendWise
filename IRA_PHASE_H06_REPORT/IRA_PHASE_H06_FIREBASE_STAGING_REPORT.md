# IRA Phase H-06 — Firebase Staging Authentication Report

**Date:** 2026-12-22  
**Status:** **PENDING — EXTERNAL INTERACTIVE OWNER ACTION REQUIRED** (mocked + malformed-token SDK checks verified; real user-signed interactive ID-token flow not executed headless)

---

## 1. Clearly Distinguished Evidence

| Verification Layer | Status | Evidence |
|---|---|---|
| Modular v14 SDK imports & initialization | **VERIFIED** | `backend/config/firebase.js` uses `firebase-admin/app` + `firebase-admin/auth` (`firebase-admin@14.7.0`, `node:24-alpine`). |
| Real credential-backed SDK init (H-04) | **VERIFIED** | `fileExists: true`, `rsaBits: 2048` (Node 24 OpenSSL 3.5 compatible), `initialized: true`, `hasInitError: false`, `realSdkMalformedTokenCode: "auth/argument-error"`. |
| Unit / mocked integration suite | **VERIFIED (`8/8` + auth suites)** | `tests/phaseH04Firebase.test.js`: valid, invalid, expired, revoked, wrong issuer/audience, init failures (malformed JSON / missing file / unconfigured), network error. |
| **Live user-signed Firebase ID token (interactive Google / Phone OTP)** | **PENDING (External Blocker)** | Requires an interactive browser/mobile Firebase Auth sign-in against the staging Firebase project. No token was fabricated. |

---

## 2. Exact Staging Verification Procedure (Owner / QA Checklist)

1. Provision a dedicated **staging Firebase project** (separate from production) and store its service-account JSON in the cloud secrets manager (`FIREBASE_SERVICE_ACCOUNT_JSON`, RSA `>=2048`-bit).
2. Configure staging frontend (`VITE_FIREBASE_*`) and mobile env vars to point at the staging Firebase project, and add the staging domain to Firebase Console → Authentication → Authorized Domains.
3. Deploy IRA backend to staging (`node:24-alpine`) and confirm startup log emits: `Firebase Admin SDK (modular v14) initialized successfully`.
4. Sign in interactively with a staging Google/Phone test account to obtain a genuine user-signed ID token.
5. Submit to `POST /api/auth/firebase-google` (or `/api/auth/firebase-phone`) and verify:
   - HTTP `200`/`201` with IRA JWT containing `tokenVersion`.
   - Subsequent `GET /api/auth/me` returns `200` with matching role/profile.
6. Repeat with an **expired** token (`>1 h`), a **revoked** token (after `revokeRefreshTokens`), and a **malformed** token — verify all reject with `>=400` and **zero** IRA JWT issued.
