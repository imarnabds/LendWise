# IRA Design System Specification

> **Design Note:** The user prompt referenced a visual design inspiration image, but **no image attachment was provided** in this session. Every token, surface hierarchy, gradient, blur budget, accent color, and component rule below faithfully implements the explicit specifications in the IRA Complete Website UI Transformation brief.

## 1. Visual Identity & Brand Direction

- **Official Brand:** **IRA** (customer-facing everywhere; internal identifiers like DB names, API routes, package names, and `lendwise-auth-expired` event are preserved).
- **Aesthetic:** Premium futuristic dark glassmorphism fintech SaaS — calm, minimal, legible, and trustworthy.
- **Vector Mark:** [`IraLogo.tsx`](file:///<workspace>/frontend/src/design-system/components/IraLogo.tsx) — minimal `<1 KB` inline SVG monogram representing three ascending ledger pillars (`#42EAC0 → #087C6B` teal, `#F5F6FA` primary, `#F39A7D` coral) with a `#2FE0B0` mint anchor dot + geometric `IRA` wordmark.
- **Browser Metadata:** [`index.html`](file:///<workspace>/frontend/index.html) uses `<title>IRA</title>` and an inline SVG favicon matched to `#0B0D13` / `#2FE0B0`.

## 2. Master Color Tokens

Canonical source of truth: [`ira-tokens.css`](file:///<workspace>/frontend/src/design-system/tokens/ira-tokens.css) (imported first in [`index.css`](file:///<workspace>/frontend/src/index.css) and mirrored in [`tailwind.config.js`](file:///<workspace>/frontend/tailwind.config.js)).

### A. Backgrounds & Surfaces

| Token | Dark Value | Purpose |
|---|---|---|
| `--ira-bg-primary` | `#0B0D13` | Main page canvas |
| `--ira-bg-secondary` | `#11141D` | App shell / dashboard surface |
| `--ira-bg-elevated` | `#171B27` | Inputs, elevated panels, modals |
| `--ira-bg-surface` | `#1D2230` | Secondary surfaces & progress tracks |
| `--ira-bg-hover` | `#252B3B` | Interactive hover surfaces |

### B. Glassmorphism Layers

- Translucent graphite/navy fills (`rgba(28, 33, 48, 0.72)` and `rgba(35, 41, 57, 0.65)`).
- Subtle overlay (`rgba(255, 255, 255, 0.035)`) and fine borders (`rgba(255, 255, 255, 0.075)`).
- Controlled backdrop blur tiers (`--ira-blur-sm` / `md` / `lg`) applied only to major surfaces, cards, navigation shell, and modals — never on dense table cells.
- Solid-surface color fallback maintained beneath translucent layers for browsers without `backdrop-filter`.

### C. Signature & Secondary Accents

| Role | Tokens | Hex Values | Usage |
|---|---|---|---|
| **Mint (Primary)** | `--ira-mint`, `--ira-mint-bright` | `#2FE0B0`, `#42EAC0` | Primary CTAs, active nav, positive financial indicators, progress bars, chart highlights |
| **Teal (Support)** | `--ira-teal`, `--ira-teal-deep` | `#12BFA0`, `#087C6B` | Gradient stops, secondary chart series |
| **Coral/Peach (Warm)** | `--ira-coral`, `--ira-peach`, `--ira-coral-soft` | `#F39A7D`, `#F6B69A`, `#F7D0C0` | Outstanding balances, overdue accents, warm radial ambience (never used for success) |

### D. Typography & Status Tokens

- **Text Hierarchy:** Primary `#F5F6FA`, Secondary `#B0B7C5`, Muted `#818A9B`, Disabled `#60697A`.
- **Tabular Numerals:** `.ira-tabular` (`font-variant-numeric: tabular-nums`) applied across all KPIs, tables, EMI previews, and modals.
- **Status Palette:** Success (mint/emerald), Pending / Due Soon / Partial (amber `#F5B951`), Overdue (coral `#F39A7D`), Failed / Error (red `#F26D6D`), Neutral / Closed (slate `#9AA3B5`). Always paired with **text label + Lucide icon** so status is never conveyed by color alone.

### E. Unified Theme Architecture

- Previously, two separate theme systems competed (`ThemeContext.tsx` and `hooks/useTheme.ts`).
- Now [`ThemeContext.tsx`](file:///<workspace>/frontend/src/context/ThemeContext.tsx) is the **single source of truth**: defaults to `'dark'`, writes both `data-theme` and `.dark` class, persists under `ira-theme` while reading legacy keys cleanly.
- [`useTheme.ts`](file:///<workspace>/frontend/src/hooks/useTheme.ts) is a thin re-export wrapper of `ThemeContext`.
- Accessible light-mode overrides are defined under `[data-theme='light']` inside `ira-tokens.css`.

## 3. Reusable Design System Components

| Component | Path | Variants / Capabilities |
|---|---|---|
| `IraLogo` | [`design-system/components/IraLogo.tsx`](file:///<workspace>/frontend/src/design-system/components/IraLogo.tsx) | `sm`, `md`, `lg`; optional wordmark; `<1 KB` SVG |
| `GlassPanel` | [`design-system/components/GlassPanel.tsx`](file:///<workspace>/frontend/src/design-system/components/GlassPanel.tsx) | `default`, `elevated`, `subtle`, `interactive`, `active`, `mint`, `coral`; `padding` & `radius` maps |
| `StatCard` | [`design-system/components/StatCard.tsx`](file:///<workspace>/frontend/src/design-system/components/StatCard.tsx) | `mint`, `teal`, `coral`, `amber`, `error`, `neutral`; `featured` highlight; tabular numbers |
| `StatusBadge` | [`design-system/components/StatusBadge.tsx`](file:///<workspace>/frontend/src/design-system/components/StatusBadge.tsx) | Tinted translucent pill + Lucide icon mapped automatically by status keyword |
| `StateViews` | [`design-system/components/StateViews.tsx`](file:///<workspace>/frontend/src/design-system/components/StateViews.tsx) | `SkeletonCards`, `SkeletonTable`, `EmptyState`, `ErrorState` with Retry button |

## 4. Upgraded Core Primitives

- [`Button.tsx`](file:///<workspace>/frontend/src/components/Button.tsx) / `Button.module.css`: Primary mint gradient (`#06211B` high-contrast dark label), secondary glass, outline, ghost, `destructive`, and `size="icon"`.
- [`Card.module.css`](file:///<workspace>/frontend/src/components/Card.module.css): Unified onto `--ira-glass-*` tokens.
- [`Input.module.css`](file:///<workspace>/frontend/src/components/Input.module.css): Elevated dark graphite surface, crisp border, mint focus ring.
- [`Modal.tsx`](file:///<workspace>/frontend/src/components/Modal.tsx) / `Modal.module.css`: Glass dialog, `Escape` key handler, `aria-labelledby`, `aria-label="Close dialog"`.
- [`Toast.module.css`](file:///<workspace>/frontend/src/context/Toast.module.css): Tinted dark glass notification toasts.

## 5. Accessibility & Motion Rules

- Restored visible `:focus-visible` outlines using mint ring across interactive controls.
- Minimum touch target heights (`≥ 40–48 px`) on primary inputs, buttons, and mobile navigation tabs.
- Eliminated endless bouncing/floating decorative loops (`animate-float`, infinite card bobbing).
- Honored `prefers-reduced-motion` inside `ira-tokens.css`.
- Zero new icon libraries — Lucide React used consistently across the app.
