# IRA Page-by-Page Transformation Report

Every route discovered in [`App.tsx`](file:///<workspace>/frontend/src/App.tsx) was audited and visually transformed onto the IRA dark glassmorphism design system while strictly preserving existing API integrations, authorization guards, and Phase A security/financial logic.

## 1. Public & Authentication Pages

| Route | Component | Key Changes | Preserved Logic |
|---|---|---|---|
| `/` | [`Landing.tsx`](file:///<workspace>/frontend/src/pages/Landing.tsx) | Rebuilt hero ("Your Lending Business. Beautifully in Control."), `<IraLogo />` SVG, explicitly labeled *"Illustrative Preview"* dashboard card, responsive mobile menu drawer, capabilities/solutions/workflow/security/CTA/footer, removed endless floating animations & heavy `logo_w.png` asset | Role-selection signup CTAs (`?role=LENDER\|BORROWER`), `About`/`Privacy`/`Support`/`Guide` modals |
| `/login` | [`Login.tsx`](file:///<workspace>/frontend/src/pages/Login.tsx), [`HeroSection.tsx`](file:///<workspace>/frontend/src/components/HeroSection.tsx), [`LoginForm.tsx`](file:///<workspace>/frontend/src/components/LoginForm.tsx), [`StatsBar.tsx`](file:///<workspace>/frontend/src/components/StatsBar.tsx), [`FeatureCard.tsx`](file:///<workspace>/frontend/src/components/FeatureCard.tsx), [`ThemeToggle.tsx`](file:///<workspace>/frontend/src/components/ThemeToggle.tsx) | Fixed non-responsive `w-screen h-screen overflow-hidden` 45%/55% lock → responsive single-col mobile / 2-col `lg:grid-cols-12` desktop; removed `1.21 MB` `/login-page.png` and `2.23 MB` `/lendwise-logo.png`; replaced fake vanity stats (`10K+ Users`, `₹500Cr+`) and `"Bank-level security"` claim with truthful product capability highlights | Zod form validation, `apiLogin`, remember-me, OTP login link, Google sign-in |
| `/signup` | [`Signup.tsx`](file:///<workspace>/frontend/src/pages/Auth/Signup.tsx), [`Auth.module.css`](file:///<workspace>/frontend/src/pages/Auth/Auth.module.css) | Bound to canonical `--ira-*` glass card, mint/teal/coral top accent bar, legible dark dropdown options, mobile-friendly spacing | Role normalization guard, validation, `apiSignup`, Google signup |
| `/phone-login` | [`PhoneLogin.tsx`](file:///<workspace>/frontend/src/pages/Auth/PhoneLogin.tsx), [`PhoneLogin.module.css`](file:///<workspace>/frontend/src/pages/Auth/PhoneLogin.module.css) | Harmonized CSS module onto `--ira-*` tokens; improved OTP input sizing on `<480 px` screens | Firebase OTP flow, resend countdown, role selection, Google auth modal |
| `/forgot-password` | [`ForgotPassword.tsx`](file:///<workspace>/frontend/src/pages/Auth/ForgotPassword.tsx) | IRA glass card, honest post-submit notice noting self-service email reset is not configured in this environment | Navigation & validation intact |
| `/activate-account` | [`ActivateAccount.tsx`](file:///<workspace>/frontend/src/pages/Auth/ActivateAccount.tsx) | IRA glass card, mint gradient submit button, accessible labels | Phase A one-time token activation (`apiActivateBorrower`) untouched |
| *(Modal)* | [`GoogleAuthModal.tsx`](file:///<workspace>/frontend/src/components/GoogleAuthModal.tsx), [`SocialLogin.tsx`](file:///<workspace>/frontend/src/components/SocialLogin.tsx) | IRA glass dialog, `Escape` key handler, responsive role grid, crisp 6-box OTP grid | Firebase Google auth + Email OTP verification flow untouched |
| *(Shell)* | [`AuthLayout.tsx`](file:///<workspace>/frontend/src/layouts/AuthLayout.tsx) + `.module.css` | Ambient radial CSS glow, top `<IraLogo />` home link | Redirects authenticated users to `/${role}/dashboard` |
| *(Offline)* | [`OfflinePage.tsx`](file:///<workspace>/frontend/src/pages/OfflinePage.tsx) | **Eliminated `2.97 MB` `logoBase64.ts` eager import**; replaced with `<IraLogo size="lg" />` SVG + React state dot indicator with proper `clearInterval` cleanup | Triggers automatically when offline |
| *(Loaders)* | [`ProtectedRoute.tsx`](file:///<workspace>/frontend/src/components/ProtectedRoute.tsx), [`App.tsx`](file:///<workspace>/frontend/src/App.tsx) | Unified loading spinners to `#2FE0B0` on `#0B0D13` | Auth/role route protection untouched |

## 2. Application Shell

| Component | Path | Key Changes |
|---|---|---|
| Sidebar | [`Sidebar.tsx`](file:///<workspace>/frontend/src/components/Sidebar.tsx) + `.module.css` | Grouped sections (`Workspace` / `Analytics` / `Account`), collapsible desktop mode (`248 px` / `76 px`), tablet drawer support, `<IraLogo />` |
| Header | [`Header.tsx`](file:///<workspace>/frontend/src/components/Header.tsx) + `.module.css` | Removed dead notification bell with fake red dot, added functional theme toggle, mobile/tablet drawer trigger, clickable profile avatar navigating to `/settings` |
| Dashboard Layout | [`DashboardLayout.tsx`](file:///<workspace>/frontend/src/layouts/DashboardLayout.tsx) + `.module.css` | Desktop collapsible sidebar, tablet slide-over drawer, **mobile 5-tab fixed glass bottom navigation bar** respecting `safe-area-inset-bottom`, Rules-of-Hooks fix preserved |
| AI Assistant | [`LendWiseAIBot.tsx`](file:///<workspace>/frontend/src/components/AIBot/LendWiseAIBot.tsx) | IRA dark glass panel + mint launcher, cleared above mobile bottom nav (`bottom-[84px]`), removed dead paperclip button, proper timer cleanup |

## 3. Lender Workspace

| Route | Component | Key Changes | Preserved Logic |
|---|---|---|---|
| `/lender/dashboard` | [`LenderDashboard.tsx`](file:///<workspace>/frontend/src/pages/Lender/LenderDashboard.tsx) + `.module.css` | Command header, 4 KPI `StatCard`s, mini summary strip, 4 quick actions, Recharts AreaChart & Donut PieChart styled in mint/teal/coral, recent repayments list, skeleton/empty/error states | Live API + Socket.IO refresh |
| `/lender/add-borrower` | [`AddBorrower.tsx`](file:///<workspace>/frontend/src/pages/Lender/AddBorrower.tsx) + [`AddBorrower.module.css`](file:///<workspace>/frontend/src/pages/Lender/AddBorrower.module.css) | Harmonized CSS module onto `--ira-*` glassmorphism tokens (mint/teal/coral proportion bar, elevated inputs, sticky summary card stacking cleanly below `1024 px`) | **Phase A secure invite flow (`apiInviteBorrower`, one-time link modal) and formula untouched** (formula pending owner decision A-01) |
| `/lender/active-loans` | [`BorrowerList.tsx`](file:///<workspace>/frontend/src/pages/Lender/BorrowerList.tsx) + `.module.css` | Fixed invisible white-on-white light-mode select, debounced search, desktop table + mobile card list, styled archive confirmation modal replacing `window.confirm`, loan detail modal, skeletons/empty/error states | Search, filter, pagination, edit/delete/status APIs |
| `/lender/pending-payments` | [`PendingPayments.tsx`](file:///<workspace>/frontend/src/pages/Lender/PendingPayments.tsx) | Removed always-empty `PAID` option from pending filter (`All Pending` / `OVERDUE` / `PARTIAL`), desktop table + mobile card list, skeletons/empty/error states | Backend pending status semantics |
| `/lender/record-payment` | [`RecordPayment.tsx`](file:///<workspace>/frontend/src/pages/Lender/RecordPayment.tsx) + [`RecordPayment.module.css`](file:///<workspace>/frontend/src/pages/Lender/RecordPayment.module.css) | Harmonized CSS module to IRA dark glassmorphism tokens | **Phase A `Idempotency-Key`, pagination loop (`limit=100`), non-double-counting logic untouched** |
| `/lender/history` | [`PaymentHistory.tsx`](file:///<workspace>/frontend/src/pages/Shared/PaymentHistory.tsx) | Removed dead `Filters` & `Export List` buttons, debounced search, stable `paymentId` React keys, desktop table + mobile cards, skeletons/empty/error states | Shared between lender and borrower routes |
| `/lender/borrower-history` | [`BorrowerHistory.tsx`](file:///<workspace>/frontend/src/pages/Lender/BorrowerHistory.tsx) | Glass table + mobile cards, fixed subtitle, skeletons/empty/error states | Archive/history query |
| `/lender/reports` | [`Reports.tsx`](file:///<workspace>/frontend/src/pages/Lender/Reports.tsx) + `.module.css` | Glass chart panels, mint/coral Recharts AreaChart & BarChart, skeletons/empty/error states | Binary PDF & XLSX report exports preserved |

## 4. Borrower Workspace & Shared Settings

| Route | Component | Key Changes | Preserved Logic |
|---|---|---|---|
| `/borrower/dashboard` | [`BorrowerDashboard.tsx`](file:///<workspace>/frontend/src/pages/Borrower/BorrowerDashboard.tsx) + `.module.css` | Mint glass welcome banner, 4 KPI `StatCard`s, active loan overview with mint repayment progress bar (`role="progressbar"`), quick-access panel, skeletons/empty/error states | `apiGetLoanDashboard`, `apiGetLoans`, `onPaymentCreated` socket refresh |
| `/borrower/my-loans`, `/my-loans` | [`BorrowerMyLoans.tsx`](file:///<workspace>/frontend/src/pages/Borrower/BorrowerMyLoans.tsx) | 4 KPI `StatCard`s, debounced search, status filter, desktop table + **mobile loan cards** with repayment progress bar, glass detail modal, skeletons/empty/error states | `apiGetLoans`, `apiGetLoanDashboard`, socket refresh |
| `/borrower/upcoming-dues`, `/upcoming-dues` | [`UpcomingDues.tsx`](file:///<workspace>/frontend/src/pages/Borrower/UpcomingDues.tsx) | Summary header with overdue/due-soon pill counts, coral/amber/mint `StatusBadge` cards, clear closed-loans section, skeletons/empty/error states | Same due-date categorization & sort order |
| `/borrower/payment-history` | [`PaymentHistory.tsx`](file:///<workspace>/frontend/src/pages/Shared/PaymentHistory.tsx) | Same redesigned shared transaction view | Scoped server-side to authenticated borrower |
| `/borrower/reports`, `/reports` | [`Reports.tsx`](file:///<workspace>/frontend/src/pages/Lender/Reports.tsx) | Same redesigned analytics & export workspace | Scoped server-side by role |
| `/settings` | [`Settings.tsx`](file:///<workspace>/frontend/src/pages/Settings/Settings.tsx) + `.module.css` | Account identity hero banner (`mint` lender / `coral` borrower accent), grouped glass panels (Profile, Security, Preferences), accessible theme switch using unified `ThemeContext`, styled EN/BN language select | `apiUpdateProfile`, `apiChangePassword`, `emailNotifications`, i18next EN/BN |
