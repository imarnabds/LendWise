# IRA Phase G-02 — Isolated Replica-Set Configuration Report

**Date:** 2026-12-21  
**Workstream:** `G02-02`  
**File:** [`docker-compose.replica-set.yml`](file:///<workspace>/docker-compose.replica-set.yml)  
**Status:** **`IMPLEMENTED + VERIFIED THROUGH ACTUAL DATABASE OPERATION (PASS)`**

---

## 1. Isolation Guarantees

| Setting | Standalone `docker-compose.yml` (Unchanged) | New `docker-compose.replica-set.yml` |
|---|---|---|
| Project name | default | **`ira-rs-dev`** |
| Container name | `lendwise-mongo` | **`ira-rs-dev-mongo`** |
| Image | `mongo:7` | **`mongo:8.0`** (`8.0.40`, compatible with Driver `7.5.0` / Mongoose `9.9.5`) |
| Host port | `27017:27017` | **`127.0.0.1:27020:27017`** (loopback-only, zero port conflict) |
| Named volumes | `mongo-data`, `mongo-config` | **`ira-rs-mongo-data`**, **`ira-rs-mongo-config`** |
| Network | `lendwise-network` | **`ira-rs-network`** |
| Replica set | None (standalone) | **`ira-rs0`** (deterministic self-initiating healthcheck) |

- Existing `docker-compose.yml` and local Windows MongoDB service on `27017` were **never modified, started, or reconfigured**.

---

## 2. Live Docker Verification Results

1. `docker compose -f docker-compose.replica-set.yml config --quiet` → **PASS**
2. `docker compose -f docker-compose.replica-set.yml up -d --wait` → **`Container ira-rs-dev-mongo Healthy`** (`13 s`)
3. `hello` & `buildInfo` via host URI `mongodb://127.0.0.1:27020/ira_rs_dev?replicaSet=ira-rs0&directConnection=true`:
   - `serverVersion`: **`"8.0.40"`**
   - `setName`: **`"ira-rs0"`**
   - `isWritablePrimary`: **`true`**
   - `primary`: **`"mongo-rs:27017"`**
4. `paymentService.supportsTransactions()`: **`true`**
5. Real multi-document **COMMIT**: **`passed: true`**
6. Real multi-document **ABORT**: **`passed: true`**
7. `docker compose -f docker-compose.replica-set.yml down -v` → removed **only** `ira-rs-dev` container, network, and dedicated volumes; unrelated volumes (`bondx_phase5_venv`, `bondx_uv_cache`) remained intact.

---

## 3. Production HA Recommendation

A **single-node replica set** enables multi-document ACID transactions for development and staging **only**. It provides **no** high availability or failover. For production HA, choose either:
- **Managed MongoDB Atlas** (recommended: 3-node replica set, automated TLS, continuous backups, PITR, monitoring), OR
- **Self-managed 3-member replica set** across separate failure domains with keyfile/X.509 authentication, TLS, automated backups, and alerting.
