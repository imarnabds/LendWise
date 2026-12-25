# IRA Phase H-02 — Socket.IO Stability & Cross-Instance Report

**Date:** 2026-12-21  
**Scope:** Workstream H02-08 — 100 persistent authenticated Socket.IO connections held throughout the 10-minute sustained 100-VU `k6` soak  
**Raw Data Source:** `scratch/h02_soak_timeseries.json`

---

## 1. Sustained Connection Results

| Metric | Value | Result |
|---|---:|---|
| Target Concurrent Connections | `100` (all 100 borrower JWTs, WebSocket transport via Nginx LB `127.0.0.1:8088`) | — |
| Initial Connected | **`100 / 100`** | **PASS** |
| Initial Handshake Total Time | **`441 ms`** | **PASS** |
| Active Connections at Every 30s Sample (`23/23`) | **`100 / 100`** | **PASS** |
| Final Connected (end of `12m18s` monitor) | **`100 / 100`** | **PASS** |
| Unexpected Disconnects | **`0`** | **PASS** |
| Reconnects Needed | **`0`** | **PASS** |
| Mid-Soak Cross-Instance `payment.created` Heartbeat | **`true`** (posted directly to `ira-node-a:5101` with `Idempotency-Key: h02-soak-heartbeat-1`, delivered to target borrower socket via `@socket.io/redis-adapter`) | **PASS** |

---

## 2. Key Observations

- **Zero drop rate across `55,104` concurrent REST requests:** Even while Nginx distributed `76.99 req/s` across both backend instances and `ira-lt-mongo` hit brief CPU bursts, **all 100 WebSocket connections remained continuously connected** with zero disconnects and zero reconnects.
- **Native `bcrypt` benefit:** Moving password hashing off the event loop protects Socket.IO ping/pong heartbeats from login-burst stalls (max event-loop lag stayed below `20 ms` even during 50 concurrent logins).
- **Redis Adapter & Revocation:** The `@socket.io/redis-adapter` pub/sub path operated cleanly alongside distributed rate limiting on the same Redis 7 instance (`connected_clients` remained constant at `7` across all 23 samples). Cross-instance `tokenVersion` revocation remains covered by the Phase H-01 live test and Phase F-03 Jest suite.
