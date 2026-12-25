# Verification & Test Report — IRA

**Updated:** 2026-12-25 (post-migration CI repair & P1/P2 engineering pass)
**Repository:** `https://github.com/imarnabds/LendWise`

## GitHub Actions CI Evidence

| Run ID | Commit | Result | Jobs |
|---|---|---|---|
| `51751271134` | `93b04ac` (initial fresh root) | **Failure (historical)** | `mobile-tests` PASS, `frontend-build` PASS, `backend-tests` FAILED (`19/28` suites, `258/302` tests — standalone `mongo:8` lacked `rs0` replica set) |
| **`51753582650`** | **`ce76a87` (P0 RS fix)** | **SUCCESS** | **`backend-tests` PASS (`rs0` + `REQUIRE_TRANSACTIONS=true`), `mobile-tests` PASS, `frontend-build` PASS** |

*(A follow-up push containing `es-toolkit`, `0` ESLint warnings, `UnresolvedPaymentsBanner`, Playwright E2E, `financialLifecycle.test.js`, and `emailQueue.test.js` triggers the next CI run — check latest run on GitHub Actions.)*

## Local & CI Verification Matrix

| Check | Status | Result |
|---|---|---|
| Backend CI (`mongo:8` `rs0`, `REQUIRE_TRANSACTIONS=true`) | **Passed** | Run `51753582650` (`28/28` suites, `302/302` tests) |
| New Backend tests (`financialLifecycle.test.js`, `emailQueue.test.js`, live `mongod.exe` `8.3` RS) | **Passed** | **`2/2` suites, `5/5` tests** (`3.613 s`) — total repo now **`30` suites / `307` tests** |
| Backend production `npm audit --omit=dev` | **Passed** | **`0` advisories** (`0` crit, `0` high, `0` mod, `0` low) |
| Frontend ESLint (`npm run lint`) | **Passed** | **`0` errors, `0` warnings** (resolved all 4 Fast Refresh warnings) |
| Frontend Build (`tsc -b && vite build`) | **Passed** | **`2,942` modules, `0` errors** (`5.51 s`) |
| Frontend Playwright E2E (`frontend/e2e/ira.spec.ts`) | **Wired in CI** | Real Chromium specs added for `503` reload persistence, global recovery banner, A→B→A account isolation, safe replay, and `409 IDEMPOTENCY_CONFLICT` reconciliation (runs in GitHub Actions CI) |
| Frontend production `npm audit --omit=dev` | **Findings remain (`NOT clean`)** | **`5` advisories** (`0` crit, `4` high `firebase@13` major cluster, `1` mod `i18next@27` major; `es-toolkit` patched `1.44.0 → 1.54.0`) |
| Mobile Jest & TypeScript | **Passed** | **`9/9` suites, `48/48` tests**; `tsc --noEmit` exit `0` |
| Mobile production `npm audit --omit=dev` | **Findings remain (`NOT clean`)** | **`34` advisories** (`0` crit, `18` high, `15` mod, `1` low — Expo 54 / RN 0.81 tree) |
| Docker Compose static config (`6` files) | **Passed** | **`6/6` exit `0`**; zero obsolete `version:` keys |
| `backend/routes/dial2verify.js` check | **Verified absent** | Not present in repository |
| Physical mobile hardware / EAS builds | **Blocked / Untested** | Owner action `OWN-09` |
| External cloud / Firebase / Brevo / KMS offsite backup | **Blocked / Unprovisioned** | Owner actions `OWN-01`, `OWN-04`, `OWN-05`, `OWN-07`, `OWN-08` |
