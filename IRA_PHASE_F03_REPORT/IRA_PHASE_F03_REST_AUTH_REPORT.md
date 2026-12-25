# IRA Phase F-03 — REST Authentication Report

**Date:** 2026-12-21  
**Workstream:** `F03-02`  
**File:** [`backend/middleware/auth.js`](file:///<workspace>/backend/middleware/auth.js)

---

## 1. Enforcement Flow

1. Extracts `Authorization: Bearer <token>` header; rejects missing header with `401`.
2. Verifies JWT signature & expiration using `getJwtSecret()`.
3. Extracts `userId = decoded.sub || decoded.id` and validates `mongoose.Types.ObjectId.isValid(userId)`.
4. Interprets missing/null `decoded.tokenVersion` as `0` (legacy JWT compatibility); rejects non-integer or negative values with safe generic `401`.
5. Queries MongoDB with minimal projection:
   `User.findById(userId).select('role tokenVersion').lean()`
   — **Zero caching**, guaranteeing immediate revocation across every authenticated request.
6. Rejects missing or deleted users with generic `401` (`'Invalid or expired token.'`).
7. Compares `claimVersion !== normalizeTokenVersion(user.tokenVersion)`; rejects mismatches with generic `401` without revealing internal version details.
8. Sets `req.user = { id: user._id.toString(), role: user.role }` from authoritative DB state (never trusting client-supplied role/userId/version).

---

## 2. Verification Summary

| Scenario | Result |
|---|---|
| Legacy JWT without `tokenVersion` accepted at version `0` | **Automated-Test Verified (PASS)** |
| Legacy JWT rejected (`401`) after `tokenVersion` incremented | **Automated-Test Verified (PASS)** |
| Legacy `User` doc missing `tokenVersion` field stays compatible | **Automated-Test Verified (PASS)** |
| Wrong `tokenVersion` claim rejected (`401`) | **Automated-Test Verified (PASS)** |
| Missing/non-existent user rejected (`401`) | **Automated-Test Verified (PASS)** |
| Deleted user rejected (`401`) | **Automated-Test Verified (PASS)** |
| Malformed / expired JWT rejected (`401`) | **Automated-Test Verified (PASS)** |
| Role-based authorization (`403`) preserved | **Automated-Test Verified (PASS)** |
| Generic `401` omits `tokenVersion` internals | **Automated-Test Verified (PASS)** |
