# IRA Responsive QA Report

## 1. Execution Status & Environment Constraint

- **Code-Level Responsive Audit:** **COMPLETE** (CSS media queries, grid breakpoints, flexbox wrapping, mobile card fallbacks, safe-area padding, and overflow handling inspected across all layouts and pages).
- **Live Browser Viewport Testing & Screenshots:** **BLOCKED** in this Windows sandbox environment. Localhost dev servers started inside the sandbox are unreachable from external browser processes or the browser subagent tool. See [`IRA_UI_SCREENSHOT_GALLERY/README.md`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_UI_SCREENSHOT_GALLERY/README.md) for the exact local capture checklist.

## 2. Target Viewport Breakpoint Architecture

| Device Tier | Viewports | Navigation Pattern | Content Layout |
|---|---|---|---|
| Large Desktop | `1920 × 1080`, `1440 × 900` | Fixed collapsible left sidebar (`248 px`, toggle to `76 px`) | Spacious multi-column KPI grids, 2-col dashboard charts, data tables |
| Laptop | `1366 × 768`, `1280 × 720` | Collapsible left sidebar | Responsive `auto-fit` card grids, 2-col loan origination (`1.55fr / 1fr`) |
| Tablet | `1024 × 768`, `768 × 1024` | Slide-over drawer triggered by Header menu button | 2-col KPIs, stacked origination summary (`<1024 px`), wrapped headers |
| Mobile | `430 × 932`, `390 × 844`, `360 × 800` | Compact top bar + fixed **5-tab glass bottom navigation** (`env(safe-area-inset-bottom)`) | Single-column forms/cards, **table-to-card transformation**, floating AI button cleared at `bottom-[84px]` |

## 3. Page-by-Page Responsive Findings

| Screen | Desktop Behavior | Tablet / Mobile Behavior | Key Fixes Applied |
|---|---|---|---|
| Landing (`/`) | Split hero + static glass preview panel, 4-col capabilities, 2-col solutions, 5-col workflow | Mobile hamburger menu drawer, single-column stacked hero & cards | Eliminated fixed-position overlapping capability pills & horizontal overflow risks |
| Login (`/login`) | `lg:grid-cols-12` two-column container inside ambient glass frame | Form ordered first (`order-1 lg:order-2`), hero summary below, vertical scroll enabled | **Fixed critical pre-existing bug:** removed `w-screen h-screen overflow-hidden` 45%/55% fixed split that clipped mobile/tablet screens |
| Signup / PhoneLogin / Forgot / Activate | Centered glass card (`max-width: 430–480 px`) | Compact mobile padding (`1.15–1.25 rem`), OTP boxes resize `46→40 px` below `480 px` | Responsive role grid (`1fr` on narrow screens in `GoogleAuthModal`) |
| Lender Dashboard | 4-col KPI grid + 2-col charts | Auto-fit card wrap + single-column charts | Responsive container heights and zero clipped labels |
| Active Loans / Pending Payments / History / Borrower History | Full semantic HTML `<table>` inside `.tableContainer` | **Switches automatically at `<768 px` to stacked `.mobileCards`** | Eliminates forced horizontal scrolling on phones |
| Add Borrower | Sticky right amortization preview (`1.55fr / 1fr`) | Preview drops to normal static flow below `1024 px` | Prevents sticky overlap on tablet portrait & mobile |
| Borrower Dashboard | 4-col KPI grid + `1.7fr / 1fr` overview/quick-access | Single-column stack below `1024 px`; 1-col detail tiles `<560 px` | Full-width responsive action button wrap |
| Borrower My Loans | Full table with inline progress bar | Stacked mobile loan cards with progress bars & View Details button | Shared `.tableContainer` / `.mobileCards` pattern |
| Upcoming Dues | Horizontal due row with right-aligned metrics | Metrics split below top border (`<640 px`) cleanly | Readable touch targets & clear status pills |
| Settings | Max `860 px` centered glass stack | Form rows stack vertically below `640 px` | Clean role hero wrapping |
| AI Assistant | `375 × 500 px` floating bottom-right glass sheet | `calc(100vw - 2rem)` sheet cleared above bottom nav (`bottom-[84px]`) | Never obscures bottom nav tab bar |

## 4. Items Pending Visual Browser Confirmation

1. Check exact Recharts tick label overlap on `360 × 800`.
2. Confirm sticky header / sidebar collapse transition smoothness in Chrome & Safari.
3. Verify light-mode `[data-theme='light']` contrast on every page — especially `IraLogo` middle bar (`#F5F6FA`) when rendered on light backgrounds.
4. Measure live LCP, INP, and CLS under throttled 4G mobile emulation.
