# IRA Phase F-01 — API Contract Report

**Date:** 2026-12-21  
**Compatibility:** Strictly backward-compatible (additive optional fields only; zero removed or renamed fields).

---

## 1. `GET /api/payments` — Paginated Payment History

- **Authentication:** Required (`Authorization: Bearer <jwt>`). Unauthenticated requests return `401`.
- **Tenant Scoping:** Exclusively derived from server-side `req.user.role` and `req.user.id`:
  - `LENDER`: `{ lenderId: actorId }`
  - `BORROWER`: `{ borrowerId: actorId }`

### Before (Borrower Actor — Defective)
```json
{
  "payments": [
    {
      "id": "QA-TXN-102",
      "date": "2026-11-05",
      "relatedParty": "QA Borrower One",
      "type": "Principal + Interest",
      "amount": 5000,
      "mode": "Bank Transfer",
      "status": "Completed",
      "ref": "QA-TXN-102",
      "loanId": "6b293e5b3a25ed16afaa3dad",
      "paymentId": "6b293e5b3a25ed16afaa3db2",
      "principalPortion": 4000,
      "interestPortion": 1000
    }
  ],
  "pagination": { "currentPage": 1, "totalPages": 1, "totalRecords": 3, "limit": 20 }
}
```

### After (Borrower Actor — Captured Live from `microlend_e09_qa`)
```json
{
  "payments": [
    {
      "id": "QA-TXN-102",
      "date": "2026-11-05",
      "relatedParty": "QA Lender One",
      "lenderName": "QA Lender One",
      "borrowerName": "QA Borrower One",
      "type": "Principal + Interest",
      "amount": 5000,
      "mode": "Bank Transfer",
      "status": "Completed",
      "ref": "QA-TXN-102",
      "loanId": "6b293e5b3a25ed16afaa3dad",
      "paymentId": "6b293e5b3a25ed16afaa3db2",
      "principalPortion": 4000,
      "interestPortion": 1000
    }
  ],
  "pagination": { "currentPage": 1, "totalPages": 1, "totalRecords": 3, "limit": 20 }
}
```

### After (Lender Actor — Captured Live from `microlend_e09_qa`)
```json
{
  "payments": [
    {
      "id": "QA-TXN-102",
      "date": "2026-11-05",
      "relatedParty": "QA Borrower One",
      "lenderName": "QA Lender One",
      "borrowerName": "QA Borrower One",
      "type": "Principal + Interest",
      "amount": 5000,
      "mode": "Bank Transfer",
      "status": "Completed",
      "ref": "QA-TXN-102",
      "loanId": "6b293e5b3a25ed16afaa3dad",
      "paymentId": "6b293e5b3a25ed16afaa3db2",
      "principalPortion": 4000,
      "interestPortion": 1000
    }
  ],
  "pagination": { "currentPage": 1, "totalPages": 1, "totalRecords": 3, "limit": 20 }
}
```

### Additive Fields
| Field | Type | Description |
|---|---|---|
| `lenderName` | `string` (optional) | Resolved from populated `lenderId.name`; falls back to `'Unknown Lender'` if missing/deleted. |
| `borrowerName` | `string` (optional) | Snapshot `payment.borrowerName`, else populated `borrowerId.name`, else `'Unknown Borrower'`. |

---

## 2. `GET /api/payments/reports` — Role-Scoped Analytics

- **Authentication:** Required (`Authorization: Bearer <jwt>`).
- **Cache Key:** `reports:${actorId}:${normalizedRole}` (TTL `120 s`). Invalidated on payment creation via `reports:${loan.lenderId}*` and `reports:${loan.borrowerId}*`.
- **Tenant Scoping:**
  - `LENDER`: `{ lenderId: actorObjId, status: 'Completed' }`
  - `BORROWER`: `{ borrowerId: actorObjId, status: 'Completed' }`

### Before (Borrower Actor — Defective)
```json
{
  "revenueTrend": [],
  "paymentConsistency": [
    { "name": "On Time", "value": 0 },
    { "name": "Late (1-7 days)", "value": 0 },
    { "name": "Overdue (7+ days)", "value": 0 }
  ],
  "recentTransactions": []
}
```

### After (Borrower Actor — Captured Live from `microlend_e09_qa`)
```json
{
  "revenueTrend": [
    { "name": "Sep", "principalCollected": 1800, "interestEarned": 200 },
    { "name": "Oct", "principalCollected": 4000, "interestEarned": 1000 },
    { "name": "Nov", "principalCollected": 4000, "interestEarned": 1000 }
  ],
  "paymentConsistency": [
    { "name": "On Time", "value": 2 },
    { "name": "Late (1-7 days)", "value": 1 },
    { "name": "Overdue (7+ days)", "value": 0 }
  ],
  "recentTransactions": [
    {
      "date": "2026-11-05",
      "borrower": "QA Borrower One",
      "lenderName": "QA Lender One",
      "relatedParty": "QA Lender One",
      "type": "Principal + Interest",
      "amount": 5000,
      "mode": "Bank Transfer",
      "status": "Completed"
    },
    {
      "date": "2026-10-05",
      "borrower": "QA Borrower One",
      "lenderName": "QA Lender One",
      "relatedParty": "QA Lender One",
      "type": "Principal + Interest",
      "amount": 5000,
      "mode": "UPI",
      "status": "Completed"
    },
    {
      "date": "2026-09-12",
      "borrower": "QA Borrower One",
      "lenderName": "QA Lender One",
      "relatedParty": "QA Lender One",
      "type": "EMI Payment",
      "amount": 2000,
      "mode": "Cash",
      "status": "Completed"
    }
  ]
}
```

### After (Lender Actor — Captured Live from `microlend_e09_qa`)
Same numeric aggregates (`Sep` `1800`/`200`, `Oct` `4000`/`1000`, `Nov` `4000`/`1000`; `On Time: 2`, `Late: 1`, `Overdue: 0`), with `recentTransactions[].relatedParty === "QA Borrower One"` (and `borrower === "QA Borrower One"`, `lenderName === "QA Lender One"`).

---

## 3. Export Endpoints (Unchanged Contract)

| Endpoint | Role | Live Status | Bytes | Format Check |
|---|---|---|---|---|
| `GET /api/reports/pdf` | Borrower | `200 OK` | `3,458` | Starts with `%PDF-` |
| `GET /api/reports/excel` | Borrower | `200 OK` | `6,458` | Valid SpreadsheetML XML |
| `GET /api/reports/pdf` | Lender | `200 OK` | `3,865` | Starts with `%PDF-` |
| `GET /api/reports/excel` | Lender | `200 OK` | `7,126` | Valid SpreadsheetML XML |
