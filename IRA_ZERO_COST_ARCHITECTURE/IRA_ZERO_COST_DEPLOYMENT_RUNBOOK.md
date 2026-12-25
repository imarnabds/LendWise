# IRA — Strict \$0/Month Free-Tier Pilot Runbook

**Date:** 2026-12-22  
**Status:** **NOT EXECUTED — AWAITING OWNER FREE-TIER SIGN-UPS & AUTHORIZATION**

---

## Step 0 — Owner Decisions Required Before Creating Any Free Account
1. **Compute choice:**
   - *Option A (Zero-Card):* Owner-controlled local hardware + **Cloudflare Tunnel Free** (\$0, no card).
   - *Option B (Identity Card Only):* **Oracle Cloud Always Free** ARM A1 (`2` OCPU / `12 GB` RAM / `200 GB` disk) — note Oracle **requires a credit/debit card for identity check** and reclaims idle ARM VMs after 7 days (`< 20%` CPU/net/mem). Do **NOT** upgrade to PAYG unless you explicitly accept overage risk.
2. **Release prep:** Remediate the `11` frontend `npm audit --omit=dev` advisories and review/commit PR 1–5.
3. **Historical data:** Keep original `microlend` DB (`27017`) and loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) untouched.

## Step 1 — Provision Card-Free Services (\$0, Zero Billing Accounts)
1. **Cloudflare Pages Free:** Connect repo (or direct upload `frontend/dist`) → uses `https://<project>.pages.dev` (unlimited static bandwidth, no card).
2. **MongoDB Atlas Free (M0):** Create `1` M0 cluster (`512 MB` cap, ACID transactions supported, no card). Create least-privilege app DB user; allowlist backend IP.
3. **Firebase Spark Plan:** Stay strictly on **Spark** (do NOT link billing). Enable **Google** + **Email/Password** only (**leave Phone SMS disabled**). Restrict `VITE_FIREBASE_API_KEY` HTTP referrers to `https://<project>.pages.dev/*`.
4. **Brevo Free:** Verify sender address, create SMTP key (`300/day` hard cap, no card). **Do NOT use personal Gmail.**
5. *(Optional)* **Grafana Cloud Free:** No card, `10k` metric series, `14d` retention (send **only** Prometheus metrics — zero financial PII!).

## Step 2 — Launch Free Single-Node Backend
1. Copy `.env.free.example` → `.env.free` (chmod `600`, gitignored) and populate CSPRNG secrets (`>= 32` chars for `JWT_SECRET`), Atlas M0 `MONGO_URI`, Brevo SMTP, Firebase service account JSON, and `*.pages.dev` origin.
2. Run:
   ```bash
   docker compose --env-file .env.free -f docker-compose.free.yml up -d --build
   ```
3. Verify:
   - `docker ps` shows `ira-free-backend`, `ira-free-redis-cache`, `ira-free-redis-ratelimit`, `ira-free-metrics-relay`, `ira-free-prometheus` all healthy.
   - `GET /api/health` returns `200`, `database: "connected"`, `redis: "connected"`.
   - Public reverse proxy blocks `/api/internal/*` (`403`).
   - Prometheus scrapes `backend:5000` privately via `metrics-relay`.

## Step 3 — Pilot Verification Checklist
- [ ] Frontend loads over HTTPS on `*.pages.dev`.
- [ ] Email/password signup + login + password reset via **Brevo Free** (`<= 300/day`).
- [ ] Google Sign-In works via **Firebase Spark** (confirm Phone SMS stays disabled).
- [ ] Create `FLAT_MONTHLY_SIMPLE` loan, record payment, confirm idempotent replay (`200`) and conflict (`409`).
- [ ] Run encrypted backup (`AES-256-GCM + HMAC`, offline 32B keys) and test restore into a disposable DB.
- [ ] Confirm **zero billing accounts attached** across Cloudflare, Atlas, Firebase, Brevo, and Grafana.
