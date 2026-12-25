# IRA Phase H-01 — Node.js & Database Performance Report

**Date:** 2026-12-21  
**Workstream:** `H01-08`  
**Environment:** Isolated Docker stack (`mongo:8.0`, `redis:7-alpine`, 2 × `node:20-alpine` backends, `nginx:alpine` LB)

---

## 1. Container Resource Snapshot (`docker stats --no-stream`)

| Container | CPU | Memory Used / Limit |
|---|---:|---|
| `ira-lt-backend-a` | `4.32%` | `213.2 MiB / 7.4 GiB` |
| `ira-lt-backend-b` | `0.15%` | `130.9 MiB / 7.4 GiB` |
| `ira-lt-mongo` | `42.94%` | `255.9 MiB / 7.4 GiB` |
| `ira-lt-redis` | `2.04%` | `10.5 MiB / 7.4 GiB` |
| `ira-lt-proxy` | `0.00%` | `16.65 MiB / 7.4 GiB` |

*(Zero container restarts, zero OOMs, bounded memory footprint across 46,087 read requests + writes + 100 sockets.)*

## 2. MongoDB `serverStatus` Snapshot (After Load Test)

| Metric | Value |
|---|---|
| `connections.current` | `86` (`available: 96,899`) |
| `opcounters.insert` | `6,149` |
| `opcounters.query` | `102,759` |
| `opcounters.update` | `24` |
| `opcounters.delete` | `0` |
| `opcounters.command` | `747` |
| `transactions.totalCommitted` | `22` |
| `transactions.totalAborted` | `9` (from intentional 10-way concurrent race) |

## 3. Redis `INFO` Snapshot

| Metric | Value |
|---|---|
| `connected_clients` | `7` |
| `blocked_clients` | `0` |
| `used_memory_human` | `1.90M` |
| `total_commands_processed` | `24,974` |
| `keyspace_hits` | `23,839` |
| `keyspace_misses` | `235` (**`99.02%` hit rate**) |
| `evicted_keys` | `0` |

## 4. Node.js Connection Pool

- Explicit tunable pool configured in [`backend/config/db.js`](file:///<workspace>/backend/config/db.js): `minPoolSize: 5`, `maxPoolSize: 50` (set to `40` per backend node in `docker-compose.loadtest.yml`).
- Total steady-state MongoDB connections (`86`) comfortably matched `2 nodes × ~40 max pool + test/health`.
