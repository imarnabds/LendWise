# IRA — Owner Action & Approval Register

**Updated:** 2026-12-25 (post fresh-history GitHub migration to `imarnabds/LendWise`)
**No paid cloud resources provisioned, no billing activated, no staging/production deployments executed.**

---

| ID | Decision / Action Required | Type | Priority | Current Status |
|---|---|---|---|---|
| **OWN-01** | Approve cloud provider, region, sizing, and monthly budget for staging & prod (or explicitly choose the $0/month pilot option: Atlas M0, Render Free, Cloudflare Pages Free, Firebase Spark, Brevo Free) | Budget / Provisioning | **Blocker (G1)** | `BLOCKED — Owner Action Required` |
| **OWN-02** | Authorize isolated major dependency upgrades (`firebase@13.5.1`, `i18next@27.2.16`, `expo@58` / RN compatibility review). *(Non-breaking frontend `es-toolkit` patched cleanly in this cycle.)* | Security / PR | **High** | `BLOCKED — Owner Action Required` |
| **OWN-03** | Decide product identity strategy: keep or rename `com.lendwise.*` Android/iOS IDs, Expo slugs, EAS project IDs, URL schemes, and npm names *(GitHub fresh-history migration completed 2026-12-25; commit `93b04acdba50703a3e3dd75e9aab256b378a03c7`)* | Release / Store Governance | **High (Store Builds)** | `PARTIAL — GitHub complete; store IDs pending` |
| **OWN-04** | Provision dedicated staging & prod Firebase projects, restrict `VITE_FIREBASE_API_KEY`, and verify live Google sign-in token exchange | External Integration | **Blocker (G2)** | `BLOCKED — Owner Action Required` |
| **OWN-05** | Provision dedicated transactional email provider (e.g., Brevo Free HTTPS API) with verified sender / `SPF`, `DKIM`, `DMARC` (never use personal Gmail) | External Integration | **Blocker (G2)** | `BLOCKED — Owner Action Required` |
| **OWN-06** | Issue finance/product decision on historical `microlend` loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy — original DB untouched) AND installment allocation waterfall rule (`installmentId`) | Finance Governance | **High (Prod)** | `BLOCKED — Owner Action Required` |
| **OWN-07** | Formally approve or revise proposed Atlas targets (`RPO ≤ 5 min`, `RTO ≤ 30 min` — currently unapproved proposals) and backup retention | SLA / DR Governance | **High (Prod)** | `BLOCKED — Owner Action Required` |
| **OWN-08** | Confirm whether any external legacy H-05/H-06 `AES-256-CBC` backup archives remain retained before retiring legacy restore procedure | DR Governance | Low | `BLOCKED — Owner Action Required` |
| **OWN-09** | Authorize & run interactive Android/iOS physical-device QA (`expo-secure-store`, restart recovery, Socket.IO reconnect) and EAS preview builds | Mobile Release | **High (Mobile)** | `BLOCKED — Owner Action Required` |
| **OWN-10** | Issue **explicit written authorization for STAGING deployment** (only after G1–G6 pass) | Deployment Gate | **Blocker (G7)** | `BLOCKED — Owner Action Required` |
| **OWN-11** | Issue **separate explicit written authorization for PRODUCTION deployment** (only after full staging acceptance & sign-offs) | Deployment Gate | **Hard Prod Gate** | `BLOCKED — Owner Action Required` |
