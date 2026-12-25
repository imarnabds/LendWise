# IRA — Phase H-10 Logging & Privacy Boundary Audit

**Date:** 2026-12-22  
**Global Zero-PII Claim:** **NOT claimed** — every logging boundary is classified explicitly below.

---

## 1. Logging Boundary Classification Matrix

| Logging Path | Classification | Exact Evidence / Notes |
|---|---|---|
| Winston structured logger (`backend/utils/logger.js` + `redactSensitive()`) | **Verified Redacted** | Case-insensitive key redaction (`password`, `token`, `otp`, `secret`, `email`, `phone`, `mobile`, `mobileOrEmail`, `borrowerPhone`, `lenderPhone`, `recipient`, `to`), inline email/phone string masking, Bearer JWT & URL token masking, circular ref protection (`phaseH09Hardening.test.js`). |
| Rate-limit Redis keys & `[RATE_LIMIT_DEGRADED]` logs | **Verified Safe by Omission** | Account IDs hashed via HMAC-SHA256 (`hashAccountKey()`); warning logs emit store prefix & reason only (`phaseH07Resilience.test.js`). |
| Payment 5xx error metadata (`errorHandler.js`) | **Verified Redacted** | Passes `req.body` through `redactSensitive()`; keeps `statusCode`, `errorCode`, `method`, `path`, `user.id`. |
| `backend/routes/dial2verify.js` (`console.log` lines 35, 37, 79, 86) | **Requires Configuration / Cleanup** | Prints raw `cleanPhone` / `callerPhone` directly via `console.log`, bypassing Winston — **confirmed NOT mounted in `backend/server.js`** (unreferenced legacy file). Delete or route via Winston before ever mounting. |
| Standalone root scripts (`backend/find_lender.js`, `debug_full.js`, `inspect_db.js`, `test_soft_delete.js`, etc.) | **Requires Configuration / Exclude from Runtime** | CLI-only dev diagnostic scripts printing emails/phones/names/URIs; excluded from Express request pipeline (`server.js`). Do not run on prod logs. |
| Nginx access log (`ira_safe` in `infra/nginx.production.conf`) | **Verified Safe by Omission** | Logs `$remote_addr`, time, `$request_method`, `$uri` (no query string), `$status`, bytes, latency; omits `Authorization`, cookies, and query tokens. |
| Managed L7 Load Balancer logs | **External Provider Dependent** | Must configure equivalent header/query-string redaction in cloud LB. |
| Firebase Admin SDK / Nodemailer verbose debug logs | **External Provider Dependent / Not Tested** | Never enable `NODE_DEBUG`/`DEBUG=nodemailer*` in staging/production. |
| Free-text `borrowerName`, `notes`, `collateral`, `address` | **Not Tested / Unredacted by Design** | May contain user-entered PII if logged verbatim by future code; avoid logging full loan/user documents. |
