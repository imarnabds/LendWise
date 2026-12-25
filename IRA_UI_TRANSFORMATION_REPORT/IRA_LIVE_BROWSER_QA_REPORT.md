# IRA Live Browser QA Report (Phase E-09)

## 1. Environment & Safety

- **Browser Engine:** Google Chrome headless (`C:\Program Files\Google\Chrome\Application\chrome.exe`) driven over Chrome DevTools Protocol (CDP) via zero-dependency Node.js v24 WebSocket script (no project packages added).
- **Database:** Isolated disposable database **`microlend_e09_qa`** (seeded with 1 Lender, 2 Borrowers, 1 `FLAT_MONTHLY_SIMPLE` loan, 1 legacy loan lacking `interestModel`, 1 Overdue loan, 1 soft-deleted loan, 3 Completed payments). **Dropped cleanly after QA.** Original `microlend` DB remained **100% untouched**.
- **Runtime:** Express backend (`http://localhost:5000`, overridden `MONGO_URI`) + Vite dev server (`http://localhost:5173`). Both stopped cleanly after QA.

## 2. Route-by-Route Live Browser Verification

| Route | Role | Screenshot Captured | Live Result |
|---|---|---|---|
| `/` | Public | `01-landing-desktop.png`, `01-landing-mobile.png` | **PASS** — muted nav links, clean illustrative preview, no AI bot button, 0 overflow |
| `/login` | Public | `02-login-desktop.png`, `02-login-mobile.png` | **PASS** — single logo, responsive 2-col→1-col, clean mobile placeholders |
| `/signup` | Public | `03-signup-desktop.png` | **PASS** — unified dark glass card, legible role select |
| `/phone-login` | Public | `04-phone-login-desktop.png` | **PASS** — unified dark glass card |
| `/forgot-password` | Public | `05-forgot-password-desktop.png` | **PASS** — honest notice copy |
| `/activate-account` | Public | `06-activate-account-desktop.png` | **PASS** — missing-token safe message |
| `/lender/dashboard` | Lender | `07-lender-dashboard-desktop.png`, `07-lender-dashboard-mobile.png` | **PASS** — exact mixed math (`₹1,000 + ₹100 + ₹375 = ₹1,475/mo`), Recharts Area & Donut rendered, 5-tab mobile bottom nav |
| `/lender/add-borrower` | Lender | `08-lender-add-borrower-desktop.png` | **PASS** — single `*` asterisks, `₹9,333.33` EMI (`Flat Monthly Simple 2% / month · 6 months`), `₹6,000` interest, `₹56,000` total |
| `/lender/active-loans` | Lender | `09-lender-active-loans-desktop.png`, `09-lender-active-loans-mobile.png` | **PASS** — shows `1.5% / month`, `2% / month`, AND `Legacy loan — historical rate basis` side-by-side; mobile cards render cleanly |
| `/lender/pending-payments` | Lender | `10-lender-pending-payments-desktop.png` | **PASS** — overdue loan shown accurately with coral badge |
| `/lender/record-payment` | Lender | `11-lender-record-payment-desktop.png` | **PASS** — non-double-counting split UI + idempotency preserved |
| `/lender/history` | Lender | `12-lender-payment-history-desktop.png` | **PASS** — 3 seeded QA transactions rendered |
| `/lender/borrower-history` | Lender | `13-lender-borrower-history-desktop.png` | **PASS** — archived soft-deleted loan preserved |
| `/lender/reports` | Lender | `14-lender-reports-desktop.png` | **PASS** — mint/coral Recharts Area & horizontal Bar charts + PDF/Excel export buttons |
| `/settings` | Both | `15-settings-dark-desktop.png`, `15-settings-light-desktop.png` | **PASS** — both dark and light mode render with crisp contrast |
| `/borrower/dashboard` | Borrower | `16-borrower-dashboard-desktop.png`, `16-borrower-dashboard-mobile.png` | **PASS** — shows `2% / month`, `Flat Monthly Simple`, `Total Interest ₹6,000`, `Total Payable ₹56,000`, `EMI ₹9,333.33` |
| `/borrower/my-loans` | Borrower | `17-borrower-my-loans-desktop.png` | **PASS** — shows `₹50,000→₹56,000` and legacy `₹10,000→₹11,200` verbatim with progress bars |
| `/borrower/upcoming-dues` | Borrower | `18-borrower-upcoming-dues-desktop.png` | **PASS** — coral overdue badges, exact EMIs (`₹9,333.33`, `₹933.33`) |
| `/borrower/payment-history` | Borrower | `19-borrower-payment-history-desktop.png` | **PARTIAL** — table renders cleanly; see backend contract gap in `IRA_UI_REMAINING_ISSUES.md` (`LENDER NAME` column shows borrower name because backend returns `relatedParty: p.borrowerName`) |
| `/borrower/reports` | Borrower | `20-borrower-reports-desktop.png` | **PARTIAL (honestly disclosed)** — amber notice banner informs borrower that live charts aggregate lender-issued data while **Export PDF / Export Excel** produce complete borrower statements |
| Unauthenticated `/lender/dashboard` | Unauth | *(redirect verified)* | **PASS** — redirected cleanly to `/login` |

## 3. 9-Viewport Responsive Matrix (`45 / 45` Checks)

Tested `/`, `/login`, `/lender/dashboard`, `/lender/active-loans`, and `/borrower/dashboard` at:
`1920×1080`, `1440×900`, `1366×768`, `1280×720`, `1024×768`, `768×1024`, `430×932`, `390×844`, `360×800`.

- **Total Checks:** `45`
- **Horizontal Overflows (`scrollWidth > clientWidth + 1`):** **`0`**

## 4. Defects Found in Live Visual QA & Fixed in E-09

1. **`GlassPanel` light-mode gradient contrast (`15-settings-light-desktop.png`):** Extracted dark/light gradient stops into `--ira-glass-mint-grad`, `--ira-glass-coral-grad`, and `--ira-glass-active-grad` tokens.
2. **`AddBorrower.tsx` double asterisks (`* *`):** Stripped trailing ` *` from translated label keys before rendering required indicator.
3. **`Landing.tsx` navbar link mint bleed:** Set explicit `style={{ color: 'var(--ira-text-secondary)' }}` (verified `rgb(176, 183, 197)`).
4. **`AuthLayout.tsx` duplicate IRA logo on `/login`:** Hidden floating `topBar` logo when `location.pathname === '/login'`.
5. **AI Assistant floating over public/auth screens:** Moved lazy `<LendWiseAIBot />` inside `DashboardLayout.tsx` (verified hidden on `/` & `/login`, visible inside dashboard).
6. **`LoginForm.tsx` mobile placeholder truncation:** Shortened placeholders to `"Email or 10-digit mobile"` / `"Enter password"`.
7. **`Reports.tsx` honest borrower notice:** Added explicit amber notice banner when `role === 'borrower'`.
