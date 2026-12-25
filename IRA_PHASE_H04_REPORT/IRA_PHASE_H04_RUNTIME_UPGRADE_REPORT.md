# IRA Phase H-04 — Runtime Upgrade Report (`node:24-alpine`)

**Date:** 2026-12-21  
**Target Runtime:** `Node.js 24 LTS` (`node:24-alpine`, digest `sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f`)  
**EOL Horizon:** **April 30, 2028** (Maintenance LTS)

---

## 1. Files Updated

| File | Before | After |
|---|---|---|
| [`backend/Dockerfile`](file:///<workspace>/backend/Dockerfile) | `FROM node:20-alpine` (EOL `2026-04-30`) | **`FROM node:24-alpine`** |
| [`frontend/Dockerfile`](file:///<workspace>/frontend/Dockerfile) | `FROM node:18-alpine AS builder` (EOL) | **`FROM node:24-alpine AS builder`** |
| [`backend/package.json`](file:///<workspace>/backend/package.json) | *(no `engines` field)* | **`"engines": { "node": ">=24.0.0" }`** |

Preserved unchanged: non-root `USER node` (`uid: 1000`), `CMD ["npm", "start"]`, `HEALTHCHECK`, `EXPOSE 5000`, Docker networking, `docker-compose.yml` DB topology, `REQUIRE_TRANSACTIONS=true`, and Redis adapter config.

---

## 2. Docker Build & Container Smoke Test Results

- **Build command:** `docker compose -f docker-compose.loadtest.yml build backend-a`
- **Install step inside container:** `added 314 packages, and audited 315 packages in 7s` (**`2 moderate severity vulnerabilities`**, `0` critical, `0` high; `-30` packages vs H-03's `345`).
- **Runtime smoke test (`scratch/h04_alpine_smoke.js`):**

```json
{
  "node": "v24.24.0",
  "uid": 1000,
  "mongoose": "9.13.6",
  "firebaseAdmin": "14.7.0",
  "firebaseModularLoaded": true,
  "joseNativeEsmLoaded": true,
  "firebaseUnconfErrCode": "app/no-app",
  "bcrypt2b": true,
  "bcrypt2a": true,
  "bcryptWrong": false,
  "bcryptNewStartsWith2b10": true,
  "express": "5.2.1",
  "socketIo": "4.8.4",
  "ioredis": "5.10.0"
}
```

- Native `bcrypt@6.0.0` works cleanly on `node:24-alpine` musl libc with **zero** compiler toolchain (`python3`/`make`/`g++`) added.
- Node 24's built-in `require(esm)` loads `jose@6.3.1` natively inside the production container.
- OpenSSL 3.5 key-length compatibility verified: configured Firebase service account uses **`rsaBits: 2048`**.
