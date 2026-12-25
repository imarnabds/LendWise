# IRA Phase H-01 — Load Test Results

**Date:** 2026-12-21  
**Target:** Dual-instance Docker stack (`ira-node-a` + `ira-node-b` behind Nginx LB at `http://127.0.0.1:8088`)  
**Total Read Requests Measured:** **`46,087`** (**`0` errors / `0.00%`**)  
**Classification:** **`VERIFIED THROUGH ACTUAL LOAD TEST`**

---

## 1. Progressive Read Stage Results

| Stage (VUs) | Duration | Requests | RPS | Error % | p50 | p90 | p95 | p99 | Node A / Node B |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **5** | `8 s` | `3,566` | **`445.4`** | `0%` | `10.56 ms` | `16.48 ms` | `18.60 ms` | `24.03 ms` | `1,778 / 1,788` |
| **10** | `8 s` | `5,176` | **`645.7`** | `0%` | `14.77 ms` | `22.74 ms` | `25.41 ms` | `31.38 ms` | `2,582 / 2,594` |
| **25** | `10 s` | `7,028` | **`700.5`** | `0%` | `34.66 ms` | `47.29 ms` | `51.37 ms` | `61.55 ms` | `3,447 / 3,581` |
| **50** | `10 s` | `7,461` | **`742.6`** | `0%` | `63.39 ms` | `87.93 ms` | `94.17 ms` | `116.81 ms` | `3,646 / 3,815` |
| **75** | `10 s` | `7,590` | **`751.0`** | `0%` | `93.64 ms` | `131.55 ms` | `142.23 ms` | `176.78 ms` | `3,746 / 3,844` |
| **100** | `20 s` | `15,266` | **`759.5`** | **`0%`** | `124.11 ms` | `171.70 ms` | **`184.73 ms`** | `215.61 ms` | `7,535 / 7,731` |

---

## 2. Financial Write & Concurrency Results (Real MongoDB 8.0 Transactions)

- **20 Concurrent Distinct Idempotent Writes:** `20/20` HTTP **`201`**, `0%` error, **`124.6 rps`**, `p50 = 83.68 ms`, **`p95 = 88.59 ms`**, `p99 = 88.59 ms`.
- **Idempotency Replay:** HTTP **`200`** (no duplicate payment created).
- **Idempotency Mismatch:** HTTP **`409`**.
- **10-Way Concurrent Full-Balance Overpayment Race:**
  - *Before `errorHandler.js` fix:* `1 × 201`, `1 × 400`, `8 × 500` (`TransientTransactionError` / `WriteConflict` unmapped — **zero double-charge**, `invariantFails: 0`, `ledgerFails: 0`).
  - *After `errorHandler.js` `409 Conflict` fix (rebuilt & re-verified):* **`1 × 201`, `4 × 400`, `5 × 409`, `0 × 500`!!**

---

## 3. 100 Simultaneous Real Socket.IO Connections

- Attempted: **`100`** | Connected: **`100`** | Failed: **`0`** | Total connect time: **`176 ms`**

---

## 4. Proposed Acceptance Target Comparison *(Initial Engineering Proposals)*

| Metric | Proposed Target at 100 VUs | Observed | Status |
|---|---:|---:|---|
| Core read API p95 | `<= 500 ms` | **`184.73 ms`** | **PASS** *(20s stage; 10-min soak pending)* |
| Financial write API p95 | `<= 800 ms` | **`88.59 ms`** | **PASS** |
| Unexpected HTTP error rate | `< 1%` | **`0.00%`** (reads & writes; `0×500` post-fix) | **PASS** |
| Critical transaction integrity failures | `0` | **`0`** (`1,000` loans audited) | **PASS** |
| Cross-user data leakage | `0` | **`0`** | **PASS** |
| Unexpected backend crashes | `0` | **`0`** | **PASS** |
| Cross-instance socket revocation failures | `0` | **`0`** | **PASS** |
