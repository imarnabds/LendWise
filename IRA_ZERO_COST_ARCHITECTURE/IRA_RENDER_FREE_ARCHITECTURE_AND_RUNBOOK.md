# IRA — Render Free Backend Architecture & Pilot Runbook (\$0/Month)

**Date:** 2026-12-22  
**Status:** **CONFIG READY — NOT DEPLOYED** *(awaiting owner release commit & account setup)*  
**Cost Ceiling:** **`$0.00 / month`** *(Pilot / Testing ONLY — NOT always-on, NOT production-grade)*

---

## 1. Verified Render Free Web Service Limits

| Limit | Value | Architectural Implication |
|---|---|---|
| **RAM / CPU** | **`512 MB` RAM**, `< 1` dedicated CPU | Keep `MONGO_MAX_POOL_SIZE=15`, single Node.js 24 process, no workers. |
| **Instance Hours** | **`750` free hrs/mo** shared across workspace | **Create ONE backend service only** (never create duplicate staging+prod free services that exhaust the 750-hr pool). |
| **Idle Sleep** | Spins down after **`15` min** without inbound traffic | Cold start takes **`~60 s`**. **Do NOT send artificial keep-alive pings.** |
| **Outbound SMTP** | **Ports `25`, `465`, `587` BLOCKED on Free** | Uses **Brevo HTTPS REST API** (`https://api.brevo.com/v3/smtp/email` via `BREVO_API_KEY`) — **implemented & tested in `emailService.js`!** |
| **Filesystem** | Ephemeral (wiped on sleep/redeploy) | **No persistent local files**, no local backup cron, no local log retention reliance. |
| **Auto-Upgrade** | Disabled | Never upgrade to paid compute automatically; monitor monthly hours, RAM & egress in Render dashboard. |

## 2. Companion \$0 Stack

- **Frontend:** Cloudflare Pages Free (`https://<project>.pages.dev`, no card, unlimited static bandwidth). Set `CORS_ORIGINS` & `FRONTEND_URL` **strictly** to that exact origin.
- **Database:** MongoDB Atlas M0 Free (`512 MB`, `100 ops/s`, `500` conns, **supports ACID transactions**, pauses after 30d idle, no native backups). Verify `hello.setName != null` & transaction commit/abort before enabling pilot payments.
- **Email:** Brevo Free via **HTTPS API** (`BREVO_API_KEY`, `300/day` hard cap, no card, mandatory `"Sent with Brevo"` footer).
- **Auth:** Firebase Spark Plan (**Google + Email/Password + IRA email OTP ONLY**; Phone SMS OTP requires Blaze billing and stays disabled).
- **Redis:** Optional — on a single Render Free instance without a free external Redis, cache silently disables and rate limiting uses bounded process-local memory (`10,000` keys/instance; single instance = consistent in-process).
- **Scheduled Backups:** **NOT on Render Free.** Run `infra/scripts/backup_encrypt_verify.sh` (`AES-256-GCM + independent HMAC`, `32B` keys offline) from a **separate authorized free scheduler** (e.g., owner hardware cron or GitHub Actions schedule on a private repo within free minutes) writing encrypted archives to owner-controlled free storage.

## 3. Socket.IO Sleep / Cold-Start Behavior

- Frontend/mobile clients already enable Socket.IO automatic reconnection (`reconnection: true`).
- When Render wakes from idle sleep (`~60 s`), initial HTTP/WSS handshakes wait for boot and reconnect cleanly; test post-sleep reconnection once deployed.

## 4. Exact Render Free Setup Steps (Owner Action)

1. Commit approved PR 1–5 (including `render.yaml` & `backend/services/emailService.js` Brevo HTTPS transport).
2. Connect Git repo in Render Dashboard → **New Blueprint** (or Web Service) using [`render.yaml`](file:///<workspace>/render.yaml):
   - Plan: **Free** (confirm `$0/mo`, **no** paid plan selected).
   - Root Directory: `backend` | Build: `npm ci --omit=dev` | Start: `npm start` | Health Check: `/api/health`.
3. Set all `sync: false` secrets from [`.env.render-free.example`](file:///<workspace>/.env.render-free.example) in Render Environment (never in Git).
4. Monitor memory (`< 512 MB`), cold starts, workspace instance hours (`<= 750/mo`), and external bandwidth.
5. Verify post-deploy: `/api/health` (`200`), CORS rejects unauthorized origins, Atlas M0 transaction commit/abort, Brevo HTTPS password-reset email delivery (`api.brevo.com`), Google sign-in on Firebase Spark, Socket.IO reconnect after `15`-min idle sleep.
