# IRA Phase H-01 — Isolated Load-Test Infrastructure Report

**Date:** 2026-12-21  
**Workstream:** `H01-01`  
**Files:** [`docker-compose.loadtest.yml`](file:///<workspace>/docker-compose.loadtest.yml), [`loadtest/nginx.loadtest.conf`](file:///<workspace>/loadtest/nginx.loadtest.conf)  
**Status:** **`IMPLEMENTED + VERIFIED THROUGH ACTUAL LOAD TEST`** *(torn down cleanly afterward)*

---

## 1. Topology & Isolation

| Service | Image / Build | Container | Host Port (Loopback) | Key Config |
|---|---|---|---|---|
| **MongoDB RS** | `mongo:8.0` (`8.0.40`) | `ira-lt-mongo` | `127.0.0.1:27021` | `--replSet lt-rs0`, dedicated volumes `ira-lt-mongo-data`/`config`, WT cache `0.5 GB`, self-initiating primary healthcheck |
| **Redis** | `redis:7-alpine` | `ira-lt-redis` | `127.0.0.1:6381` | Password-protected (test-only), `maxmemory 256mb`, `allkeys-lru`, persistence disabled for pure cache benchmarking |
| **Backend A** | `./backend/Dockerfile` (`node:20-alpine`) | `ira-lt-backend-a` | `127.0.0.1:5101` | `INSTANCE_ID=ira-node-a`, `NODE_ENV=production`, `REQUIRE_TRANSACTIONS=true`, pool `5–40`, `trust proxy=1`, `X-Instance-Id` header |
| **Backend B** | `./backend/Dockerfile` (`node:20-alpine`) | `ira-lt-backend-b` | `127.0.0.1:5102` | Identical to Backend A with `INSTANCE_ID=ira-node-b` |
| **Reverse Proxy + Built Frontend** | `nginx:alpine` | `ira-lt-proxy` | `127.0.0.1:8088` | `least_conn` upstream (`keepalive 64`), WebSocket `/socket.io/` upgrade proxy, serves production `frontend/dist` |

- Existing `docker-compose.yml`, `docker-compose.replica-set.yml`, and original `microlend` DB (`27017`) were **never modified or connected to**.
- **Single-node RS caveat:** Enables real multi-document ACID transactions under load; does **not** represent multi-node production HA failover.
- **Note on load-test limiters:** Only the disposable Compose file raised `GLOBAL_RATE_LIMIT_MAX` (`5000`) and `AUTH_RATE_LIMIT_MAX` (`500`) to avoid blocking the single test-generator IP during pre-login/burst tests; production code defaults remain strict.
- **Cleanup:** `docker compose -f docker-compose.loadtest.yml down -v` removed all `ira-lt-*` containers, network, and volumes. Unrelated volumes (`bondx_phase5_venv`, `bondx_uv_cache`) verified intact.
