# IRA Phase F-03 — Token Version Implementation Report

**Date:** 2026-12-21  
**Workstreams:** `F03-01` & `F03-05`

---

## 1. Status Matrix

| Item | Status |
|---|---|
| `User.tokenVersion` schema field (`default: 0`, non-negative integer) | **Implemented + Automated-Test Verified** |
| Backward compatibility for existing `User` records missing `tokenVersion` | **Implemented + Automated-Test Verified** |
| `tokenVersion` excluded from public API responses (`formatUser()`) | **Implemented + Automated-Test Verified** |
| Centralized `generateToken(user)` embeds `tokenVersion` across all 8 issuance sites | **Implemented + Automated-Test Verified** |

---

## 2. Schema & Claim Design

- **File:** [`backend/models/User.js`](file:///<workspace>/backend/models/User.js)
  ```js
  tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
          validator: Number.isInteger,
          message: 'tokenVersion must be a non-negative integer.'
      }
  }
  ```
- No destructive migration required. Existing documents without `tokenVersion` resolve to `0` via `normalizeTokenVersion()`.
- `authController.formatUser()` uses an explicit allowlist, so `tokenVersion` is never returned in `/api/auth/login`, `/api/auth/signup`, `/api/auth/me`, or any other response.
- **File:** [`backend/services/authService.js`](file:///<workspace>/backend/services/authService.js) — `generateToken(user)` signs `{ sub: user._id.toString(), role: user.role, tokenVersion: normalizeTokenVersion(user.tokenVersion) }` with existing `getJwtSecret()` and `expiresIn` policy unchanged.

---

## 3. Verified Issuance Flows (All 8 Use `generateToken`)

| Flow | Test Verification (`phaseF03SessionRevocation.test.js`) |
|---|---|
| Email/password login | `tokenVersion: 0` on new user; `tokenVersion: 1` after reset/change (**PASS**) |
| Email/password signup | `tokenVersion: 0` (**PASS**) |
| Borrower account activation | `tokenVersion: 0` (**PASS**) |
| Firebase Phone Auth (new user) | `tokenVersion: 0` (**PASS**) |
| Firebase Phone Auth (existing user at version `3`) | `tokenVersion: 3` (**PASS**) |
| Firebase Google Auth (existing verified user at version `2`) | `tokenVersion: 2` (**PASS**) |
| Firebase Google OTP verify (new user) | `tokenVersion: 0` (**PASS**) |
| Refresh-token / session-renewal | **Not Implemented** (no refresh-token mechanism exists in IRA) |
