# IRA Mobile Applications Architecture

This repository contains the foundation for two separately installable React Native / Expo mobile applications (pilot/evaluation release; native device builds pending) sharing a unified core package:

1. **IRA Borrower** (`com.lendwise.borrower`)
2. **IRA Lender** (`com.lendwise.lender`)

Both applications connect to the existing IRA Express 5 / Node.js backend on Render and MongoDB Atlas via REST APIs and authenticated Socket.IO streams. **Neither mobile application connects directly to MongoDB.**

---

## Architecture Overview

```
mobile/
├── packages/
│   └── shared/                      # @lendwise/shared package
│       ├── src/
│       │   ├── api/                 # REST API client, timeout, auth header injection, 401 handler
│       │   ├── auth/                # expo-secure-store session management, roleGuard
│       │   ├── components/          # Reusable UI components (StatCard, ScreenContainer, etc.)
│       │   ├── config/              # Environment config & backend secret leak prevention
│       │   ├── socket/              # Socket.IO client with authoritative reconnect sync
│       │   ├── theme/               # Palettes: Sapphire (Borrower) vs Emerald (Lender)
│       │   └── types/               # TypeScript interfaces for auth, loans, payments, sockets
│       └── tsconfig.json
├── apps/
│   ├── borrower/                    # LendWise Borrower Expo Application
│   │   ├── app.json                 # com.lendwise.borrower, scheme: lendwise-borrower
│   │   ├── metro.config.js          # Monorepo resolution for @lendwise/shared
│   │   ├── src/
│   │   │   ├── navigation/          # AuthStack, BorrowerTabs, RootNavigator
│   │   │   └── screens/             # Dashboard, MyLoans, UpcomingDues, Connectivity, Settings
│   │   ├── App.tsx                  # Enforces targetAppRole="BORROWER"
│   │   └── index.ts                 # registerRootComponent entry point
│   │
│   └── lender/                      # LendWise Lender Expo Application
│       ├── app.json                 # com.lendwise.lender, scheme: lendwise-lender
│       ├── metro.config.js          # Monorepo resolution for @lendwise/shared
│       ├── src/
│       │   ├── navigation/          # AuthStack, LenderTabs, RootNavigator
│       │   └── screens/             # Dashboard, ActiveLoans, AddBorrower, PendingPayments, Connectivity, Settings
│       ├── App.tsx                  # Enforces targetAppRole="LENDER"
│       └── index.ts                 # registerRootComponent entry point
│
├── package.json                     # Root scripts for monorepo development & testing
└── jest.config.js                   # Jest suite runner
```

---

## Application Identifiers & Roles

| Specification | IRA Borrower | IRA Lender |
| :--- | :--- | :--- |
| **App Name** | IRA Borrower | IRA Lender |
| **Package ID (Android)** | `com.lendwise.borrower` | `com.lendwise.lender` |
| **Bundle ID (iOS)** | `com.lendwise.borrower` | `com.lendwise.lender` |
| **URL Scheme** | `lendwise-borrower` | `lendwise-lender` |
| **Primary Accent** | Sapphire Blue (`#3B82F6`) | Emerald Green (`#05DF72`) |
| **Dark Canvas** | `#0A0E17` | `#090D0C` |
| **Target Role** | `BORROWER` | `LENDER` |
| **Role Gating** | Rejects `LENDER` with switch prompt | Rejects `BORROWER` with switch prompt |

---

## Security & Session Architecture

1. **Hardware Secure Storage**:
   JWT tokens are stored using `expo-secure-store` (backed by iOS Keychain and Android Keystore with `AFTER_FIRST_UNLOCK`).
2. **Backend Secret Elimination**:
   No backend credentials (`JWT_SECRET`, `MONGO_URI`, SMTP passwords) are packaged into mobile bundles or configuration files.
3. **Server-Enforced Role Isolation**:
   Roles are determined authoritatively by the backend via JWT claims. If a user logs into the wrong app (e.g. a Lender attempting to access the Borrower app), the client-side `roleGuard` immediately flags a `roleMismatch`, blocks data retrieval, and displays the `RoleMismatchScreen`.
4. **401 Automatic Session Eviction**:
   Any expired or revoked session detected by `apiFetch` automatically clears the secure token and resets navigation to the `AuthStack`.

---

## Real-Time Synchronization Protocol

- **Socket.IO Event Notifications Only**:
  Socket events (`loan:created`, `payment:created`, `payment:updated`) are used strictly as trigger signals, never as the authoritative source of financial records.
- **Authoritative REST API Re-Sync**:
  Whenever the mobile client connects or reconnects to the Socket.IO server, the `onAuthoritativeSync` callback triggers a complete background re-fetch against `/api/loans`, guaranteeing eventual consistency.

---

## Environment Configuration

Configure environment variables via `.env` (for local dev) or EAS Build profiles (`development`, `staging`, `production` in `eas.json`). **There is no silent fallback to any legacy LendWise production URL.**

| Target | `EXPO_PUBLIC_APP_ENV` | `EXPO_PUBLIC_API_URL` | Notes |
|---|---|---|---|
| Android emulator | `development` | **Required:** `http://10.0.2.2:5000/api` | Unit-tested; runtime emulator untested |
| iOS simulator | `development` | **Required:** `http://localhost:5000/api` | Unit-tested; macOS simulator untested |
| Physical Android / iOS device | `development` | **Required:** reachable dev-machine LAN URL (e.g., `http://<dev-lan-ip>:5000/api`) | Unit-tested; physical hardware untested |
| Preview EAS build | `preview` | **Required:** explicit `https://...` URL | Fails closed if missing, HTTP, localhost, placeholder, or legacy |
| Staging EAS build | `staging` | **Required:** explicit `https://...` URL | Fails closed if missing, HTTP, localhost, placeholder, or legacy |
| Production EAS build | `production` | **Required:** explicit `https://...` **AND** `EXPO_PUBLIC_SOCKET_URL` | Fails closed if either is missing, HTTP, localhost, placeholder, or legacy |

```bash
# ── Unix / macOS / Linux shells ────────────────────────────────────────────
# Android emulator
EXPO_PUBLIC_APP_ENV=development EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api npm run start:borrower

# iOS simulator (macOS only)
EXPO_PUBLIC_APP_ENV=development EXPO_PUBLIC_API_URL=http://localhost:5000/api npm run start:borrower

# Physical Android or iOS device (replace with your dev machine's reachable LAN IP)
EXPO_PUBLIC_APP_ENV=development EXPO_PUBLIC_API_URL=http://<dev-machine-lan-ip>:5000/api npm run start:borrower

# Explicit staging / production override (replace with your real IRA Render origin)
EXPO_PUBLIC_APP_ENV=production EXPO_PUBLIC_API_URL=https://<your-ira-api>.onrender.com/api EXPO_PUBLIC_SOCKET_URL=https://<your-ira-api>.onrender.com npx eas build --platform android
```

```powershell
# ── Windows PowerShell ─────────────────────────────────────────────────────
# Android emulator
$env:EXPO_PUBLIC_APP_ENV='development'; $env:EXPO_PUBLIC_API_URL='http://10.0.2.2:5000/api'; npm run start:borrower

# iOS simulator (not runnable on Windows — documented for parity)
$env:EXPO_PUBLIC_APP_ENV='development'; $env:EXPO_PUBLIC_API_URL='http://localhost:5000/api'; npm run start:borrower

# Physical Android or iOS device (replace with your dev machine's reachable LAN IP)
$env:EXPO_PUBLIC_APP_ENV='development'; $env:EXPO_PUBLIC_API_URL='http://<dev-machine-lan-ip>:5000/api'; npm run start:borrower
```

> **Verification Honesty:** Fail-closed endpoint validation is **unit-tested only**. No real-device, Android emulator, or iOS simulator runtime testing has been performed in this release package.

---

## Commands to Run & Test

All commands can be executed from the `mobile/` root directory:

### Run Development Servers

```bash
# Launch IRA Borrower
npm run start:borrower

# Launch IRA Lender
npm run start:lender
```

### Run Native Emulators / Devices

```bash
# Android
npm run android:borrower
npm run android:lender

# iOS (macOS required)
npm run ios:borrower
npm run ios:lender
```

### Run Automated Unit & Security Tests

```bash
npm test
```

### Build Production Application Bundles (EAS Build)

```bash
# Borrower Android APK / AAB
cd apps/borrower && npx eas build --platform android

# Borrower iOS IPA
cd apps/borrower && npx eas build --platform ios

# Lender Android APK / AAB
cd apps/lender && npx eas build --platform android

# Lender iOS IPA
cd apps/lender && npx eas build --platform ios
```

---

## Production Verification Status

- [x] Shared package architecture & type safety
- [x] Role validation and mismatch isolation logic
- [x] Secure token storage via `expo-secure-store`
- [x] Socket.IO reconnect synchronization hooks
- [x] Borrower application screens & bottom tabs
- [x] Lender application screens & bottom tabs
- [x] Mobile unit test suite (8/8 suites, 38/38 tests passing)
- [x] Backend test suite (26/26 suites, 278/278 tests passing)
- [ ] Native device build execution, physical device testing, & app store submission (Blocked / pending)
