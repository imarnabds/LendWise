# IRA — Phase H-10 Secret-Scan Accounting & Reconciliation

**Date:** 2026-12-22  
**Script:** `scratch/h10_secret_scan_reconcile.js` *(zero secret values printed)*

---

## 1. Reconciliation of H-09 `420 + 41 = 461` vs `462`

In H-09, the scan script skipped files matching `if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;` **without counting them in a reported bucket**, creating a 1-entry gap (`420 + 41 = 461` vs `462`).

In H-10, explicit bucket accounting reconciles **100.00%** of entries with **0 unaccounted paths**:

| Bucket | H-10 Count | Details |
|---|---:|---|
| Text files scanned | **`432`** | Full content regex scan (private keys, AWS, Google, Slack, OpenAI, `mongodb+srv` creds, Bearer JWTs, old HA test strings) |
| Binary / lock / archive skipped | **`41`** | `.png`, `.jpg`, `.webp`, `.ico`, `.svg`, `.woff2`, `.pdf`, `.xlsx`, `.lock`, etc. |
| Oversized (`> 1 MiB`) skipped | **`0`** | — |
| Missing or directory skipped | **`0`** | — |
| **Accounted Sum** | **`473`** | **Exact match with `totalUallLines: 473`** |

## 2. Source & Build Artifact Findings

- **`.env` files in Git status:** **`0`** (excluded; `.env.ha-test.example` contains placeholders only).
- **Source content secret hits:** **`0` (`contentHits: []`)**.
- **`frontend/dist` build artifact scan (`50` files):**
  - **`1` match:** `frontend/dist/assets/GoogleAuthModal-D3mTHzTT.js` → rule `google_api_key` (`AIza...`).
  - **Honest Assessment:** Firebase Web Client API keys (`VITE_FIREBASE_API_KEY`) are **public client-side identifiers** intentionally bundled into browser SPAs — NOT server secrets. **Required owner control:** restrict this key in Google Cloud Console via HTTP referrer allowlist to authorized staging/production domains only and restrict enabled APIs to Identity Toolkit/Firebase Auth.
  - Zero server private keys, JWT secrets, SMTP passwords, or MongoDB URIs exist in `frontend/dist`.
