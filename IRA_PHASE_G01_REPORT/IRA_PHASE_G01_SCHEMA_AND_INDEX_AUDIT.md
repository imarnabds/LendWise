# IRA Phase G-01 — Schema & Index Integrity Audit

**Date:** 2026-12-21  
**Workstream:** `G01-02`  
**Method:** Source inspection of all 6 Mongoose models + strictly read-only metadata/duplicate-preflight probe on `microlend` (`scratch/g01_readonly_audit.js`). **Zero writes, zero PII printed.**

---

## 1. Live `microlend` vs Schema Index Inventory

### `users` (`12` documents)
| Index Name | Keys | Unique | Partial Filter / TTL | Schema Status |
|---|---|---|---|---|
| `_id_` | `{ _id: 1 }` | No | — | Default |
| `phone_1` | `{ phone: 1 }` | **Yes** | `{ phone: { $type: 'string', $gt: '' } }` | **Matches `User.js`** |
| `email_1` | `{ email: 1 }` | **Yes** | `{ email: { $type: 'string', $gt: '' } }` | **Matches `User.js`** |
| `firebaseUid_1` | `{ firebaseUid: 1 }` | **Yes** | `{ firebaseUid: { $type: 'string', $gt: '' } }` | **Matches `User.js`** |

*(MongoDB error-code-67 `$ne` defect from the original master audit is **already resolved** on `microlend`.)*

### `loans` (`4` documents)
| Index Name | Keys | Status |
|---|---|---|
| `_id_` | `{ _id: 1 }` | Default |
| `lenderId_1_status_1_createdAt_-1` | `{ lenderId: 1, status: 1, createdAt: -1 }` | Matches `Loan.js` |
| `lenderId_1_deletedAt_-1` | `{ lenderId: 1, deletedAt: -1 }` | Matches `Loan.js` |
| `lenderId_1_borrowerName_1` | `{ lenderId: 1, borrowerName: 1 }` | Matches `Loan.js` |
| `borrowerId_1_status_1` | `{ borrowerId: 1, status: 1 }` | Matches `Loan.js` |
| `lender_1_status_1_createdAt_-1` | `{ lender: 1, status: 1, createdAt: -1 }` | **Legacy/Unused** (old field `lender`) |
| `lender_1_deletedAt_-1` | `{ lender: 1, deletedAt: -1 }` | **Legacy/Unused** (old field `lender`) |
| `lender_1_borrowerName_1` | `{ lender: 1, borrowerName: 1 }` | **Legacy/Unused** (old field `lender`) |

### `payments` (`2` documents)
| Index Name | Keys | Unique / Partial Filter | Status |
|---|---|---|---|
| `_id_` | `{ _id: 1 }` | No | Default |
| `lenderId_1_paymentDate_-1` | `{ lenderId: 1, paymentDate: -1 }` | No | Matches `Payment.js` |
| `loanId_1_paymentDate_-1` | `{ loanId: 1, paymentDate: -1 }` | No | Matches `Payment.js` |
| `lenderId_1_status_1_paymentDate_-1` | `{ lenderId: 1, status: 1, paymentDate: -1 }` | No | Matches `Payment.js` |
| `borrowerId_1_paymentDate_-1` | `{ borrowerId: 1, paymentDate: -1 }` | No | Matches `Payment.js` |
| `lenderId_1_idempotencyKey_1` | `{ lenderId: 1, idempotencyKey: 1 }` | **Yes** (`{ idempotencyKey: { $type: 'string', $gt: '' } }`) | Matches `Payment.js` |
| `lender_1_paymentDate_-1` | `{ lender: 1, paymentDate: -1 }` | No | **Legacy/Unused** (old field `lender`) |
| `loan_1_paymentDate_-1` | `{ loan: 1, paymentDate: -1 }` | No | **Legacy/Unused** (old field `loan`) |
| `lender_1_status_1_paymentDate_-1` | `{ lender: 1, status: 1, paymentDate: -1 }` | No | **Legacy/Unused** (old field `lender`) |

### `otps` (`0` documents)
- `_id_`, `email_1`, `expiresAt_1` (`expireAfterSeconds: 0`), `email_1_purpose_1` (unique). All match `Otp.js`.

### `borrowerinvites` (`0` documents)
- `_id_`, `tokenHash_1` (unique), `expiresAt_1` (`expireAfterSeconds: 0`), `userId_1`. All match `BorrowerInvite.js`.

### `passwordresettokens` (collection not yet created on `microlend`)
- Expected from `PasswordResetToken.js`: `_id_`, `tokenHash_1` (unique), `expiresAt_1` (`expireAfterSeconds: 0`), `userId_1`.

---

## 2. Duplicate Preflight on `microlend` (PII-Free Counts Only)

| Constraint | Records Examined | Non-Empty | Missing/Null/Empty | Duplicate Groups | Docs Affected | Safe to Create? |
|---|---:|---:|---:|---:|---:|---|
| `users.phone` | `12` | `9` | `3` | **`0`** | `0` | **Yes** |
| `users.email` | `12` | `6` | `6` | **`0`** | `0` | **Yes** |
| `users.firebaseUid` | `12` | `3` | `9` | **`0`** | `0` | **Yes** |
| `payments.(lenderId, idempotencyKey)` | `2` | `0` | `2` | **`0`** | `0` | **Yes** |
| `borrowerinvites.tokenHash` | `0` | `0` | `0` | **`0`** | `0` | **Yes** |
| `passwordresettokens.tokenHash` | `0` | `0` | `0` | **`0`** | `0` | **Yes** |

*(Partial filter `{ $type: 'string', $gt: '' }` properly excludes missing, null, and empty-string optional values.)*

---

## 3. Minor Index Optimization Notes (Non-Blocking)

1. **6 Legacy Indexes:** `loans` has 3 `lender_*` indexes and `payments` has 3 `lender_*`/`loan_*` indexes on obsolete field names. Safe to drop only via a separate **owner-approved** cleanup operation (never auto-dropped).
2. **TTL Semantics:** `expiresAt_1` (`expireAfterSeconds: 0`) matches `expiresAt` `Date` fields on `Otp`, `BorrowerInvite`, and `PasswordResetToken`. (Remember MongoDB's TTL monitor runs ~every 60s, so app code always enforces `new Date() > record.expiresAt` explicitly.)
3. **Optional future index:** `{ lenderId: 1, deletedAt: 1, createdAt: -1 }` and `{ borrowerId: 1, deletedAt: 1, createdAt: -1 }` on `loans` if Phase H load tests show sort overhead at scale.
