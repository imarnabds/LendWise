# IRA — Phase H-11 Security Configuration Review

**Date:** 2026-12-22  
**Zero secret values printed in this report.**

---

## 1. Local `backend/.env` Hardening Gaps (Do NOT Copy to Staging)

- **`JWT_SECRET`:** Observed **`SET_SHORT_LT_32`** (`< 32` chars). Production/staging validation in `backend/config/security.js` & `validateEnv.js` **will refuse to boot** unless replaced by a CSPRNG `>= 32`-char secret from KMS/Secrets Manager.
- **`OTP_SECRET` & `INTERNAL_METRICS_KEY`:** `MISSING` locally (staging must inject independent CSPRNG values from Secrets Manager).
- **`SMTP_HOST` / `SMTP_FROM`:** `PERSONAL_GMAIL_PROHIBITED` (replace with dedicated transactional provider + SPF/DKIM/DMARC).
- **`REQUIRE_TRANSACTIONS` / `NODE_ENV` / `TRUST_PROXY_HOPS`:** `MISSING` locally (must be `true` / `production` / `1` in staging).

## 2. Public Firebase Web Client API Key Restrictions

The H-10 scan detected the public Firebase Web Client API key (`VITE_FIREBASE_API_KEY`) inside `frontend/dist/assets/GoogleAuthModal-*.js`. **Do NOT remove it** — it is a public browser identifier required by the Firebase Web SDK, **not** a server credential.

### Required Google Cloud Console Configuration (Separate for Staging & Production)
1. **Application Restrictions → Websites (HTTP referrers):**
   - Staging key: allow **only** `https://<staging-domain>/*`.
   - Production key: allow **only** `https://<production-domain>/*`.
   - Remove wildcard/localhost entries from staging/production keys.
2. **API Restrictions → Restrict Key:**
   - Permit **only** APIs required for Firebase Authentication (e.g., Identity Toolkit API, Token Service API, Firebase Installations API if used).
3. **Firebase Console → Authorized Domains:**
   - Add exact staging and production domains separately (no unintended wildcards).
4. **Never** print or reuse the server `FIREBASE_SERVICE_ACCOUNT_JSON` inside frontend env files or builds.

## 3. Repository Secret Hygiene

- H-10 verified **`473 / 473`** expanded files accounted for, **`0`** `.env` files in Git status, and **`0`** source secret hits.
- `docker-compose.ha.yml` uses required `${VAR:?...}` references with placeholder template [`.env.ha-test.example`](file:///<workspace>/.env.ha-test.example).
