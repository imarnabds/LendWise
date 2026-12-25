# IRA — Phase H-07 Firebase Staging Verification Report

**Date:** 2026-12-22  
**Overall Status:** **`EXTERNALLY BLOCKED`** *(no staging Firebase project or live interactive user-signed ID token provisioned; zero tokens fabricated)*

---

## 1. Current Verified Code State

- **Implemented & Verified:**
  - [`backend/config/firebase.js`](file:///<workspace>/backend/config/firebase.js) uses the `firebase-admin@14.7.0` modular API (`firebase-admin/app`, `firebase-admin/auth`).
  - Fail-closed fallback: when uninitialized, `verifyIdToken()` throws `503` (`app/no-app`) without crashing the rest of the API.
  - Automated unit coverage in `backend/tests/phaseH04Firebase.test.js` covers valid, invalid, expired, revoked, wrong issuer/audience, init failure, and service/network failure cases (using mocks).

---

## 2. Live Staging Validation Checklist (Run Once Owner Provisions Staging Project)

| Step | Check | Status |
|---|---|---|
| 1 | Configure `FIREBASE_SERVICE_ACCOUNT_JSON` (or `_PATH`) in staging secrets manager | **External Owner Action Required** |
| 2 | Add staging HTTPS domain to Firebase Console → Authorized domains | **External Owner Action Required** |
| 3 | Sign in interactively via staging web/mobile client (Google / Phone) to obtain a genuine user-signed ID token | **Blocked** |
| 4 | Send genuine token to `POST /api/auth/firebase-phone` / `POST /api/auth/firebase-google` | **Blocked** |
| 5 | Confirm IRA user resolution, role, profile integrity, IRA JWT issuance & `tokenVersion` | **Blocked** |
| 6 | Confirm `GET /api/auth/me` succeeds with issued IRA JWT | **Blocked** |
| 7 | Confirm expired / revoked / tampered Firebase tokens are rejected with `401` and issue **no** IRA JWT | **Blocked** |

*(No synthetic or forged Firebase ID tokens were created or tested in H-07.)*
