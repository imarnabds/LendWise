# IRA Frontend Performance Report (Phase E Final)

## 1. Exact Build Output — Raw, Gzip & Brotli

Command: `npm.cmd run build` (`tsc -b && vite build`, Vite v5.4.21, `3052` modules transformed, completed in `6.45 s`).
Measurements below computed directly from `frontend/dist/assets/` via Node.js `zlib` (`gzip level 9`, `Brotli quality 11`, `1 kB = 1024 B`).

### Entry Bundle Transformation

| Metric | Pre-Phase E Baseline | Post-Phase E Final | Reduction |
|---|---:|---:|---:|
| Main Entry Chunk (`index-*.js`, Vite decimal KB) | `3,119.38 kB` (`index-DATCz8BB.js`) | **`79.62 kB`** (`index-BQJ2Z6EY.js`, **`23.24 kB`** Vite gzip) | **-97.45%** |
| All 36 JS Chunks Combined (`dist/assets/*.js`) | `> 4.4 MB` raw | **`1,321.41 kB` raw / `389.89 kB` gzip / `337.36 kB` Brotli** | — |
| All 12 CSS Chunks Combined (`dist/assets/*.css`) | — | **`85.96 kB` raw / `21.46 kB` gzip / `18.26 kB` Brotli** | — |
| **Total `dist/assets/` Combined** | — | **`1,407.37 kB` raw / `411.35 kB` gzip / `355.62 kB` Brotli** | — |
| Root HTML (`dist/index.html`) | — | **`1.42 kB`** (`0.69 kB` gzip) | Inline SVG favicon |

### Root Cause Eliminated

- Previously, [`OfflinePage.tsx`](file:///<workspace>/frontend/src/pages/OfflinePage.tsx) eagerly imported `logoBase64.ts` (`2,973.4 kB`). Replacing it with `<IraLogo size="lg" />` (`<1 KB` SVG) eliminated ~97.7% of entry JS weight.
- Cross-repository scan (`backend/`, `frontend/`, `mobile/`) confirmed **zero remaining references** to `logoBase64.ts`, `W-logo.png`, `lendwise-logo.png`, `hero-illustration.png`, `login-bg.png`, `login-page.png`, `tablet-dashboard.png`, or `dashboard-preview.png`.

### Complete Chunk Breakdown (`dist/assets/`)

| Chunk | Raw (KiB) | Gzip (KiB) | Brotli (KiB) | Load Strategy |
|---|---:|---:|---:|---|
| `vendor-recharts-DyUM3YnM.js` | `374.44` | `109.40` | `91.55` | Lazy (Dashboard / Reports) |
| `GoogleAuthModal-Z3aiJAZo.js` | `179.09` | `37.64` | `31.88` | Lazy (Firebase auth modal) |
| `vendor-react-D3lkepJx.js` | `169.29` | `55.75` | `49.00` | Shared vendor |
| `vendor-motion-CuYMAcmc.js` | `123.68` | `40.65` | `36.39` | Lazy (animated UI/modals) |
| `Login-BnOvguU_.js` | `102.74` | `30.88` | `27.16` | Lazy (`/login`) |
| `index-BQJ2Z6EY.js` | `85.54` | `22.65` | `19.43` | Eager (entry) |
| `vendor-i18n-BG5GogZM.js` | `63.55` | `21.69` | `19.36` | Shared vendor (EN/BN) |
| `vendor-socket-SYmKJpIj.js` | `40.63` | `12.69` | `11.53` | Realtime Socket.IO |
| `index-BGpFRT3L.css` | `36.90` | `8.21` | `7.25` | Eager (tokens + global) |
| `vendor-icons-wkjfVE70.js` | `28.48` | `5.72` | `4.91` | Shared Lucide icons |
| `AddBorrower-DvfRbQmW.js` | `18.93` | `5.39` | `4.69` | Lazy |
| `PhoneLogin-ZSZMH-PB.js` | `11.56` | `4.42` | `3.87` | Lazy |
| `AddBorrower-CEemGpp2.css` | `11.17` | `2.47` | `2.09` | Lazy |
| `Settings-CI7ihhXl.js` | `10.63` | `3.25` | `2.79` | Lazy |
| `BorrowerMyLoans-BF6PSnme.js` | `10.63` | `3.01` | `2.67` | Lazy |
| `LenderDashboard-BjfOg45U.js` | `10.37` | `3.67` | `3.27` | Lazy |
| `BorrowerList-C_Iw0Z-Z.js` | `10.14` | `2.99` | `2.64` | Lazy |
| `RecordPayment-ITlX4P62.js` | `8.63` | `2.98` | `2.64` | Lazy |
| `BorrowerDashboard-zJmsPm39.js` | `8.41` | `2.49` | `2.18` | Lazy |
| `LendWiseAIBot-D-Sf15mO.js` | `7.82` | `2.60` | `2.26` | Lazy |
| `Reports-DROmb1ta.js` | `6.84` | `2.62` | `2.28` | Lazy |
| `PendingPayments-Bx68n36b.js` | `6.68` | `2.02` | `1.78` | Lazy |
| `UpcomingDues-BmaaqcxW.js` | `6.01` | `2.26` | `2.01` | Lazy |
| `Signup-zqT1G1O2.js` | `4.97` | `1.97` | `1.72` | Lazy |
| `ActivateAccount-ByWOidNb.js` | `4.79` | `1.72` | `1.46` | Lazy |
| `ForgotPassword-DJ4-8rkZ.js` | `4.24` | `1.54` | `1.30` | Lazy |
| `PaymentHistory-NBOPRsj7.js` | `4.21` | `1.59` | `1.40` | Lazy |
| `interest-BHa5wZ3v.js` | `0.82` | `0.48` | `0.41` | Shared `FLAT_MONTHLY_SIMPLE` helper |

*(Plus 19 smaller CSS/JS chunks all `< 7.6 kB` raw — full raw output saved in session verification log.)*

## 2. Unreferenced Legacy Assets on Disk

Safe to delete whenever owner approves (zero code references remain):

- `frontend/src/pages/logoBase64.ts` (`~2.97 MB`)
- `frontend/public/` PNGs (`~9.4 MB`: `lendwise-logo.png`, `hero-illustration.png`, `W-logo.png`, `login-bg.png`, `login-page.png`, `tablet-dashboard.png`, `dashboard-preview.png`)

## 3. Core Web Vitals Targets

| Metric | Target | Status | Reason |
|---|---|---|---|
| Entry JS bundle | Lightweight initial load | **ACHIEVED** (`19.43 kB` Brotli) | Measured directly from build |
| LCP | `≤ 2.5 s` | **BLOCKED (unmeasured)** | Chrome remote debugging (`DevToolsActivePort`) not enabled on host |
| INP | `≤ 200 ms` | **BLOCKED (unmeasured)** | Requires live browser / Lighthouse |
| CLS | `≤ 0.1` | **BLOCKED (unmeasured)** | Requires live browser / Lighthouse |
