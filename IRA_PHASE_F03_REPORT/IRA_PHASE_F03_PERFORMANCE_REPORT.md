# IRA Phase F-03 — Performance Report

**Date:** 2026-12-21  
**Scope:** Diagnostic micro-benchmark comparing protected endpoint latency before and after adding the authoritative `User.findById(userId).select('role tokenVersion').lean()` lookup in `backend/middleware/auth.js`.  
**Disclaimer:** This is a **small local diagnostic benchmark** (100 sequential requests), **NOT** a 100-concurrent-user Phase H load-test certification.

---

## 1. Benchmark Setup

- **Script:** `scratch/f03_auth_bench.js`
- **Endpoint:** `GET /api/loans` (protected route that previously performed zero `User` DB lookup during auth)
- **Database:** Isolated local standalone MongoDB `microlend_f03_bench` (dropped cleanly after each run)
- **Warmup:** `10` requests prior to timing
- **Measured Requests:** `N = 100` sequential HTTP requests via `supertest`

---

## 2. Before vs After Results

| Metric | Before (Stateless JWT) | After (Authoritative DB `tokenVersion`) | Delta |
|---|---:|---:|---:|
| **Median latency** | `7.33 ms` | `8.65 ms` | **`+1.32 ms`** |
| **p95 latency** | `9.43 ms` | `10.85 ms` | **`+1.42 ms`** |
| **Average latency** | `7.45 ms` | `8.64 ms` | **`+1.19 ms`** |
| **Min latency** | `5.52 ms` | `6.43 ms` | `+0.91 ms` |
| **Max latency** | `12.73 ms` | `11.26 ms` | `-1.47 ms` |

---

## 3. Query Execution Plan Verification

```json
{
  "query": { "_id": "<ObjectId>" },
  "projection": { "role": 1, "tokenVersion": 1 },
  "winningPlanStage": "EXPRESS_IXSCAN",
  "totalDocsExamined": 1
}
```

- Uses the primary `_id` unique index (`EXPRESS_IXSCAN`), examining **exactly 1 document**.
- Minimal field projection (`role`, `tokenVersion`) — zero password/email/address/photo transfer.
- **No stale token-version caching added**, guaranteeing immediate revocation.
- On Redis report invalidation, replacing `KEYS reports:${id}*` with direct `DEL` removes an `O(N)` blocking keyspace scan in favor of two `O(1)` deletions.
