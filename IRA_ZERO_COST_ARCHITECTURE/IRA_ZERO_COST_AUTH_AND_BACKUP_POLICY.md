# IRA — Zero-Cost Auth, Email & Backup Policy

**Date:** 2026-12-22

---

## 1. Authentication Policy (Firebase Spark Free — \$0, No Billing!)

- **Keep:**
  - **Google Sign-In** (free on Firebase Spark up to 50,000 MAU).
  - **Email / Password Sign-In** (free native IRA + `bcrypt@6.0.0` + `tokenVersion` revocation).
  - **IRA Email OTP** (existing `emailService.js` OTP verification over **Brevo Free**, `300/day` cap).
- **Disable / Do NOT Enable:**
  - **Firebase Phone SMS OTP** — requires upgrading to **Blaze PAYG billing** (`$0.01–$0.40+/SMS`). **Do NOT link a Google Cloud Billing account.**
  - Optional future \$0 2FA enhancement (not implemented here to avoid unnecessary churn): TOTP authenticator app (`otplib`) — zero external cost.
- **Google Cloud Console Key Control:** Restrict the public `VITE_FIREBASE_API_KEY` via HTTP referrers to `https://<project>.pages.dev/*` and restrict enabled APIs strictly to Firebase Authentication APIs.

## 2. Email Policy (Brevo Free — 300/day, No Card, No Personal Gmail)

- Provider: **Brevo Free** (`smtp-relay.brevo.com:587`, TLS, `SMTP_SECURE=false` STARTTLS).
- Hard limit: **`300` emails/day** (unused does not roll over; excess transactional queue caps at `1,000` and drops beyond).
- **Zero-dollar domain limitation:** Without purchasing a custom domain, configure a verified sender email on Brevo Free. Accept that inbox deliverability may be lower (and Brevo's footer badge is mandatory on Free). **Never purchase a domain automatically and never use personal Gmail SMTP.**

## 3. Backup Policy (No Card, Zero Overages)

- **Excluded:** Cloudflare R2 Free (**requires credit card + PAYG with NO hard cutoff**).
- **Active \$0 Backup Strategy:**
  - Keep `AES-256-GCM` (`IRA1` v1) + independent `HMAC-SHA256` (`>= 32B` distinct CSPRNG keys stored offline by owner outside Git).
  - Run daily `mongodump` against Atlas M0 Free (`<= 512 MB` compresses tiny!) → encrypt & verify on the free compute volume (`200 GB` Oracle Block Volume or owner hardware).
  - Copy encrypted `.enc` + `.hmac` + `.sha256` files to **owner-controlled free external storage** (e.g., personal offline encrypted drive or existing free storage quota — never unencrypted!).
  - **Honest labeling:** Emit `scope="local_only"` while stored solely on the host VM (do **NOT** fake `scope="offsite_verified"`). `IRABackupLocalOnlyBreakGlass` stays clearly visible as a reminder until an independent offsite copy is verified.
  - **Atlas M0 Free Reminder:** M0 has **no native automated backups or PITR** and **auto-pauses after 30 days of zero connections**.
