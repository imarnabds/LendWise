# IRA Phase G-01 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Working Tree Entries:** `135` modified/untracked entries (all preserved; checkpoint backed up to `scratch/pre_phase_g01_backup/`)

---

## 1. Versions & Configured Topology (Secret-Safe)

| Attribute | Value |
|---|---|
| Configured DB Name | `microlend` *(connection URI & credentials redacted)* |
| MongoDB Server Version | `8.3.4` |
| Mongoose Version | `9.9.5` (declared `^9.2.2` in `backend/package.json`) |
| MongoDB Node Driver Version | `7.5.0` |
| Local `microlend` Topology | Standalone (`isWritablePrimary: true`, `setName: null`, `maxWireVersion: 28`, `logicalSessionTimeoutMinutes: 30`) |
| Transaction Helper | `paymentService.supportsTransactions()` (`hello: 1` command checking `setName` or `msg === 'isdbgrid'`) |
| Fail-Closed Guard | `REQUIRE_TRANSACTIONS=true` returns HTTP `503` when `supportsTransactions()` is `false` |

---

## 2. Database & Collection Inventory (`microlend`, Read-Only)

| Collection | Document Count | Mongoose Model |
|---|---:|---|
| `users` | `12` | [`backend/models/User.js`](file:///<workspace>/backend/models/User.js) |
| `loans` | `4` | [`backend/models/Loan.js`](file:///<workspace>/backend/models/Loan.js) |
| `payments` | `2` | [`backend/models/Payment.js`](file:///<workspace>/backend/models/Payment.js) |
| `otps` | `0` | [`backend/models/Otp.js`](file:///<workspace>/backend/models/Otp.js) |
| `borrowerinvites` | `0` | [`backend/models/BorrowerInvite.js`](file:///<workspace>/backend/models/BorrowerInvite.js) |
| `passwordresettokens` | *(collection not yet created)* | [`backend/models/PasswordResetToken.js`](file:///<workspace>/backend/models/PasswordResetToken.js) |

---

## 3. Financial Operations Requiring Transactions

- **`paymentService.recordPayment()`:** Atomically validates ownership/balance, updates `Loan.amountPaid` / `Loan.remainingBalance` / `Loan.status`, and inserts the `Payment` document inside a single MongoDB session transaction when running against a replica set / `mongos`.
- **Standalone-safe atomic alternatives:** `BorrowerInvite.consumeInvite()` and `PasswordResetToken.consumeToken()` use single-document `findOneAndDelete`; `changePassword()` and `resetPassword()` update `password` and `tokenVersion` in one `user.save()` write.

---

## 4. Available Local Tooling

| Tool | Status |
|---|---|
| `C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe` | **Installed** (used for isolated temp replica set on port `27018`) |
| `docker.exe` / `docker-compose.exe` | Installed, **daemon not running** (`docker_engine` pipe unavailable) |
| `mongosh` | **Not installed** |
| `mongodump` / `mongorestore` | **Not installed** (Phase G01-05 live binary cycle **Environment Blocked**) |

---

## 5. Verification Strategy & Safety Boundaries

- Zero writes, index changes, migrations, or `syncIndexes()` against `microlend`.
- All ACID commit/abort/concurrency tests run against an ephemeral single-node replica set (`g01rs`, port `27018`, DB `ira_phase_g01_rs`, temp dbpath deleted afterward).
- `microlend` inspected exclusively via verified read-only metadata and PII-free count queries.
