# IRA Phase H-01 — Load Test Plan

**Date:** 2026-12-21  
**Workstreams:** `H01-05`, `H01-06`, `H01-07`  
**Load Generator:** Node.js `v24.18.0` native HTTP keep-alive harness (`scratch/h01_load_test.js`) + real `socket.io-client@4.8.3` *(explicitly noted: `k6` is not installed on host)*.

---

## 1. Synthetic Disposable Dataset (`ira_loadtest`, Seeded in `352 ms`)

- **25** synthetic lenders + **100** synthetic borrowers (deterministic `.invalid` emails, test-only password — never printed in reports)
- **1,000** loans (`Active`, `Overdue`, `Closed`; mix of `FLAT_MONTHLY_SIMPLE` and legacy-format loans lacking `interestModel`)
- **5,000** payments (`Completed`, `Processing`, `Failed`)
- **Pre-load invariant mismatches:** **`0`**

## 2. Progressive Load Stages (Target: `http://127.0.0.1:8088` Nginx LB)

| Stage | Virtual Users | Duration | Traffic Mix |
|---|---:|---:|---|
| Smoke | `5` | `8 s` | 20% lenders (`dashboard`, `loans`, `payments`, `reports`, `me`), 80% borrowers (`loans`, `payments`, `reports`, `me`) |
| Baseline | `10` | `8 s` | Same |
| Load 1 | `25` | `10 s` | Same |
| Load 2 | `50` | `10 s` | Same |
| Load 3 | `75` | `10 s` | Same |
| **Target** | **`100`** | **`20 s`** *(host lab window; full 10-min staging soak recommended)* | Same |

## 3. Additional Scenarios

- **Scenario D (Financial Writes):** 20 concurrent distinct idempotent payments + duplicate replay (`200`) + payload mismatch (`409`) + 10-way concurrent full-balance overpayment race.
- **Scenario E (Socket.IO):** 100 simultaneous real authenticated WebSocket connections + cross-instance `payment.created` + cross-instance password-change session revocation.
- **Scenario F (Redis):** Multi-page `SCAN` deletion (`250` target / `25` keep) + cross-node shared report cache & invalidation.
