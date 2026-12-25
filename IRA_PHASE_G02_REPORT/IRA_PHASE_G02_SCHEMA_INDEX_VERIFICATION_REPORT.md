# IRA Phase G-02 — Complete Schema & Index Verification Report

**Date:** 2026-12-21  
**Workstreams:** `G02-04` & `G02-05`  
**Method:** Source inspection of all 6 models in `backend/models/`, live index/restore verification on disposable `ira_backup_src`/`ira_backup_dst`, and strictly read-only check of `microlend`.

---

## 1. Complete Model-to-Database Index Matrix

| Collection | Index Name | Keys & Order | Unique | Partial Filter / TTL | `microlend` (Read-Only) | Disposable RS (`ira_backup_dst`) | Classification |
|---|---|---|---|---|---|---|---|
| `users` | `_id_` | `{ _id: 1 }` | No | — | Present | Present | Present & valid |
| `users` | `phone_1` | `{ phone: 1 }` | **Yes** | `{ phone: { $type: 'string', $gt: '' } }` | Present | Present | Present & valid |
| `users` | `email_1` | `{ email: 1 }` | **Yes** | `{ email: { $type: 'string', $gt: '' } }` | Present | Present | Present & valid |
| `users` | `firebaseUid_1` | `{ firebaseUid: 1 }` | **Yes** | `{ firebaseUid: { $type: 'string', $gt: '' } }` | Present | Present | Present & valid |
| `loans` | `_id_` | `{ _id: 1 }` | No | — | Present | Present | Present & valid |
| `loans` | `lenderId_1_status_1_createdAt_-1` | `{ lenderId: 1, status: 1, createdAt: -1 }` | No | — | Present | Present | Present & valid (primary listing) |
| `loans` | `lenderId_1_deletedAt_-1` | `{ lenderId: 1, deletedAt: -1 }` | No | — | Present | Present | Present & valid (history) |
| `loans` | `lenderId_1_borrowerName_1` | `{ lenderId: 1, borrowerName: 1 }` | No | — | Present | Present | Present & valid (search) |
| `loans` | `borrowerId_1_status_1` | `{ borrowerId: 1, status: 1 }` | No | — | Present | Present | Present & valid (borrower dashboard) |
| `loans` | `lender_1_status_1_createdAt_-1` | `{ lender: 1, status: 1, createdAt: -1 }` | No | — | Present | Absent | **Legacy candidate — Approval required** |
| `loans` | `lender_1_deletedAt_-1` | `{ lender: 1, deletedAt: -1 }` | No | — | Present | Absent | **Legacy candidate — Approval required** |
| `loans` | `lender_1_borrowerName_1` | `{ lender: 1, borrowerName: 1 }` | No | — | Present | Absent | **Legacy candidate — Approval required** |
| `payments` | `_id_` | `{ _id: 1 }` | No | — | Present | Present | Present & valid |
| `payments` | `lenderId_1_paymentDate_-1` | `{ lenderId: 1, paymentDate: -1 }` | No | — | Present | Present | Present & valid (lender history) |
| `payments` | `loanId_1_paymentDate_-1` | `{ loanId: 1, paymentDate: -1 }` | No | — | Present | Present | Present & valid (per-loan lookup) |
| `payments` | `lenderId_1_status_1_paymentDate_-1` | `{ lenderId: 1, status: 1, paymentDate: -1 }` | No | — | Present | Present | Present & valid (lender reports) |
| `payments` | `borrowerId_1_paymentDate_-1` | `{ borrowerId: 1, paymentDate: -1 }` | No | — | Present | Present | Present & valid (borrower history/reports) |
| `payments` | `lenderId_1_idempotencyKey_1` | `{ lenderId: 1, idempotencyKey: 1 }` | **Yes** | `{ idempotencyKey: { $type: 'string', $gt: '' } }` | Present | Present | Present & valid |
| `payments` | `lender_1_paymentDate_-1` | `{ lender: 1, paymentDate: -1 }` | No | — | Present | Absent | **Legacy candidate — Approval required** |
| `payments` | `loan_1_paymentDate_-1` | `{ loan: 1, paymentDate: -1 }` | No | — | Present | Absent | **Legacy candidate — Approval required** |
| `payments` | `lender_1_status_1_paymentDate_-1` | `{ lender: 1, status: 1, paymentDate: -1 }` | No | — | Present | Absent | **Legacy candidate — Approval required** |
| `otps` | `_id_`, `email_1`, `expiresAt_1`, `email_1_purpose_1` | TTL `0` + unique `(email, purpose)` | Mixed | `expireAfterSeconds: 0` | Present | Verified in schema | Present & valid |
| `borrowerinvites` | `_id_`, `tokenHash_1`, `expiresAt_1`, `userId_1` | TTL `0` + unique `tokenHash` | Mixed | `expireAfterSeconds: 0` | Present | Present | Present & valid |
| `passwordresettokens` | `_id_`, `tokenHash_1`, `expiresAt_1`, `userId_1` | TTL `0` + unique `tokenHash` | Mixed | `expireAfterSeconds: 0` | **Missing** (collection not yet created) | **Present & Verified** | Safe additive — created on first reset write or approved migration |

---

## 2. Read-Only Safety Verification on `microlend` (`G02-05`)

- Database identity confirmed: `microlend` (`MongoDB 8.3.4`, standalone, `setName: null`)
- Counts unchanged from G-01: `users: 12`, `loans: 4`, `payments: 2`, `otps: 0`, `borrowerinvites: 0`, `passwordresettokens`: absent.
- Duplicate preflight: **`0` duplicate groups** across all 6 unique constraints.
- Zero PII printed. Zero writes, index creations, or index drops performed.
