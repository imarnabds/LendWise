# IRA Core Web Vitals Report (Phase E-09)

> **Lab vs Field Disclaimer:** All metrics below are **LAB measurements** collected in headless Google Chrome via CDP `PerformanceObserver` against the local **Vite dev server** (`http://localhost:5173`). They are **NOT** production field measurements (CrUX). Note that Vite dev mode serves unminified ESM modules — production build transfers are substantially smaller (`index-BQJ2Z6EY.js` = `79.62 kB` / `23.24 kB` gzip; `19.43 kB` Brotli, see [`IRA_PERFORMANCE_REPORT.md`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_PERFORMANCE_REPORT.md)).

## 1. Landing Page (`/`) Lab Results

| Metric | Proposed Target | Desktop (Unthrottled Dev) | Mobile 4G (1.6 Mbps, 150 ms RTT, 4× CPU Dev) | Status |
|---|---|---:|---:|---|
| **LCP** | `≤ 2,500 ms` | **`328 ms`** | **`1,900 ms`** | **PASS (Lab)** |
| **FCP** | `≤ 1,800 ms` | **`328 ms`** | **`1,900 ms`** | **Desktop PASS / Mobile 4G Borderline (dev mode)** |
| **CLS** | `≤ 0.1` | **`0.0567`** | **`0.0000`** | **PASS (Lab)** |
| **TBT** | `≤ 200 ms` | **`0 ms`** | **`144 ms`** | **PASS (Lab)** |
| **INP** | `≤ 200 ms` | *`null` (no event > 16 ms)* | *`null` (no event > 16 ms)* | **UNMEASURED (> 16 ms threshold not triggered by synthetic click)** |
| **DOMContentLoaded** | — | `224 ms` | `1,678 ms` | Recorded |
| **Load Event** | — | `486 ms` | `1,686 ms` | Recorded |
| **Image Transfer** | — | **`0 kB`** | **`0 kB`** | Vector SVG only |

## 2. Production Bundle Context (from `vite build`)

- Entry chunk `index-*.js`: **`79.62 kB`** raw (Vite decimal KB), **`23.24 kB`** gzip (`19.43 kB` Brotli measured from `dist/assets/`).
- Total JS + CSS across all 48 code-split chunks: **`1,407.37 kB` raw / `411.35 kB` gzip / `355.62 kB` Brotli**.
- Dev-mode Mobile 4G `jsTransferKB` reported `0.6 KB` due to Chromium disk-cache reuse after desktop run; cold-cache production CDN measurements should be re-run against a deployed staging build with Lighthouse before public launch.

## 3. Unavailable Metrics

- **Speed Index** and **cold-cache Lighthouse mobile score** require running the Lighthouse CLI/extension against a production `vite preview` / staging build (Lighthouse is not installed globally on this host).
- **Field INP / LCP / CLS** require real-user telemetry (RUM) after launch.
