# Free-Tier Pilot Deployment Assumptions & Limitations ($0/Month)

IRA enforces a strict **$0/month** operating ceiling for pilot/evaluation deployment. **No services have been provisioned and no billing information has been entered.**

## Approved $0/Month Stack

| Layer | Provider / Tier | Cost | Key Constraints |
|---|---|---|---|
| Frontend Web | Cloudflare Pages Free (`*.pages.dev`) | $0/mo | Static SPA (`frontend/dist`); fair-use limits |
| Backend API | Render Free Web Service (`render.yaml`) | $0/mo | Sleeps after 15 min idle (~60 s cold start); 512 MB RAM; 750 hrs/mo workspace share; ephemeral disk; outbound SMTP ports 25/465/587 blocked |
| Database | MongoDB Atlas M0 Free (`ira_pilot`) | $0/mo | 512 MB storage cap; pauses after 30 d inactivity; no continuous PITR backups; must verify replica-set transactions before processing payments |
| Authentication | Firebase Spark Free (optional) | $0/mo | Google & email/password only; Phone SMS OTP requires Blaze billing and MUST stay disabled; API runs email/password safely if Firebase Admin env vars are omitted |
| Email | Brevo Free HTTPS REST API | $0/mo | 300 emails/day cap via `BREVO_API_KEY` |
| Redis | Optional | $0/mo | Bounded single-instance local-memory fallback when absent |
| Backups | External free scheduler + owner storage | $0/mo | Encrypted `IRA1` v1 `AES-256-GCM` + `HMAC-SHA256` outside Render Free |

## Database Namespace & Transaction Safety

- Every application database must match `/^ira_[a-zA-Z0-9_-]{1,60}$/` (`ira_dev`, `ira_test`, `ira_staging`, `ira_pilot`, `ira_rs_dev`, `ira_ha_test`, `ira_loadtest`, `ira_backup_src`, `ira_backup_dst`).
- `REQUIRE_TRANSACTIONS` defaults to **`true`** (fail closed with retryable `503 DB_ELECTION_UNAVAILABLE` when MongoDB does not support transactions). Setting `false` is forbidden in `production` and `staging`.

## Pilot-Only Disclaimer

> **Pilot/evaluation stack only.** Do **NOT** operate real-money lending workflows on sleeping free-tier compute or storage without continuous PITR backups solely because automated tests pass.
