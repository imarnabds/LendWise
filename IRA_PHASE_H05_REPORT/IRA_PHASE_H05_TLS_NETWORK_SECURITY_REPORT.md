# IRA Phase H-05 — TLS, Reverse Proxy, Network Security & SMTP Readiness Report

**Date:** 2026-12-22  
**Configs:** [`infra/nginx.production.conf`](file:///<workspace>/infra/nginx.production.conf) (production template), [`infra/nginx.ha-test.conf`](file:///<workspace>/infra/nginx.ha-test.conf) (local self-signed TLS 1.2/1.3 test proxy).  
**Cert & Key Safety:** Disposable self-signed cert & Mongo keyfile generated strictly in `scratch/h05_secrets/` (outside Git — never committed).

---

## 1. Live TLS & Reverse-Proxy Verification (`scratch/h05_ha_tests.js test-security`)

| Control | Evidence | Result |
|---|---|---|
| **HTTP → HTTPS 301 Redirect** | `http://127.0.0.1:8090/api/health` → `301`, `Location: https://127.0.0.1:8443/api/health` | **PASS** |
| **TLS 1.2 Accepted** | `tls12Protocol: "TLSv1.2"`, HTTP `200` | **PASS** |
| **TLS 1.3 Accepted** | `tls13Protocol: "TLSv1.3"`, HTTP `200` | **PASS** |
| **TLS 1.1 Rejected** | Handshake rejected by Nginx (`ssl_protocols TLSv1.2 TLSv1.3`) | **PASS** |
| **HSTS & Security Headers** | `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` *(note below)* | **PASS** |
| **External `/api/internal/metrics` Blocked** | Via HTTPS proxy (even WITH valid key!): **`403 Forbidden`** | **PASS** |
| **Direct Unauth `/api/internal/metrics` Rejected** | Direct to `ira-ha-node-a:5201` without key: **`401 Unauthorized`** | **PASS** |
| **Direct Auth `/api/internal/metrics` Allowed** | Valid `X-Internal-Metrics-Key`: **`200 OK`** (`redis.mode: "sentinel"`, `mongo.setName: "ira-ha-rs0"`, `mongo.hostCount: 3`) | **PASS** |
| **Request Body Size Limit (`1m`)** | `1.2 MB` POST rejected by Nginx with **`413 Request Entity Too Large`** | **PASS** |
| **Spoofed `X-Forwarded-For` Defense** | Nginx overwrites `X-Forwarded-For` with `$remote_addr`; Express runs `TRUST_PROXY_HOPS=1` | **PASS** |
| **Secure WebSocket (`WSS`) Upgrade** | Authenticated Socket.IO connected over `wss://127.0.0.1:8443` | **PASS** |
| **Access Log Redaction** | Custom `ira_ha_safe` log format omits `Authorization`, cookies, and query strings | **PASS** |

> [!NOTE]
> **Duplicate Header Finding & Fix:** Live inspection revealed both Helmet and Nginx emitted `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options` (`SAMEORIGIN, DENY`), and `Referrer-Policy` (`no-referrer, strict-origin-when-cross-origin`). Updated [`infra/nginx.production.conf`](file:///<workspace>/infra/nginx.production.conf) with `proxy_hide_header` for those four headers so browsers receive a single authoritative value.

---

## 2. SMTP Staging Readiness (Mailpit Local Sink — `axllent/mailpit:v1.22.3`)

- `POST https://127.0.0.1:8443/api/auth/forgot-password` → **`200 OK`**, enumeration-safe message: `"If an account exists for this email, password reset instructions will be sent."`
- Captured in Mailpit API (`http://127.0.0.1:8025/api/v1/messages`): **`1` message**, `passwordResetEmailCaptured: true`, subject **`"Reset your IRA password"`**.
- Zero external emails sent; zero reset tokens logged.

---

## 3. Firebase Staging Verification Procedure (No Secrets Exposed)

1. Configure staging `FIREBASE_SERVICE_ACCOUNT_JSON` (RSA `>=2048`-bit) in secrets manager (never in Git).
2. Confirm startup logs show `Firebase Admin SDK (modular v14) initialized successfully` and `node >= 24`.
3. Sign in interactively as a staging test user via Google Sign-In / Phone OTP on web or mobile to obtain a real user-signed Firebase ID token.
4. POST the signed token to `/api/auth/firebase-google` (or `/api/auth/firebase-phone`) and verify: `200`/`201`, IRA JWT minted with `tokenVersion: 0`, and subsequent `/api/auth/me` succeeds.
5. Repeat with an expired/revoked token and verify `>=400` with no JWT issued.
*(Status: **Real live user-signed token remains UNVERIFIED** pending interactive staging QA; malformed-token rejection + credential init verified in H-04.)*
