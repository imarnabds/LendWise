# IRA Phase H-05 — MongoDB 3-Node High Availability Report

**Date:** 2026-12-22  
**Topology:** Isolated 3-node **MongoDB 8.0** replica set (`ira-ha-rs0`, keyfile authenticated, loopback-only `127.0.0.1:27031–27033`, dedicated named volumes `ira-ha-mongo-1/2/3`, `REQUIRE_TRANSACTIONS=true`).  
**Safety:** Zero connection to original `microlend` DB (`27017`). Loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) remained untouched.

---

## 1. Initialization & Election

| Metric | Value |
|---|---|
| `rs.initiate()` result | `{ "ok": 1 }` |
| Initial Election Time | **`13,352 ms`** (`11,581 ms` primary poll) |
| Initial Primary | `ira-ha-mongo-1` (`ha-mongo-1:27017`, priority `2`, `health: 1`) |
| Initial Secondaries | `ira-ha-mongo-2` (`health: 1`), `ira-ha-mongo-3` (`health: 1`) |
| Synthetic Seed | `25` lenders, `100` borrowers, `500` loans, `2,000` completed payments (`11,653 ms`) |

---

## 2. Controlled Failover Test Results (`scratch/h05_ha_tests.js test-mongo-ha`)

| Scenario | Evidence | Result |
|---|---|---|
| **Secondary stopped** (`ira-ha-mongo-2`) | Transactional payment posted to `ira-ha-node-a` returned **`201 Created`** seamlessly (`w=majority` satisfied by 2/3 members). | **PASS** |
| **Primary stopped** (`ira-ha-mongo-1`) | **`ira-ha-mongo-2` elected new PRIMARY in `11,888 ms` (`11.89 s`)**. | **PASS** |
| **Read probes during primary failover** | `duringFailoverReadsOk: 40`, **`duringFailoverReadsErr: 0`** (`firstReadRecoveryMs: 11,968 ms` — driver buffered/retried seamlessly across election; **do NOT interpret as zero latency**, requests experienced election wait). | **PASS** |
| **Post-failover transactional write** | `POST /api/payments` on `ira-ha-node-a` returned **`201 Created`**. | **PASS** |
| **Duplicate payment prevention across nodes** | Same `Idempotency-Key` (`h05-post-mongo-failover-dup`) replayed on `ira-ha-node-b` returned **`200 OK`, `idempotentReplay: true`**. | **PASS** |
| **Old primary rejoined** | `docker start ira-ha-mongo-1` rejoined cleanly as healthy replica-set member. | **PASS** |

---

## 3. Caveats & Honest Notes

- **Not zero-downtime in strict tail-latency terms:** Stopping the primary triggers an ~`11.9 s` election window where writes/reads pause until the new primary is elected (requests queued in Mongoose/MongoDB driver rather than failing with 500s).
- **Production recommendation:** MongoDB Atlas M10+ provides managed multi-AZ elections, TLS, automated key rotation, continuous PITR backup, and zero manual keyfile ops.
