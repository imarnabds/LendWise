# Verification & Test Report — IRA Final Release Candidate

**Environment:** Windows, Node.js 24 LTS (`v24.18.0`), Python `3.10.11`, MongoDB `8.3` (isolated ephemeral local replica set), Docker Compose `v5.3.1`, no real `.env` file.
**Replica-Set Test Environment:** Isolated ephemeral `mongod.exe` (`C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe`, `--replSet rs0`, `127.0.0.1:27096`, `MONGO_URI_TEST` → `ira_test`, `REQUIRE_TRANSACTIONS=true`, temp `dbpath` deleted cleanly after run). *(Docker Desktop Linux engine was stopped after a host restart; original `MongoDB` service on port `27017` and `microlend` DB were NEVER touched.)*

## Verification Matrix

| Check | Status | Result |
|---|---|---|
| Backend `npm ci` | **Passed** | `566` packages (`9 s`) |
| Backend full 28-suite live MongoDB `8.3` RS run (`--runInBand`) | **Passed** | **`28/28` suites, `302/302` tests** (`48.464 s`, exit `0`, temp `mongod` stopped & removed) |
| `paymentTransactionSafety.test.js` | **Passed** | **`15/15` tests** (mandatory keys, replay/`409`, 6-way race, standalone `503` even with `REQUIRE_TRANSACTIONS='false'`, `validateEnv` rejection across all 4 envs, HTTP retry-tamper capped at `5`, factory clamping, `notes` validation/persistence/`409` hash conflict, `installmentId` stripped, `WriteConflict` retry + single post-commit event emission, exhausted retries, `UnknownTransactionCommitResult` same-session commit retry, rollback, sequential payments + closure, `GET /api/payments/by-idempotency-key/:key` owner reconciliation & cross-lender isolation) |
| `concurrency.test.js` | **Passed** | **`4/4` tests** (`[201×1, 400×9]`, `Accepted: 1 \| Rejected: 9`, final `amountPaid=1100`, `remainingBalance=0`, `Closed`) |
| Backend production `npm audit` | **Passed** | **`0` advisories** (`0` crit, `0` high, `0` mod, `0` low) |
| Frontend `npm ci` + `npm run build` | **Passed** | `382` packages (`13 s`); **`3,071` modules, `0` errors** (`6.76 s`) |
| Frontend ESLint (`npm run lint`) | **Passed** | **`0` errors, `4` dev-only HMR warnings** (exit `0`) |
| Web durable storage, isolation & retry matrix (`test_web_durable_intent_and_retry.mjs`, Node 24) | **Passed** | **All assertions passed** (unavailable/quota/read-back-mismatch fail closed, no silent memory fallback, cross-account isolation Lender A → B → A, missing owner blocked, no `borrowerName`/tokens stored, HTTP `408`/`429`/`500`/`502`/`503`/`504` + `409 IDEMPOTENCY_CONFLICT` + `401` + definitive `400`/`403`/`404`) |
| Frontend React/Playwright E2E tests | **Not applicable** | No `test` script in `frontend/package.json` |
| Frontend production `npm audit` (2026-12-25) | **Findings remain (NOT clean)** | **`6` advisories** (**`0` critical**, `5` high, `1` moderate) |
| Mobile `npm ci` + Jest + `tsc --noEmit` | **Passed** | `1,353` packages (`20 s`); **`9/9` suites, `48/48` tests** (`5.386 s`); `tsc` exit `0` |
| Mobile durable storage, isolation & E2E replay (`durablePaymentIntent.test.ts`, simulated `SecureStorageAdapter`) | **Passed** | Unavailable/write-throw/read-back-mismatch fail closed, Lender A → B → A isolation, minimized fields, `408`/`429`/`500`/`502`/`503`/`504`/`TypeError`/`AbortError`/`TimeoutError`/`409 TRANSACTION_CONFLICT`/`409 IDEMPOTENCY_CONFLICT`, 10-step lost-response restart replay (`1` payment, `balance=7500`) |
| Mobile production `npm audit` (2026-12-25) | **Findings remain (NOT clean)** | **`34` advisories** (**`0` critical**, `18` high, `15` moderate, `1` low) |
| Docker Compose static validation (6 files, using `.env.*.example` templates) | **Passed** | **`6/6` exit `0`** (zero containers started/stopped) |
| Physical mobile hardware / iOS/Android SecureStore / EAS runtime | **Blocked / Untested** | Simulated adapter unit tests only; no real device/emulator validation performed |
| External $0/mo cloud pilot services | **Not run / Blocked** | Not provisioned |

## Fresh Production Dependency Audit Summary (2026-12-25)

| Package | Total | Critical | High | Moderate | Low | Notable Details |
|---|---|---|---|---|---|---|
| Backend | **`0`** | 0 | 0 | 0 | 0 | Clean |
| Frontend | **`6`** | **0** | 5 | 1 | 0 | **NOT clean** — `firebase@13.5.1` cluster (`4` high, semver-major), `i18next@27.2.16` (`1` mod, semver-major), newly published transitive `es-toolkit >=1.26.0 <1.53.1` (`1` high, `fix=true`) |
| Mobile | **`34`** | **0** | 18 | 15 | 1 | **NOT clean** — transitive Expo 54 / RN 0.81 advisories |
