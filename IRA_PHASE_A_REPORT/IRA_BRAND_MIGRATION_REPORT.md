# IRA — BRAND MIGRATION REPORT

**Official Brand:** **IRA**  
**Previous Public Names:** `LendWise`, `Lendwise`, `MicroLend`, `মাইক্রোলেন্ড`  
**Execution Date:** 2026-12-21

---

## 1. Inventory Summary

- **Pre-migration scan** (excluding `node_modules`, `.git`, `dist`, `logs`, audit folders, `.env`, lockfiles): **103 files** contained `lendwise`, `microlend`, or `মাইক্রোলেন্ড`.
- **Post-migration scan:** **85 files** remain — **all remaining references are intentionally preserved internal identifiers** (package names, Android/iOS bundle IDs, DB URIs, env keys, custom DOM event names, import paths, `INSECURE_SECRETS` blocklist, Docker service names, and legacy debug scripts).

---

## 2. Customer-Facing Files Updated to IRA

### Web Frontend
- `frontend/index.html` — `<title>IRA</title>`, inline SVG **IRA** favicon, meta description.
- `frontend/src/pages/Landing.tsx` — Navbar wordmark, footer wordmark, mock dashboard title, platform description, copyright (`© 2026 IRA`), all 4 info modals (`About IRA`, Privacy, Support, Platform Guide).
- `frontend/src/components/HeroSection.tsx` — Header logo text & alt text.
- `frontend/src/components/LoginForm.tsx` — `Join IRA`.
- `frontend/src/components/Sidebar.tsx` — Wordmark & alt text.
- `frontend/src/components/GoogleAuthModal.tsx` — Welcome toast & role selection prompt.
- `frontend/src/components/AIBot/LendWiseAIBot.tsx` — Display name (`IRA AI`), welcome message, thinking indicator, greeting bubble.
- `frontend/src/components/ErrorBoundary.tsx` — Branded **IRA** recovery screen.
- `frontend/src/pages/Auth/ActivateAccount.tsx` — Branded **IRA** borrower activation page.
- `frontend/src/pages/Lender/AddBorrower.tsx` — Toast copy & secure invite dialog.
- `frontend/src/pages/Lender/Reports.tsx` — Download filenames (`IRA_Financial_Report_*.pdf` / `.xlsx`).
- `frontend/src/services/socket.ts` — Console log text.
- `frontend/src/locales/en.json` — `landing.brandTitle` (`IRA`), `auth.joinAs` (`Join IRA as a {{role}}`).
- `frontend/src/locales/bn.json` — `landing.brandTitle` (`IRA`), `auth.joinAs` (`IRA-তে {{role}} হিসেবে যুক্ত হোন`).

### Backend
- `backend/server.js` — Startup log & Swagger HTML page title (`IRA API Docs`).
- `backend/docs/swagger.js` — `title: 'IRA API'`, description, contact (`IRA Team`).
- `backend/services/aiService.js` — All user-facing replies (`IRA AI`, `IRA Security Guarantee`, `How IRA Works`).
- `backend/services/emailService.js` — OTP & borrower invite HTML/text templates, subject, sender display name (`IRA Security`).
- `backend/services/reportService.js` — PDF header/footer & Excel Executive Summary title.
- `backend/controllers/reportController.js` — `Content-Disposition` filenames (`ira-report.pdf`, `ira-report.xlsx`).
- `backend/tests/ai.test.js` — Updated brand regex assertion (`/IRA|security|authorized/i`).

### Mobile Apps
- `mobile/app.json`, `mobile/apps/borrower/app.json`, `mobile/apps/lender/app.json` — Display `name` updated (`IRA`, `IRA Borrower`, `IRA Lender`).
- `mobile/packages/shared/src/config/env.ts` — `appNamePrefix: 'IRA'`.
- `mobile/packages/shared/src/components/LoadingScreen.tsx` — Brand text.
- `mobile/packages/shared/src/auth/roleGuard.ts` — Error directives (`IRA Lender` / `IRA Borrower`).
- `mobile/apps/borrower/src/screens/**/*.tsx` (5 screens) & `mobile/apps/lender/src/screens/**/*.tsx` (4 screens) — All customer-facing copy.
- `mobile/packages/shared/src/__tests__/roleGuard.test.ts` — Updated assertions to `IRA Lender` / `IRA Borrower`.

### Documentation
- `README.md`, `frontend/README.md`, `mobile/README.md` — Primary titles & descriptions migrated to **IRA**.

---

## 3. Internal Identifiers Intentionally Preserved

| Category | Examples Preserved | Reason |
|---|---|---|
| API routes | `/api/auth`, `/api/loans`, `/api/payments`, `/api/reports`, `/api/ai` | Zero breaking API contract changes |
| MongoDB DB / test DB names | `microlend`, `microlend_test` | Protects existing database & test isolation |
| Env variable keys | `MONGO_URI`, `JWT_SECRET`, `REDIS_URL`, `FRONTEND_URL` | Avoids breaking deployment configurations |
| Package & workspace names | `lendwise-api`, `lendwise`, `lendwise-mobile`, `@lendwise/shared` | Avoids lockfile/workspace churn |
| Mobile bundle IDs / schemes | `com.lendwise.borrower`, `com.lendwise.lender`, `lendwise-borrower` | Preserves EAS/store build identity |
| Legacy DOM / storage keys | `lendwise-auth-expired`, `lendwise-theme`, `lendwise_auth_jwt_token` | Preserves session continuity |
| Asset & component filenames | `LendWiseAIBot.tsx`, `/lendwise-logo.png` | Prevents unnecessary file-move regressions |
| Security blocklist | `INSECURE_SECRETS` in `backend/config/security.js` | Intentionally blocks old leaked fallback secrets |
| Docker Compose service/network names | `docker-compose.yml`, `backend/docker-compose.yml` | Out of Phase A scope (addressed in Phase G) |

---

## 4. Follow-Up Visual Asset Note (Phase E)

Existing raster logo images (`frontend/public/lendwise-logo.png`, `frontend/src/assets/logo_w.png`, `W-logo.png`) still contain the legacy `W` artwork. Replace with official **IRA** SVG/WebP logo & app icons during Phase E asset optimization (while removing the 2.97 MB `logoBase64.ts`).
