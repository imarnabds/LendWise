# IRA Phase H-04 — Node.js Runtime Compatibility Matrix

**Date:** 2026-12-21  
**Selected Target Runtime:** **`Node.js 24 LTS` (`node:24-alpine`, Maintenance LTS until April 30, 2028)**

---

## 1. Release Lifecycle Comparison (Verified as of December 2026)

| Version | Codename | Status (2026-12-21) | Initial Release | EOL Date | Remaining Horizon |
|---|---|---|---|---|---|
| Node.js 18 | Hydrogen | **EOL** | 2022-04-19 | Expired | None |
| Node.js 20 | Iron | **EOL** | 2023-04-17 | `2026-04-30` | Expired (previous `backend/Dockerfile`) |
| **Node.js 22** | Jod | Maintenance LTS | 2024-04-24 | `2027-04-30` | **~4 months** |
| **Node.js 24** | Krypton | **Maintenance LTS** | 2025-05-06 | **`2028-04-30`** | **~16 months (SELECTED)** |
| Node.js 26 | — | Active LTS | 2026-05-05 | `2029-04-30` | ~28 months (not yet matched to host) |

**Why Node.js 24 LTS was chosen over Node.js 22 LTS:**
1. **4× longer maintenance runway** (`2028-04-30` vs `2027-04-30`, avoiding another emergency runtime upgrade in 4 months).
2. **Exact parity with the host development/test runtime (`v24.18.0`)** — all `237` backend tests, `25` mobile tests, and the Vite build are already proven on Node 24.
3. **Node 24 OpenSSL 3.5 crypto hardening** enforces `>=2048`-bit key lengths cleanly (verified against configured Firebase credentials without exposing secrets).
4. **Avoids bleeding-edge mismatch:** Node 26 is newer than the current host runtime and adds unnecessary migration risk without being required by any dependency.

---

## 2. Dependency & Platform Compatibility Matrix

| Component | Version | Node 22 LTS | Node 24 LTS | Notes / Evidence |
|---|---|---|---|---|
| **Official Alpine Docker Image** | `node:24-alpine` | Available | **Available** | Pulled digest `sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f` |
| **`firebase-admin`** | `14.7.0` | Supported (`>=22`) | **Supported (`>=22`)** | Requires modular subpath imports (`firebase-admin/app`, `firebase-admin/auth`) |
| **`mongoose` / `mongodb`** | `9.13.6` / `7.9.1` | Supported | **Supported** | Verified ACID commit/abort/race & Jest 29 (`runtimeAdapters`) |
| **`bcrypt` (native)** | `6.0.0` | Supported | **Supported** | Prebuilt N-API musl binary — verify in fresh `node:24-alpine` container build |
| **`express`** | `5.2.1` | Supported | **Supported** | Verified full HTTP/security/rate-limit suite |
| **`socket.io` + `@socket.io/redis-adapter`** | `4.8.4` / `8.3.0` | Supported | **Supported** | Verified WebSocket auth, rooms, Redis adapter |
| **`ioredis`** | `5.10.0` | Supported | **Supported** | Verified cache invalidation & Lua rate-limit store |
| **`nodemailer` / `morgan`** | `10.6.10` / `1.12.1` | Supported | **Supported** | Verified in full backend suite |
| **`jest` (backend)** | `29.7.0` | Supported | **Supported** | `19/19` suites (`237/237` tests) passing on `v24.18.0` |
| **Frontend (`vite@5` / `tsc@5.6`)** | `react@18.3.1` | Supported | **Supported** | Builds cleanly on `v24.18.0` (`3,053` modules) |
| **Mobile (`expo@54` / `rn@0.81.5`)** | `jest@30.5.2` | Supported | **Supported** | `6/6` suites (`25/25` tests) passing on `v24.18.0` |
