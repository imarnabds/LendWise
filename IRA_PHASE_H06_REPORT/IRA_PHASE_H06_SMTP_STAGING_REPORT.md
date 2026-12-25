# IRA Phase H-06 — SMTP Staging Integration Report

**Date:** 2026-12-22  
**Status:** **PENDING — DEDICATED STAGING SMTP PROVIDER REQUIRED** (Mailpit sink verified end-to-end in H-05; configured `backend/.env` credentials not invoked to avoid sending through a personal Gmail account)

---

## 1. Current Configuration Metadata (Zero Secrets Printed)

| Env Key | Observed Value / State | Notes |
|---|---|---|
| `SMTP_HOST` | `smtp.gmail.com` | Personal/dev relay; **not recommended** for transactional SaaS staging/prod |
| `SMTP_PORT` | `587` | STARTTLS |
| `SMTP_SECURE` | `false` | Correct for port `587` (use `true` for port `465`) |
| `SMTP_USER` / `SMTP_PASS` | `<SET>` | Never printed, logged, or invoked during H-06 |
| `SMTP_FROM` domain | `gmail.com` | Replace with verified custom domain sender for SPF/DKIM/DMARC compliance |

## 2. Verified vs Pending Controls

| Control | Status | Evidence |
|---|---|---|
| Password-reset email generation & SMTP dispatch | **VERIFIED (Mailpit sink, H-05)** | `POST /api/auth/forgot-password` → `200` enumeration-safe; captured in `axllent/mailpit:v1.22.3` (`"Reset your IRA password"`). |
| PII-masked logging & zero raw token logs | **VERIFIED** | `emailService.js` masks recipients (`ab***@domain`), never logs OTPs or reset URLs. |
| Fail-closed on SMTP outage in production | **VERIFIED** | `phaseA.test.js`: returns `502` instead of fake success when SMTP fails on Google OTP signup. |
| **Dedicated transactional SMTP provider (TLS + real inbox delivery)** | **PENDING (External Owner Action)** | Requires SES / Postmark / Resend / Brevo staging API/SMTP credentials and a dedicated sending domain. |

## 3. SPF, DKIM & DMARC Validation Checklist (Owner Provisioning)

1. Choose a transactional provider (Amazon SES, Postmark, Resend, or SendGrid) and register a dedicated sending subdomain (e.g., `mail.staging.ira.example`).
2. Add DNS records provided by the vendor:
   - **SPF (`TXT`):** authorize the provider's include mechanism (e.g., `v=spf1 include:amazonses.com ~all`).
   - **DKIM (`CNAME`/`TXT`):** publish all vendor-generated selector keys and wait for DNS verification.
   - **DMARC (`TXT` at `_dmarc.<domain>`):** start with `v=DMARC1; p=quarantine; rua=mailto:dmarc@<domain>; pct=100`, moving to `p=reject` after verifying alignment.
3. Verify delivery to a dedicated staging test inbox (both password-reset and Google OTP emails), inspecting raw headers for `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`.
4. Note retry policy: Nodemailer sends single-attempt synchronously today; for high volume, offload transactional email dispatch to a lightweight durable queue/worker with exponential backoff.
