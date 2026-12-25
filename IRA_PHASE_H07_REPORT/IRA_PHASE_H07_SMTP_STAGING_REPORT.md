# IRA — Phase H-07 SMTP Staging Integration Report

**Date:** 2026-12-22  
**Overall Status:** **`EXTERNALLY BLOCKED`** *(no dedicated transactional staging SMTP account or IRA-owned domain provisioned; personal `smtp.gmail.com` in local `backend/.env` intentionally NOT invoked)*

---

## 1. Current Verified State

- **Locally Tested Only (Phase H-05/H-06 Mailpit SMTP sink):**
  - Password-reset flow (`POST /api/auth/forgot-password` → `POST /api/auth/reset-password`) captured end-to-end with account-enumeration-safe response message.
  - Branded **IRA** HTML email templates implemented in [`backend/services/emailService.js`](file:///<workspace>/backend/services/emailService.js) with HTML escaping (`escapeHtml`) against injection.
  - OTP/reset URL redaction and fail-closed production guards in place.
- **External Owner Action Required:**
  - Provision dedicated transactional provider (**AWS SES, Postmark, Resend, Brevo, or SendGrid**).
  - Configure IRA-owned sending domain with verified **SPF, DKIM, and DMARC** DNS records.
  - Configure staging env vars (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) in secrets manager.
  - Verify real inbox delivery and inspect raw message headers for `spf=pass`, `dkim=pass`, `dmarc=pass`, TLS encryption, and zero OTP/reset-token leakage in logs.

---

## 2. Documented Architectural Follow-Up (No Silent Rewrite)

`emailService.js` currently sends mail synchronously via **Nodemailer in a single attempt** per request. For production scale and transient provider blips, plan a future **durable email queue/worker** (e.g., BullMQ / Redis-backed queue or managed queue with exponential backoff, dead-letter queue, and delivery metrics) as a dedicated post-staging enhancement. This phase intentionally preserves the existing Nodemailer integration without adding an unapproved queue dependency.
