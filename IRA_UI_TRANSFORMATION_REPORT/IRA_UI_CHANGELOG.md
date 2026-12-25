# IRA UI Transformation Changelog

All changes below are strictly **frontend presentation, design system, responsiveness, accessibility, and bundle optimization** updates. Zero backend, database, mobile, or Phase A financial/security logic files were modified during this UI transformation pass.

## 1. New Design System Files

| File | Purpose |
|---|---|
| [`frontend/src/design-system/tokens/ira-tokens.css`](file:///<workspace>/frontend/src/design-system/tokens/ira-tokens.css) | Master IRA dark/light CSS variables, ambient gradients, glass surfaces, motion timings, focus rings, `.ira-tabular`, `.ira-skeleton` |
| [`frontend/src/design-system/components/IraLogo.tsx`](file:///<workspace>/frontend/src/design-system/components/IraLogo.tsx) | Minimal `<1 KB` geometric vector SVG brand mark + wordmark |
| [`frontend/src/design-system/components/GlassPanel.tsx`](file:///<workspace>/frontend/src/design-system/components/GlassPanel.tsx) | Reusable glass surface container (`default`, `elevated`, `subtle`, `interactive`, `active`, `mint`, `coral`) |
| [`frontend/src/design-system/components/StatCard.tsx`](file:///<workspace>/frontend/src/design-system/components/StatCard.tsx) | Unified financial KPI card with tabular numerals |
| [`frontend/src/design-system/components/StatusBadge.tsx`](file:///<workspace>/frontend/src/design-system/components/StatusBadge.tsx) | Accessible tinted status badge paired with Lucide icons |
| [`frontend/src/design-system/components/StateViews.tsx`](file:///<workspace>/frontend/src/design-system/components/StateViews.tsx) | `SkeletonCards`, `SkeletonTable`, `EmptyState`, `ErrorState` |

## 2. Modified Core Config & Primitives

- [`frontend/index.html`](file:///<workspace>/frontend/index.html): Updated SVG favicon palette to `#0B0D13` / `#2FE0B0`.
- [`frontend/tailwind.config.js`](file:///<workspace>/frontend/tailwind.config.js): `darkMode: 'class'`, IRA palette tokens, preserved `preflight: false`.
- [`frontend/src/index.css`](file:///<workspace>/frontend/src/index.css), [`frontend/src/tailwind.css`](file:///<workspace>/frontend/src/tailwind.css): Imported `ira-tokens.css`, ambient background, focus outlines, accessible `.switch`.
- [`frontend/src/context/ThemeContext.tsx`](file:///<workspace>/frontend/src/context/ThemeContext.tsx), [`frontend/src/hooks/useTheme.ts`](file:///<workspace>/frontend/src/hooks/useTheme.ts): Consolidated competing theme systems into one source of truth (`ira-theme`, defaults `'dark'`).
- [`frontend/src/components/Button.tsx`](file:///<workspace>/frontend/src/components/Button.tsx) + `.module.css`, [`Card.module.css`](file:///<workspace>/frontend/src/components/Card.module.css), [`Input.module.css`](file:///<workspace>/frontend/src/components/Input.module.css), [`Modal.tsx`](file:///<workspace>/frontend/src/components/Modal.tsx) + `.module.css`, [`Toast.module.css`](file:///<workspace>/frontend/src/context/Toast.module.css).
- [`frontend/src/App.tsx`](file:///<workspace>/frontend/src/App.tsx), [`frontend/src/components/ProtectedRoute.tsx`](file:///<workspace>/frontend/src/components/ProtectedRoute.tsx): Updated loading screens to `#0B0D13` / `#2FE0B0`.

## 3. Application Shell & Layouts

- [`frontend/src/layouts/DashboardLayout.tsx`](file:///<workspace>/frontend/src/layouts/DashboardLayout.tsx) + `.module.css`
- [`frontend/src/layouts/AuthLayout.tsx`](file:///<workspace>/frontend/src/layouts/AuthLayout.tsx) + `.module.css`
- [`frontend/src/components/Sidebar.tsx`](file:///<workspace>/frontend/src/components/Sidebar.tsx) + `.module.css`
- [`frontend/src/components/Header.tsx`](file:///<workspace>/frontend/src/components/Header.tsx) + `.module.css`
- [`frontend/src/components/AIBot/LendWiseAIBot.tsx`](file:///<workspace>/frontend/src/components/AIBot/LendWiseAIBot.tsx)

## 4. Pages & Feature Components

- **Public & Auth:** `Landing.tsx`, `Login.tsx`, `HeroSection.tsx`, `LoginForm.tsx`, `StatsBar.tsx`, `FeatureCard.tsx`, `ThemeToggle.tsx`, `SocialLogin.tsx`, `GoogleAuthModal.tsx`, `Auth.module.css`, `Signup.tsx`, `PhoneLogin.module.css`, `ForgotPassword.tsx`, `ActivateAccount.tsx`, `OfflinePage.tsx` (removed `logoBase64.ts` eager import).
- **Lender & Shared:** `LenderDashboard.tsx`/`.module.css`, `AddBorrower.module.css` (`AddBorrower.tsx` logic untouched), `BorrowerList.tsx`/`.module.css`, `PendingPayments.tsx`, `BorrowerHistory.tsx`, `RecordPayment.module.css` (`RecordPayment.tsx` logic untouched), `Reports.tsx`/`.module.css`, `PaymentHistory.tsx`.
- **Borrower & Settings:** `BorrowerDashboard.tsx`/`.module.css`, `BorrowerMyLoans.tsx`, `UpcomingDues.tsx`, `Settings.tsx`/`.module.css`.

## 5. Intentionally Untouched (Preserved)

- All `backend/` source files, `mobile/` apps/packages, and MongoDB databases.
- Phase A financial & security fixes in `AddBorrower.tsx` and `RecordPayment.tsx`.
- Internal identifiers (`LendWiseAIBot` component filename, `lendwise-auth-expired` event, `lendwise` package name).
- Unused public PNGs (`frontend/public/`) and unimported `frontend/src/pages/logoBase64.ts` (left on disk for safe owner-approved deletion).

## 6. Phase E Final Polish Pass

Checkpoint saved to `<private-checkpoint>/pre_phase_e_backup\`.

| File | Change |
|---|---|
| [`frontend/src/design-system/tokens/ira-tokens.css`](file:///<workspace>/frontend/src/design-system/tokens/ira-tokens.css) | Defined missing `--ira-overlay-subtle` (dark & light) and `--ira-focus-ring` alias |
| [`frontend/src/design-system/components/IraLogo.tsx`](file:///<workspace>/frontend/src/design-system/components/IraLogo.tsx) | Switched middle ledger pillar to `var(--ira-text-primary, #F5F6FA)` for light-mode contrast |
| [`frontend/src/components/ErrorBoundary.tsx`](file:///<workspace>/frontend/src/components/ErrorBoundary.tsx) | Replaced legacy `#00ff88` / `#040707` / `#060a0a` / `#0d1414` colors with IRA dark glassmorphism tokens |
| [`frontend/src/pages/Lender/AddBorrower.tsx`](file:///<workspace>/frontend/src/pages/Lender/AddBorrower.tsx) | Replaced 7 inline legacy hex literals (`#05DF72`, `#3B82F6`, `#0c1112`, `#060a0a`) including the invite modal with `--ira-*` tokens (zero logic changes) |

