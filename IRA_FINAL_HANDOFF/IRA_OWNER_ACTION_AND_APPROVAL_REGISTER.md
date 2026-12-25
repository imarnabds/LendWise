# IRA — Owner Action & Approval Register

**Date:** 2026-12-22  
**No paid cloud resources provisioned, no commits/pushes made, no deployments executed.**

---

| ID | Decision / Action Required | Type | Priority | Current Status |
|---|---|---|---|---|
| **OWN-01** | Approve cloud provider, region, sizing, and monthly budget for staging & prod (Atlas M10+ 3-node 8.x RS, managed HA + dedicated `noeviction` Redis, ≥ 2 `node:24-alpine` hosts, TLS/WSS LB, CDN, KMS, private Prometheus/Alertmanager, Object Lock backup bucket) | Budget / Provisioning | **Blocker (G1)** | `BLOCKED — Owner Action Required` |
| **OWN-02** | Authorize scoped frontend dependency remediation PR (`11` prod advisories; backend already `0`) | Security / PR | **High** | `BLOCKED — Owner Action Required` |
| **OWN-03** | Review & approve committing PR 1–PR 5 to establish an immutable release SHA (and authorize remote push if desired) | Release Governance | **Blocker (G3/G4)** | `BLOCKED — Owner Action Required` |
| **OWN-04** | Provision dedicated staging & prod Firebase projects, apply Google Cloud HTTP-referrer & API restrictions to `VITE_FIREBASE_API_KEY`, and complete interactive sign-in token check | External Integration | **Blocker (G2)** | `BLOCKED — Owner Action Required` |
| **OWN-05** | Provision dedicated transactional SMTP (SES/Postmark/Resend/Brevo/SendGrid) with verified `SPF`, `DKIM`, `DMARC` on IRA-owned domain (do NOT use personal Gmail) | External Integration | **Blocker (G2)** | `BLOCKED — Owner Action Required` |
| **OWN-06** | Issue finance/product decision on historical `microlend` loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy — original DB untouched) | Finance Governance | **High (Prod)** | `BLOCKED — Owner Action Required` |
| **OWN-07** | Formally approve or revise proposed Atlas targets (`RPO ≤ 5 min`, `RTO ≤ 30 min` — currently unapproved proposals) | SLA / DR Governance | **High (Prod)** | `BLOCKED — Owner Action Required` |
| **OWN-08** | Confirm whether any external legacy H-05/H-06 `AES-256-CBC` backup archives remain retained before retiring legacy restore procedure | DR Governance | Low | `BLOCKED — Owner Action Required` |
| **OWN-09** | Run interactive Android/iOS payment submit/retry QA on emulator/device and update `mobile/eas.json` domains before store builds | Mobile Release | Medium | `BLOCKED — Owner Action Required` |
| **OWN-10** | Issue **explicit written authorization for STAGING deployment** (only after G1–G6 pass) | Deployment Gate | **Blocker (G7)** | `BLOCKED — Owner Action Required` |
| **OWN-11** | Issue **separate explicit written authorization for PRODUCTION deployment** (only after full staging acceptance & sign-offs) | Deployment Gate | **Hard Prod Gate** | `BLOCKED — Owner Action Required` |
