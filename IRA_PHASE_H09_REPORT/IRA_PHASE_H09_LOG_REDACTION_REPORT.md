# IRA — Phase H-09 5xx Log PII Redaction Report

**Date:** 2026-12-22  
**Evidence Label:** **Implemented & Verified** *(scoped to `redactSensitive()` & Winston redaction path — NOT a claim of global zero-PII logging)*

---

## 1. Changes Implemented

Updated [`backend/config/security.js`](file:///<workspace>/backend/config/security.js):
- Extended case-insensitive `SENSITIVE_KEY_PATTERN` to include `email`, `phone`, `mobile`, `mobileOrEmail`, `borrowerPhone`, `lenderPhone`, `contactEmail`, `contactPhone`, `recipient`, and `to` (alongside all existing password/token/OTP/secret/cookie/apiKey fields).
- Added `redactSensitiveString()` to mask inline email addresses (`[REDACTED_EMAIL]`) and 10–15 digit phone-like sequences (`[REDACTED_PHONE]`) inside string-serialized diagnostic messages so JSON/string serialization cannot bypass key-based redaction.
- Added `WeakSet` circular-reference protection (`[CIRCULAR]`) in `redactSensitive()` so self-referential objects cannot cause stack overflow during error logging.
- Preserved `getJwtSecret()` and `getOtpSecret()` unchanged.

## 2. Automated Test Verification

Verified in [`backend/tests/phaseH09Hardening.test.js`](file:///<workspace>/backend/tests/phaseH09Hardening.test.js):
- Root-level `email`, `PHONE` (mixed-case), `MobileOrEmail` (mixed-case) redacted.
- Existing `password`, `idToken`, `otp` redacted.
- Nested `profile.contactEmail` & `profile.borrowerPhone` redacted.
- Arrays containing contact objects and raw strings redacted.
- String-serialized `errorDetail` containing inline email & phone redacted.
- Circular object safely returns `[CIRCULAR]`.
- Diagnostic fields `statusCode`, `errorCode`, `method`, and `path` preserved cleanly.

## 3. Untested Logging Paths (Honest Boundary)

- Raw Nginx/load-balancer access logs (template `ira_safe` omits headers & query strings, not tested with live PII URLs).
- Third-party provider SDK internal debug output (Firebase Admin / Nodemailer verbose transport logs if enabled externally).
- Direct `console.log`/`console.error` calls outside Winston logger if added in future code.
- Free-text user notes/names (`notes`, `borrowerName`) remain unredacted unless matching email/phone regexes.
