# IRA Phase H-01 — Socket.IO Horizontal Scaling Report

**Date:** 2026-12-21  
**Workstream:** `H01-02.A` & `H01-02.B`  
**Dependency Added:** `@socket.io/redis-adapter@^8.3.0` in [`backend/package.json`](file:///<workspace>/backend/package.json) (compatible with `socket.io@4.8.3`, zero broad upgrades)  
**File:** [`backend/socket/socketServer.js`](file:///<workspace>/backend/socket/socketServer.js)  
**Status:** **`IMPLEMENTED + VERIFIED THROUGH ACTUAL MULTI-INSTANCE LOAD TEST`**

---

## 1. Architecture

- Dedicated `pubClient` and `subClient` (`ioredis`) attached via `createAdapter(pubClient, subClient)` when `REDIS_URL` is configured.
- Safe error listeners prevent unhandled exceptions if Redis drops; falls back cleanly to `'memory-fallback'` if adapter connection fails at startup.
- Clean `closeSocket()` closes both `io` and `pubClient`/`subClient` on graceful shutdown.
- Preserves existing `user:${userId}` rooms, `loan:${loanId}` DB-authorized joins, `socketAuth.js` DB `tokenVersion` verification, and canonical event names (`payment.created`, `loan.*`).
- `/api/health` exposes `services.socketAdapter` (`"redis"` verified on both `ira-node-a` and `ira-node-b`).

---

## 2. Live Cross-Instance Verification (`h01_cross_instance_test.js` — PASS)

| Scenario | Result |
|---|---|
| Nginx LB distribution across nodes | **`ira-node-a: 20` / `ira-node-b: 20`** (`50/50`) |
| Payment recorded on `backend-a` → Borrower listening on `backend-b` receives `payment.created` | **`passed: true`** (`paymentStatus: 201`, `eventLoanIdMatch: true`, `eventAmount: 100`) |
| User A connected on **both** `backend-a` & `backend-b`, User B on `backend-b`; User A changes password on `backend-a`: | **`passed: true`** |
| → User A socket on `backend-a` disconnected | **`true`** |
| → User A socket on `backend-b` disconnected (cross-instance!) | **`true`** |
| → User B socket remained connected | **`true`** |
| → Old JWT rejected on REST `backend-a` & `backend-b` | **`401` / `401`** |
| → Reconnect with newly issued JWT | **`true`** |

---

## 3. 100 Simultaneous Real Socket.IO Connections (`h01_load_test.js` — PASS)

- Protocol: real `socket.io-client` over WebSocket through Nginx LB (`http://127.0.0.1:8088`)
- Attempted: **`100`** | Connected: **`100`** | Failed: **`0`** | Still up before clean close: **`100`** | Total connect time: **`176 ms`**

*(Redis-down caveat: if Redis disconnects mid-flight, cross-instance pub/sub events and cross-node socket disconnects pause until reconnection; single-node disconnects and DB-backed REST `tokenVersion` revocation continue functioning.)*
