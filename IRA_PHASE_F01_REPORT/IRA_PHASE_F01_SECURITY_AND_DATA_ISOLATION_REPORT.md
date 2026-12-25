# IRA Phase F-01 — Security & Data Isolation Report

**Date:** 2026-12-21

---

## 1. Server-Side Identity & Role Enforcement

- **No Client-Supplied Scoping Trusted:** Both `getPayments` and `getReports` derive identity (`actor.id || actor._id`) and role (`(actor.role || '').toUpperCase()`) strictly from the verified JWT payload attached by authentication middleware. Query parameters such as `borrowerId`, `lenderId`, or `role` are ignored.
- **Unauthenticated Access Rejected:** `GET /api/payments` without a valid Bearer token returns **`401`** (verified in `phaseF01.test.js`).
- **Role-Keyed Redis Cache Isolation:** `getReports` now keys cache entries by `reports:${actorId}:${normalizedRole}`, preventing any possibility of cross-role cache collision.

---

## 2. Tenant Isolation Verification Matrix

| Scenario | Verified By | Result |
|---|---|---|
| Lender A cannot see Lender B / Borrower B payments | `phaseF01.test.js` (`F01-01`) | **PASS** |
| Borrower A cannot see Borrower B / Lender B payments | `phaseF01.test.js` (`F01-01`) | **PASS** |
| Borrower A search for `"Beta"` (Beta Lender) returns `0` rows | `phaseF01.test.js` (`F01-01`) | **PASS** |
| Lender A reports exclude Beta/Bharat payments | `phaseF01.test.js` (`F01-02`) | **PASS** |
| Borrower A reports exclude Beta/Bharat payments | `phaseF01.test.js` (`F01-02`) | **PASS** |
| Borrower B and Lender B reports match only their own `₹7,000` payment | `phaseF01.test.js` (`F01-02`) | **PASS** |
| Empty borrower receives empty `revenueTrend` & `recentTransactions` (no leak) | `phaseF01.test.js` (`F01-02`) | **PASS** |
| Borrower A PDF & Excel exports contain `Asha Borrower` / `15,000` and exclude `Bharat Borrower` & `Beta Lender` | `phaseF01.test.js` (Export) | **PASS** |
| Lender A PDF & Excel exports contain `Alpha Lender` / `Asha Borrower` and exclude `Bharat Borrower` | `phaseF01.test.js` (Export) | **PASS** |

---

## 3. Safe Handling of Missing / Deleted References & Input Safety

- **Orphaned `lenderId` / Deleted Lender User:** `getPayments` and `getReports` check `lenderDoc && lenderDoc.name` and fall back to `'Unknown Lender'`. They never crash with null-dereference errors and never substitute the borrower's name into the lender slot. Verified explicitly in `phaseF01.test.js` with a raw orphaned MongoDB payment document (`F01-ORPHAN`), cleaned up in `finally`.
- **Missing Snapshot `borrowerName`:** Falls back to populated `borrowerDoc.name`, then `'Unknown Borrower'`.
- **ReDoS / Regex Injection Protection:** Borrower search input is sanitized with `escapeRegex()` before querying `User.name`, `reference`, and `type`.
- **Database Safety:** Original `microlend` database was never queried for writes, dropped, migrated, or re-indexed during Phase F-01.
