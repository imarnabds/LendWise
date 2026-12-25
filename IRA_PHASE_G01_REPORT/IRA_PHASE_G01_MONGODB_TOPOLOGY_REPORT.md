# IRA Phase G-01 — MongoDB Topology Report

**Date:** 2026-12-21

---

## 1. Environment Comparison

| Environment | Server Version | Port | Database | `setName` | `isWritablePrimary` | `supportsTransactions()` |
|---|---|---|---|---|---|---|
| **Existing Local (`microlend`)** | `8.3.4` | `27017` | `microlend` | `null` (Standalone) | `true` | **`false`** |
| **Disposable G-01 Replica Set** | `8.3.4` | `27018` | `ira_phase_g01_rs` | `"g01rs"` (1-node RS) | `true` | **`true`** |

---

## 2. Classification & Findings

- **Existing Local MongoDB:** **Verified through actual database operation (read-only).** Standalone instance (`setName: null`, `msg: null`, `maxWireVersion: 28`, `logicalSessionTimeoutMinutes: 30`). Does NOT support multi-document transactions.
- **Disposable Replica Set (`g01rs`):** **Verified through actual database operation.** Spawned via installed `C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe --replSet g01rs --port 27018 --bind_ip 127.0.0.1 --dbpath <tmp>`, initiated primary, verified `hello` and `paymentService.supportsTransactions() === true`, dropped disposable DB, stopped process, verified port `27018` closed, and removed temp dbpath.
- **Docker Compose (`docker-compose.yml`):** **Verified through source inspection.** Note that the current `docker-compose.yml` `mongodb` service runs `image: mongo:7` in **standalone** mode (no `--replSet` configured yet). It should be converted to a replica set (or point to MongoDB Atlas) before enabling `REQUIRE_TRANSACTIONS=true` in production.

---

## 3. Important Caveat

A **single-node replica set** verifies MongoDB multi-document ACID transaction semantics (`commit`, `abort`, session propagation, rollback). It does **NOT** demonstrate multi-node high availability, automatic failover, or replica lag behavior.
