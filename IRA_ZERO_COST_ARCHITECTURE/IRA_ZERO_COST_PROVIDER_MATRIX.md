# IRA — Strict \$0/Month Free-Tier Provider Matrix (Verified Current Terms)

**Date:** 2026-12-22  
**Hard Ceiling:** **`$0.00 / month`** *(overrides all earlier paid M10+/managed-HA recommendations)*  
**Status:** Research verified via live provider documentation; **zero accounts created, zero billing attached, zero deployments executed.**

---

| Component | Provider | Free Monthly Allowance | Storage / Bandwidth / Req Limits | Sleep / Pause / Reclamation | Payment Card Required? | Auto-Charge on Overage? | Hard Limit / Exhaustion Behavior | Strict \$0 Verdict |
|---|---|---|---|---|:---:|:---:|---|:---:|
| **Frontend** | **Cloudflare Pages Free** (`*.pages.dev`) | Permanent \$0 | **Unlimited** static bandwidth & requests; `500` builds/mo (`1` concurrent); `20,000` files, `25 MiB`/file; Dynamic Functions `100k` req/day | None | **No** | **No** | Build queue / hard daily cap on Functions | **APPROVED (\$0)** |
| **Backend Compute (Primary Option)** | **Oracle Cloud Always Free** (ARM A1) | `2` OCPUs, `12 GB` RAM *(updated from old 4/24)*, `200 GB` Block Vol, `10 TB`/mo egress + `2` AMD micro VMs | `1,500` OCPU-hr / `9,000` GB-hr per month | **Reclaims idle VM** if 95th pct CPU, net, AND mem ALL `< 20%` for 7 consecutive days | **Yes** *(identity check only; prepaid/virtual blocked; PAYG exempts idle reclaim but risks charges)* | **No** on pure Always-Free; **Yes** if upgraded to PAYG | Free tier capped; `"Out of host capacity"` common | **CONDITIONAL (Card Required — Flagged!)** |
| **Backend Compute (No-Card Fallback)** | **Owner-Controlled Local Hardware + Cloudflare Tunnel Free** | Permanent \$0 | Hardware-limited; Tunnel free | Depends on host uptime / power / ISP | **No** | **No** | Host offline = pilot offline | **APPROVED (\$0, Zero-Card)** |
| **Database** | **MongoDB Atlas Free (M0)** | Permanent \$0 (`1` cluster/project) | `512 MB` data+indexes, `100 ops/sec`, `500` conns, `~10 GB`/wk transfer; **supports ACID transactions** | **Auto-pauses after `30` days** of zero connections *(EOL resume risk)* | **No** | **No** | Hard throttle / reject writes above 512 MB; **NO native backups/PITR** | **APPROVED (\$0 Pilot)** |
| **Redis (Cache + Rate Limit)** | **Self-hosted on free VM** (`2` separate Docker containers) | \$0 (uses VM RAM) | `128 MB` (`allkeys-lru`) + `64 MB` (`noeviction`) | Same as host VM | None (local to VM) | **No** | Memory cap enforced; **single-VM = NO independent HA** | **APPROVED (\$0 Pilot)** |
| **Email (SMTP)** | **Brevo Free** | Permanent \$0 | **`300` emails/day** (no rollover), `100,000` contacts; **"Sent with Brevo" footer** | None | **No** | **No** | Excess transactional: up to `1,000` queued, remainder **dropped** | **APPROVED (\$0 Pilot)** *(domain note below)* |
| **Auth** | **Firebase Spark Plan** | Permanent \$0 | `50,000` MAU (Email/Password, Google, Anonymous); **Phone SMS OTP UNAVAILABLE** | None | **No** | **No** *(SMS requires Blaze PAYG)* | Hard block on Spark-unsupported features (SMS) | **APPROVED (\$0: Google + Email/Pass ONLY)** |
| **Monitoring** | **Self-hosted Prometheus** + optional **Grafana Cloud Free** | Permanent \$0 | Local: `14d` / `1 GB` disk; Grafana Cloud Free: `10k` series, `50 GB` logs/traces/profiles, `3` users, `14d` retention | None | **No** | **No** | Grafana Free throttles/drops excess (no auto-bill) | **APPROVED (\$0)** |
| **Backups (Offsite)** | **Cloudflare R2 Free** *(10 GB, 1M Class A, 100M Class B)* | 10 GB-mo free allowance | `10 GB` storage, zero egress | None | **Yes — PAYG subscription REQUIRED** | **YES — NO hard cutoff!** (`$0.015–$0.0185`/GB-mo) | Automatically bills card on overage | **EXCLUDED under strict \$0 / no-card rule!** |
| **Backups (No-Card Option)** | **Local 200 GB encrypted volume (`AES-256-GCM + HMAC`) + owner-controlled free offsite sync** | \$0 | Up to free disk / owner's existing free storage quota | Host-dependent | **No** | **No** | Alert `IRABackupLocalOnlyBreakGlass` stays visible while `scope="local_only"` | **APPROVED (\$0, Honest Labeling)** |

---

## Key Provider Warnings Caught (Do NOT Ignore!)

1. **Cloudflare R2 is NOT a no-card sandbox:** Enabling R2 attaches a credit card under PAYG with **no hard cutoff**. Excluded under the strict \$0 no-auto-charge policy unless the owner explicitly approves card attachment later.
2. **Oracle Cloud Always Free requires a credit/debit card** for identity verification AND reclaims idle ARM A1 instances after 7 days (`< 20%` CPU/net/mem). Owner must decide whether to pass Oracle's card check **or** start on zero-card owner-controlled hardware + Cloudflare Tunnel Free.
3. **Firebase Phone SMS OTP is NOT free:** Spark Plan blocks Phone SMS completely; enabling SMS requires Blaze PAYG billing. Use **Google Sign-In + Email/Password + IRA's email OTP** over Brevo Free instead.
4. **Brevo Free custom domain:** Authenticating SPF/DKIM/DMARC works on Brevo Free **if you already own a domain**. Without buying a domain (\$0 policy), use a verified single sender address on Brevo Free and accept **reduced deliverability / spam-folder risk** (plus mandatory `"Sent with Brevo"` footer). Do **NOT** use personal Gmail SMTP.
