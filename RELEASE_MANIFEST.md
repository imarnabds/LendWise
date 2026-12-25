# IRA Final Release Candidate Manifest

- **Package status:** Final release review candidate (pilot/evaluation only — NOT production-grade real-money infrastructure)
- **Total files (incl. this manifest & `SHA256SUMS.txt`):** **607**
- **Database & payment policy:** Explicit `ira_*` namespace; mandatory idempotency (incl. `notes`); unconditional MongoDB transaction enforcement (`REQUIRE_TRANSACTIONS=false` forbidden); immutable server retry limits (`5` tx / `4` commit / `25–400 ms`); mandatory owner-scoped durable storage with read-back verification (no silent memory fallback); minimized PII (`borrowerName` removed from intent store); ambiguous `5xx`/`408`/`429`/network outcomes preserve intent; `409 IDEMPOTENCY_CONFLICT` locks as `reconciliation_required` with `GET /api/payments/by-idempotency-key/:key`
- **Archive format:** POSIX-compatible ZIP (`/` separators only, zero duplicates, UNIX mode bits)
- **Excluded source entries:** **61**

## Component / Category Summary

| Category | File Count |
|---|---|
| Phase Reports & Handoff Docs | 242 |
| Mobile App & Shared Package | 123 |
| Frontend Source & Config | 112 |
| Backend Source & Config | 51 |
| Backend Tests | 30 |
| Root Config & Release Docs | 19 |
| Mobile Tests | 9 |
| Infrastructure, Monitoring & Backup | 7 |
| Load Testing (k6) | 7 |
| Frontend Public Assets | 6 |
| CI/CD Workflows | 1 |

## Product Identity Owner Decision Matrix (Preserved Unchanged Pending Approval)

| Identifier | Current Value(s) | Keep If Updating Existing LendWise Installs | Change For Completely New IRA Identity | Impact |
|---|---|---|---|---|
| Android package name | `com.lendwise.borrower`, `com.lendwise.lender`, `com.lendwise.mobile` | Keep | Rename | New Play Store app record |
| iOS bundle ID | `com.lendwise.borrower`, `com.lendwise.lender`, `com.lendwise.mobile` | Keep | Rename | New App Store app record |
| Expo slugs & EAS project IDs | `lendwise-*`, `6c5dc3a7-...`, `95f4ff4c-...`, owner `arnabdas05` | Keep | Create new EAS projects | Breaks existing EAS linkage |
| URL schemes | `lendwise-borrower`, `lendwise-lender`, `lendwise` | Keep | Rename | Changes deep-link scheme |
| npm workspace/package names | `lendwise-api`, `lendwise`, `lendwise-mobile`, `@lendwise/shared`, etc. | Optional | Coordinated rename | Internal only |
| SecureStore / localStorage keys | `lendwise_auth_jwt_token`, `lendwise_auth_user_cache`, `lendwise_app_role_lock`, `lendwise_jwt`, `lendwise_theme`, `lendwise-theme` | Keep | Rename w/ migration fallback | Forces logout & theme reset |
| Historical DB guards | `microlend` protection sets | Keep permanently | Do NOT rename | Protects legacy DB |

## Excluded Source Entries (61)

| Path | Type | Reason |
|---|---|---|
| `.git` | dir | Git history (excluded for fresh-history candidate) |
| `backend/.env` | file | Real environment file containing private configuration/secrets |
| `backend/check_api.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/check_out.json` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/check_status.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/config/firebase-service-account.json` | file | Firebase private service-account credentials |
| `backend/crash.log` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/db_status.json` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/debug_full.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/debug_history.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/debug_json.json` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/debug_loan.json` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/debug_out.txt` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/debug.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/find_lender.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/fix_lender.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/fix.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/inspect_db.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/logs` | dir | Temporary runtime logs |
| `backend/migrate_balances_dryrun.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/migrate_balances.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/migrate_db.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/node_modules` | dir | Dependencies (reinstall deterministically via npm ci) |
| `backend/reconcile_audit.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/reconcile_balances.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/reset_pass.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/routes/dial2verify.js` | file | Unmounted legacy LendWise route logging raw phone numbers |
| `backend/scripts/list_users_temp.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/scripts/seed_qa_accounts.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/seed_pending.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/smoke_test.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/start_log.txt` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_api.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_delete_api.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_logic.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_output.txt` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_refactored_api.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_results_utf8.txt` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_results.log` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/test_soft_delete.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/verify_lender.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `backend/verify_pending.js` | file | Ad-hoc local debug, dump, log, or legacy QA script |
| `debug.js` | file | Root ad-hoc debug script or obsolete design/LendWise logo asset |
| `frontend/.env` | file | Real environment file containing private configuration/secrets |
| `frontend/dist` | dir | Reproducible build output |
| `frontend/errors_utf8.txt` | file | Temporary lint or Vite artifact |
| `frontend/errors.txt` | file | Temporary lint or Vite artifact |
| `frontend/find-missing.js` | file | Temporary lint or Vite artifact |
| `frontend/missing-utf8.txt` | file | Temporary lint or Vite artifact |
| `frontend/missing.txt` | file | Temporary lint or Vite artifact |
| `frontend/node_modules` | dir | Dependencies (reinstall deterministically via npm ci) |
| `frontend/public/lendwise-logo.png` | file | Obsolete unreferenced LendWise logo asset |
| `frontend/public/W-logo.png` | file | Obsolete unreferenced LendWise logo asset |
| `frontend/vite.config.ts.timestamp-1775447925898-285ea217732eb8.mjs` | file | Temporary lint or Vite artifact |
| `Login Page bg.png` | file | Root ad-hoc debug script or obsolete design/LendWise logo asset |
| `LoginPage.png` | file | Root ad-hoc debug script or obsolete design/LendWise logo asset |
| `MICROLEND_AUDIT_REPORT` | dir | Historical pre-IRA MicroLend audit archive |
| `mobile/.expo` | dir | Temporary Expo cache directory |
| `mobile/node_modules` | dir | Dependencies (reinstall deterministically via npm ci) |
| `Upward growth in vibrant neon hues.png` | file | Root ad-hoc debug script or obsolete design/LendWise logo asset |
| `W logo.png` | file | Root ad-hoc debug script or obsolete design/LendWise logo asset |

## Complete Included File Inventory (604 files)

| Path | Category | Size (bytes) | SHA-256 |
|---|---|---|---|
| `.env.compose.example` | Root Config & Release Docs | 1164 | `645fa70297b85ba0818f085548c27e62c746e2227a1fd8abd3b8fbe05d9c7a17` |
| `.env.free.example` | Root Config & Release Docs | 1495 | `a3231834f5ddf6f666c29377efbd8bfe7eba3c253487553ba319458661997bf4` |
| `.env.ha-test.example` | Root Config & Release Docs | 771 | `8dcd6849b5048b9087162b6fe062c671e43780d10fccdc6195d42df87177394a` |
| `.env.render-free.example` | Root Config & Release Docs | 1448 | `894aa2999d326183119abbe25a9077881b40a705379e2344cf01af018f7affc1` |
| `.github/workflows/ci.yml` | CI/CD Workflows | 1610 | `d10f89fbafb5c25557af99b58833b2d2166daa73528eacef4c817cd14da2f38c` |
| `.gitignore` | Root Config & Release Docs | 763 | `b8a1a5cf2bbd9b8558633d0ce0e7776615f0517be28be58f72161a221b88e84a` |
| `backend/.dockerignore` | Backend Source & Config | 192 | `dc243543fb5f58543f1ba2d698dbc25877bb139a011d7f31b9bb2517368690b0` |
| `backend/.env.example` | Backend Source & Config | 3299 | `0a30466be7157530957427bc966f7f53305e8982ac65220ce872d812880dd531` |
| `backend/config/db.js` | Backend Source & Config | 5922 | `1954f3b008c3ba282192e787358cd57d5cecf5d9f60a90897bb3ce6cee47e0a8` |
| `backend/config/firebase.js` | Backend Source & Config | 2565 | `36664468cce2181c62408eb98274673e8f17b08af972a46ada9e11339ebc5425` |
| `backend/config/redis.js` | Backend Source & Config | 10300 | `6f6788c3d0b61ae55bc94f90297b13286c14faf9667c64c20fb5b23ec6a04a52` |
| `backend/config/security.js` | Backend Source & Config | 3637 | `a3a2cded011dcc96966df75717f96c5ff3d399ad6a46f9936606a1dc709ad282` |
| `backend/config/validateEnv.js` | Backend Source & Config | 2248 | `b36b49c01ef153fd64e922423254812413f18d07236a8d5e0d2ad0e9d579db8d` |
| `backend/controllers/aiController.js` | Backend Source & Config | 592 | `f0a1953dc03c6240ff43be97de1ee0cdb8e5f9c047b265a747a2feb661ecfc5e` |
| `backend/controllers/authController.js` | Backend Source & Config | 7297 | `aa943ae0c9d627288725c54b84c94fcf94faad46711e921caf710d3f1a6214a1` |
| `backend/controllers/loanController.js` | Backend Source & Config | 2578 | `a27fb18b77bd66b299bef1918d3e8f7c2689897cd8b30547246c8b0f7727da80` |
| `backend/controllers/paymentController.js` | Backend Source & Config | 1563 | `34eaa54be32ee4376e9897ff261758fb3f4cb9a4346555dd03b8eb0f1d41233b` |
| `backend/controllers/reportController.js` | Backend Source & Config | 1011 | `a8dce2422dbc17fd299d26d4871037e1662806cd73e2f31e67d48cacf3188231` |
| `backend/docker-compose.yml` | Backend Source & Config | 2360 | `a87485f113d1859a1964856329bd54df9ccba1dc8b332e85e4b2a69c16ce2c68` |
| `backend/Dockerfile` | Backend Source & Config | 567 | `f0418f4256a593193e9dec56618fa42e2b14fe6141073d89053d8f7e8fbe3da7` |
| `backend/docs/swagger.js` | Backend Source & Config | 20036 | `a5e93201793616530502d6aead3161f0b0030f0aca491f903efc954cabbda99e` |
| `backend/jest.config.js` | Backend Source & Config | 429 | `c9d4c0a301a8cd9aa45bb89b39447aa61fb070a6de00763eed588131cf3cd1b6` |
| `backend/middleware/auth.js` | Backend Source & Config | 3130 | `6cb573516b4cceb51295f0c1d7a79183a3d4cfa585cfd4f95b3cca8cfaa09f20` |
| `backend/middleware/errorHandler.js` | Backend Source & Config | 4026 | `2d0cc91101b9f22cc26217061ee621052ec4a0d133902e3fd1a10c3b59938145` |
| `backend/middleware/metrics.js` | Backend Source & Config | 3455 | `aec530d16b47c8c3a8875654ed508f6e1899f6e52c4c61c4190206d071b51c32` |
| `backend/middleware/rateLimiter.js` | Backend Source & Config | 6372 | `b3c46c40b96c2fb04ec28a4f05eebda06645941ac69ddb1348a98dc70ae04da4` |
| `backend/middleware/redisRateLimitStore.js` | Backend Source & Config | 7359 | `54bb1eaf2aed831f497061c11e3ce579388703034ca9a3b182080d27462b111d` |
| `backend/middleware/validate.js` | Backend Source & Config | 3109 | `bace0b61bd2f6be64f96640fb50fc99033a0830818d8d434c2bde967e35f4f9d` |
| `backend/models/BorrowerInvite.js` | Backend Source & Config | 2504 | `cf93b1fb7e91279b450366e27c4ca8da3fce42660ecb037e85b36916da181cb7` |
| `backend/models/Loan.js` | Backend Source & Config | 5118 | `1415030b0ef03cb21b37088be3716a9ba0830927a0594d4a5ede394bb9ce7953` |
| `backend/models/Otp.js` | Backend Source & Config | 4768 | `7eb9ac6c4b0f5c88b41e3bbbb06cede5b34cdf0f12c890ee27b34272ec800261` |
| `backend/models/PasswordResetToken.js` | Backend Source & Config | 3561 | `74c3ef7efc440378c7cf565cdf85566ace529fb686c3c669035cdc3f8df66e22` |
| `backend/models/Payment.js` | Backend Source & Config | 3381 | `df91c754341e8ff9d6762ca37af8b8869b5b0bf43ac66f2e9337b4b85561da6c` |
| `backend/models/User.js` | Backend Source & Config | 3493 | `e693c6139d69690ec6004d6fb50b4cdbe970768442ec8cafa7cc2d405f4beff2` |
| `backend/package-lock.json` | Backend Source & Config | 261813 | `71bc9f0155bd7395ec543b35a942994740c10499c0bb9304b47cc6d79c77dcd2` |
| `backend/package.json` | Backend Source & Config | 1157 | `c948a561ce1a40c39a81c5089943ff208cdef4dca1d547ac3635a9515fff4119` |
| `backend/routes/ai.js` | Backend Source & Config | 326 | `e367bb75530ecc7c39d28f8a20e3378b6753c8bb9a2d952aa71251cfa67d5d1b` |
| `backend/routes/auth.js` | Backend Source & Config | 1474 | `672d5eb3141ff1fe354e2f7a97269b474a3f83169d2ba7a842428d5ee9d24dae` |
| `backend/routes/internal.js` | Backend Source & Config | 9891 | `fa9428e678563b7326f2dddcfe0462d29dbc75219cf9bbd1923f0a98dd32cefd` |
| `backend/routes/loans.js` | Backend Source & Config | 1651 | `9eda2a44a0a566961a06807ca207254830d8eddd975903ffe02a9d3ce7e70f1d` |
| `backend/routes/payments.js` | Backend Source & Config | 978 | `5232769d250c27ebea422cdfc26cd1c40ff19af125210107fb82d41228017b41` |
| `backend/routes/reports.js` | Backend Source & Config | 322 | `395af15caef3409b26fa49896923afbe2fd9db3b0ca41cb102c27fa85078996a` |
| `backend/scripts/audit_legacy_interest_models.js` | Backend Source & Config | 4995 | `446fc4efb2ca7a23f7c7c70fa502cedf488e05c970cac4604bd3139f1fb2c8f9` |
| `backend/scripts/g01_safe_index_migration.js` | Backend Source & Config | 11365 | `29f46753509f2f3914cfc62582ea61072eb4f0d93c702501113fffaeacffe9a5` |
| `backend/server.js` | Backend Source & Config | 7584 | `df94ba4420adfa0f9180e1738bae685f1f31e924115ee404a825ddbe19f676bb` |
| `backend/services/aiService.js` | Backend Source & Config | 9663 | `d3eb61c59723d5e43d1745c1d68ec67f64bec4a698f46ae7e18f752740396349` |
| `backend/services/authService.js` | Backend Source & Config | 25931 | `141f5b903372c4bc645c21662768b4ba1288668c7ca968140a60217ef763da05` |
| `backend/services/emailService.js` | Backend Source & Config | 16660 | `2bf4914dbc644fbe918b2ca2dd9afe8bda78d58d2a4cc7b8b2ba59e608c3b168` |
| `backend/services/loanService.js` | Backend Source & Config | 29859 | `8bf07fdbd796f690f7d3548135a455bbbe8fd469500156e2df858e9264a3a3c1` |
| `backend/services/paymentService.js` | Backend Source & Config | 24073 | `3c0d731adbf3bbf0fbe5ee5b9f8fedc66e2c6c772a67c491f813fec1a3dcac10` |
| `backend/services/reportService.js` | Backend Source & Config | 14195 | `50d2ffc922313aa3d82c052e6456146a668f0711f04ddad2e87de5767b87ced9` |
| `backend/socket/socketAuth.js` | Backend Source & Config | 3157 | `f030889ff0dfd061c374b2d1f520b108afe32f42c934a2fe4f6d8c58b244353c` |
| `backend/socket/socketEvents.js` | Backend Source & Config | 3923 | `f5471e45810d5479eee93a825e7dddf1bb58ac937760b3c1a4e61ae111ff6119` |
| `backend/socket/socketServer.js` | Backend Source & Config | 6419 | `8c13e22cbb838c51ddead2388ca928117b922aa90dce6d7cb598e7ba65d6a1eb` |
| `backend/tests/__mocks__/jose.js` | Backend Tests | 474 | `e642a0b79cac85206de0f240327b725e87bad6cbeb93f86ed3e54837f036dc6e` |
| `backend/tests/ai.test.js` | Backend Tests | 5419 | `896b143b4f10d425991298f6cb158dcaf6fb96e3cb3090189880dca95559b2c3` |
| `backend/tests/auth.test.js` | Backend Tests | 10919 | `38e274fa49849dcf8bc9a45514ebbc03d6d82f28ef64cf8ff9bfdec5c0132ed8` |
| `backend/tests/borrower.test.js` | Backend Tests | 8537 | `aab3c28706783d22e858b53e4991881c183d68a880bce39b6c7a3ac894084100` |
| `backend/tests/brevoHttpsEmail.test.js` | Backend Tests | 4316 | `13e549dcf216ac5d1d77c146b4c69843755baa733fc66aaf929afb1c965d7a67` |
| `backend/tests/concurrency.test.js` | Backend Tests | 8722 | `b3050e969c00182707fcece8db8da7a9075b8f87aec4888007121988f3f59cc4` |
| `backend/tests/dbIsolation.test.js` | Backend Tests | 6718 | `c3bac31d870c47826b8c140b9419d5a6afa9d962cdda070e7f6961b1b10502fb` |
| `backend/tests/googleOtp.test.js` | Backend Tests | 8589 | `ccc6facbf890fac1746f353bf0ff2060f24f7e2a89a28e04c2fdf318b92f719e` |
| `backend/tests/interestModel.test.js` | Backend Tests | 15225 | `06b1784c8ffb7be851b84dc42993ce7c8259f79250aa1c44e46d8a530158da83` |
| `backend/tests/loans.test.js` | Backend Tests | 26097 | `fc2ca788d7a88d179943848b674cd63fff05739779af783cc9eda356c94ba917` |
| `backend/tests/payments.test.js` | Backend Tests | 25036 | `765979bdbe8674b8372405471b905e3af06f4398736597dd437c3f0d1d57f1e1` |
| `backend/tests/paymentTransactionSafety.test.js` | Backend Tests | 7738 | `afd7d257a2025bc909e22a4bc6e89dcec54f1601f33e3a3db90b7c482ebd24d9` |
| `backend/tests/phaseA.test.js` | Backend Tests | 16807 | `8edb844c0f179218172bc5060eff4a761bac24b829384533acf9f9e4bcc5766c` |
| `backend/tests/phaseF01.test.js` | Backend Tests | 15780 | `fbcb78d474727dec738f3b9d39a6729074dcb730aebc8985416e96cbffd1e789` |
| `backend/tests/phaseF02CacheInvalidation.test.js` | Backend Tests | 19122 | `d5f221539919e5a5bcfa808542b705ba2fbdbff79afcd8ea6aa2d90496b73374` |
| `backend/tests/phaseF02PasswordReset.test.js` | Backend Tests | 16095 | `04ac6379fb299050257a7c6a41341cc0c92b38034d83edd79081ccc2fbc82bc4` |
| `backend/tests/phaseF03SessionRevocation.test.js` | Backend Tests | 18534 | `5c1b375f6c0eb73567156e55233aea573839ff84db394c7931e095311806a809` |
| `backend/tests/phaseG02IndexMigration.test.js` | Backend Tests | 9745 | `d976a06b8f294d396177b4bace7d250652363277e81023260112189c394f3a92` |
| `backend/tests/phaseH01Scaling.test.js` | Backend Tests | 4100 | `5ba3d7dfaac6892240f6e94f67e654905d0d6ecfde6482ec8c0216bf191961cc` |
| `backend/tests/phaseH03RedisRateLimitFallback.test.js` | Backend Tests | 9149 | `c9cd5ded6f2c7ebbf53df4ad12fcaa8597a263c4b48bc89625336eccd86f28ba` |
| `backend/tests/phaseH04Firebase.test.js` | Backend Tests | 7084 | `be0e7b930614ce7e390c73d3a8ceb356ed9fb8b1fb3d10770a4a0ae22eee3bdf` |
| `backend/tests/phaseH05Observability.test.js` | Backend Tests | 4799 | `a4c4383f71725d55087a567c4e39128147078e9c4587406668f2f82fa41e9951` |
| `backend/tests/phaseH06Integration.test.js` | Backend Tests | 2610 | `079286f95933fe20eff852f077afc90bffe6b6252cece532d78cc2c7a68fb2d7` |
| `backend/tests/phaseH07Resilience.test.js` | Backend Tests | 12946 | `383e17877426cb147934a2f84eca2eaa04c37ce0b3c1c42fdd84ba8a1f397a10` |
| `backend/tests/phaseH09Hardening.test.js` | Backend Tests | 9708 | `582f361cc9b65887582dc680ea5c83d1d86ccaf393383d3d7695bf7f9f1bf491` |
| `backend/tests/phaseH10OffsiteScope.test.js` | Backend Tests | 2283 | `3a078390e3af08f75725db55ffdb18ff83c80873098ae599273cba73b36ac0ab` |
| `backend/tests/reports.test.js` | Backend Tests | 4223 | `3507b6e000c70cc27cf8e5722d02d2fd24cfae1081c3a61179b089851f6b84fb` |
| `backend/tests/security.test.js` | Backend Tests | 18636 | `fc7edf25f9bb8b09ee3bfdf95a0827207622f0aa374dca17b195b965d2b82e00` |
| `backend/tests/setup.js` | Backend Tests | 2944 | `5d5463d0a08f669b452b0869f9473e751f2668f7d8b2275f384b3f305d84f865` |
| `backend/tests/sockets.test.js` | Backend Tests | 14650 | `3adee08c416427aec5a889dd60dae3692ecf0fa1ba4c791d6e5e22a35d7a1ed2` |
| `backend/utils/logger.js` | Backend Source & Config | 2506 | `0604352eafca8163afcfa6a388988000b375b708a39b9d4b11d291c480440b21` |
| `backend/utils/money.js` | Backend Source & Config | 6942 | `24bf240ccaeb99ee490ddd6966dfc16bf391715fe8735e79cba06acdb864d448` |
| `backend/validators/loanValidator.js` | Backend Source & Config | 3113 | `94420e136b803862f27c5708ee574680e230e01e63469aa8a71df1c1ac474d8e` |
| `DEPLOYMENT_FREE_TIER.md` | Root Config & Release Docs | 2073 | `64bd39940e37862ee355b00a433e8573ab55310ee8a73bf1a7faeb8dd658af5c` |
| `docker-compose.free.yml` | Root Config & Release Docs | 5248 | `d030d8cd475f1222abf889e6d06d3fbfe2e1a946f154d0a3e56eed3210ed11ab` |
| `docker-compose.ha.yml` | Root Config & Release Docs | 13133 | `c91c9bddda2030847dbc76653fee7ef6454405cb5fa262e89223da470929f815` |
| `docker-compose.loadtest.yml` | Root Config & Release Docs | 5740 | `511a546aba7cb2445fef37a0d98ba772418809b1eb1f96e1c903859739adcf73` |
| `docker-compose.replica-set.yml` | Root Config & Release Docs | 2340 | `8e077ea409bcd2a67a06accc9281f8844a41c152a1c4a6ba5b93b2c1b413b6ca` |
| `docker-compose.yml` | Root Config & Release Docs | 4086 | `9eb0ceecfbac4fcd951e896bad0cbb6b53493b85e6146ffbcebf80307ced821b` |
| `frontend/.dockerignore` | Frontend Source & Config | 120 | `f078f6efbc1081ad9d519662ca55798bfa99678aae6613b3aa354ac4db4a985e` |
| `frontend/.env.example` | Frontend Source & Config | 383 | `2e853c8848bb61c90d5ea87ebbdce3b7017636c069516a420797ea6e6d4cd2ba` |
| `frontend/.gitignore` | Frontend Source & Config | 253 | `fe718e7babb14f3cbad2d97f08889b9ce5215ed3fe0e43b2b8cfbfb3b9b844e8` |
| `frontend/Dockerfile` | Frontend Source & Config | 965 | `d83d5595d10c641588faf1fd4a4efb5a1b9171616dd7a68cbac149f2bfbd1c0b` |
| `frontend/eslint.config.js` | Frontend Source & Config | 734 | `dc00c7db700d03834d04a172ea709593ae5ef1bc750eb55dfc521a60d9e1baa0` |
| `frontend/index.html` | Frontend Source & Config | 906 | `ac52e57a7c814779aed2d871615f459f09b5f05cfba77dc6f67f181f4ef60ffb` |
| `frontend/nginx.conf` | Frontend Source & Config | 1993 | `d632651e151ea2fd460b4006a6f7a4293bec02aac42a48bd480d8c66550081fd` |
| `frontend/package-lock.json` | Frontend Source & Config | 208139 | `b7ecff59bacb0010574942d911f864c1f42a079be04484dedde51ff4c842b765` |
| `frontend/package.json` | Frontend Source & Config | 1107 | `f2bd664d43024dbf0949b231bff7ec9ede8cb8c63dceb56979f093c54151eb75` |
| `frontend/postcss.config.js` | Frontend Source & Config | 80 | `190c877db466995bf1482f4a16abd06e04a89ede3119341e2a86ff96e1737b27` |
| `frontend/public/dashboard-preview.png` | Frontend Public Assets | 39716 | `d4503d82b5d37e9a5108df7de2e8c6337534cb75a7e34cdd6c3c184b218d2798` |
| `frontend/public/hero-illustration.png` | Frontend Public Assets | 2283540 | `38207ec18ae9656ca96249d8f0d1cf089a199a59a12fe89aac578df445173145` |
| `frontend/public/login-bg.png` | Frontend Public Assets | 1529348 | `977ad825c8fc29cfb47a9b6fcd3d0679869375eb8346c3353ec97eecaf08042b` |
| `frontend/public/login-page.png` | Frontend Public Assets | 1239418 | `ce675db8ab681c0446529b8922b6c1bb691c47f200534bd440e62983c74f1ac8` |
| `frontend/public/tablet-dashboard.png` | Frontend Public Assets | 57232 | `e777c34a3cea0675a0b910840ef63fe2121ef1b5708ff5c99762035310e14c8d` |
| `frontend/public/vite.svg` | Frontend Public Assets | 1497 | `4a748afd443918bb16591c834c401dae33e87861ab5dbad0811c3a3b4a9214fb` |
| `frontend/README.md` | Frontend Source & Config | 7886 | `7e0f93efe2bc9208151ec9260641a65ff79da39c7ae228060e9a4371d239371e` |
| `frontend/src/api.ts` | Frontend Source & Config | 10105 | `95f16df4acf82199ea64191ba912c9a39930ccce2dee490a52badd76bae68028` |
| `frontend/src/App.css` | Frontend Source & Config | 606 | `a0715e0a09edbd0fbde65816a75e0fa0fc8b314c5260c0768c19bf3aac22621a` |
| `frontend/src/App.tsx` | Frontend Source & Config | 8003 | `bca0525069aa376c25f13b42cc0535b9ba18b89743d29cec0bb9b1038b7421fe` |
| `frontend/src/assets/logo_w.png` | Frontend Source & Config | 267188 | `8cb82db5accebe52af75dae78982d2a0ae829a96e39243477c5ee8b166084522` |
| `frontend/src/assets/logo.png` | Frontend Source & Config | 199381 | `ed16f28311541a1b598e1a3ee28d5f59d51b80b5707fb367a834cb4a15dc67a2` |
| `frontend/src/assets/react.svg` | Frontend Source & Config | 4126 | `35ef61ed53b323ae94a16a8ec659b3d0af3880698791133f23b084085ab1c2e5` |
| `frontend/src/components/AIBot/LendWiseAIBot.tsx` | Frontend Source & Config | 17693 | `7082c6e726dc2f80e6c2f8c707af2e004d9bad5607196db1b8c9fb057a26839a` |
| `frontend/src/components/Button.module.css` | Frontend Source & Config | 2853 | `a12800a2b8c78e930922f0e4e0449eb9df37b39cea94256586c2f9d2123da26d` |
| `frontend/src/components/Button.tsx` | Frontend Source & Config | 1033 | `2892d9391d2580f1b028740860f6fb2b2c2d9b88c3e16b8f6bc3a35b685639a9` |
| `frontend/src/components/Card.module.css` | Frontend Source & Config | 1415 | `860137f7dab7a8c009eb535dd527f96ceaa8b7e73e2ac62b8cdad483b8e48094` |
| `frontend/src/components/Card.tsx` | Frontend Source & Config | 1133 | `af846720eb6aa0cd96b5d1fc7ade42a15ec6d4d0d72f8a00695ac25f81683bde` |
| `frontend/src/components/ErrorBoundary.tsx` | Frontend Source & Config | 4978 | `b37fab9d380c724b123f98df26652d04da0f5beeff6a30340f73ef10b70bccee` |
| `frontend/src/components/FeatureCard.tsx` | Frontend Source & Config | 1390 | `cf2f6bd9bd85aba16306410c4c6ea30d912ed5f1602a767a6046ef9972198568` |
| `frontend/src/components/GoogleAuthModal.tsx` | Frontend Source & Config | 20447 | `4952ff73acc3399ab112891869df2f4a88d0a072c1c05042ee248cf3477db1ed` |
| `frontend/src/components/Header.module.css` | Frontend Source & Config | 3380 | `890d1ae8441613ab2c8fe3a17979703c8174eecfb196f3438a03509d68088eea` |
| `frontend/src/components/Header.tsx` | Frontend Source & Config | 2303 | `c46920bf7f3019e210c2593603a5c355fa1ff3afd9dfdd8627931dbba41dc77c` |
| `frontend/src/components/HeroSection.tsx` | Frontend Source & Config | 4757 | `f806aa15c10d3980cfe10397c22b19dbba9847020b831c3215b5baba54c07b8a` |
| `frontend/src/components/Input.module.css` | Frontend Source & Config | 1226 | `5e4903106fcf2dc40770572aceebafaa23b4cd452494b9cf6719073d32db5c7d` |
| `frontend/src/components/Input.tsx` | Frontend Source & Config | 1202 | `f2f51fe23ad35e01aca77415b142ccc0f74ceb6d3c9d4b7cfe2ac413313e7131` |
| `frontend/src/components/LoginForm.tsx` | Frontend Source & Config | 9053 | `71277211f295a4b7e3f12cde33fde8daed6c784794805393c51c0080146c2efc` |
| `frontend/src/components/Modal.module.css` | Frontend Source & Config | 1592 | `1a3be2d07669f58c6a332a42bef1cf39c5498b0dbb7b49f4cfead8e59159c255` |
| `frontend/src/components/Modal.tsx` | Frontend Source & Config | 1862 | `d69abee1947a26c48b723157b442fc89d8ea4061d153ae2a50f081fea0767812` |
| `frontend/src/components/ProtectedRoute.tsx` | Frontend Source & Config | 2331 | `4913425af97adef02aa6fc180326a588cc63e1bf31003b785113745e2c73721e` |
| `frontend/src/components/Sidebar.module.css` | Frontend Source & Config | 3795 | `df87789b3b3c247060b14e2fc72b62ccb0f9709513d20bd3504e6d27b719cc5f` |
| `frontend/src/components/Sidebar.tsx` | Frontend Source & Config | 5834 | `28cfb5c4114f54b704f8bf7fbad39c0553c9f7449628af76d95088341d571151` |
| `frontend/src/components/SocialLogin.tsx` | Frontend Source & Config | 5712 | `5f202bb17555f36c5f3bf473e9fc0f403334111317f70c3f41bec540fc7c83e1` |
| `frontend/src/components/StatsBar.tsx` | Frontend Source & Config | 1960 | `2492cbcdd4ccc120674f0d093e46912d871a17b7bd666c179ba3c1ca985960a4` |
| `frontend/src/components/ThemeToggle.tsx` | Frontend Source & Config | 1205 | `00464692e8aa7631964e696b55b252a5eb5c269aad34a0afd07eb3f7c4f17459` |
| `frontend/src/config/firebase.ts` | Frontend Source & Config | 975 | `a5bdcdc4105aa5baf990cb8ec8a60d744ae24e2d03589eda367f27b577898abd` |
| `frontend/src/context/AuthContext.tsx` | Frontend Source & Config | 4147 | `934c1b9752d51b37d1a9fb407bebac65196cdab62c00b3def09e76d4dc2f05bf` |
| `frontend/src/context/LoanContext.tsx` | Frontend Source & Config | 1025 | `e134e4d2c42e854e13ac40acaffe6043cd265521bef15824220394d0b6476e36` |
| `frontend/src/context/ThemeContext.tsx` | Frontend Source & Config | 1801 | `d70fea53fdebb432cfacd3fb5ff2fcd768a509442da5cb6746fbdd902856a9a7` |
| `frontend/src/context/Toast.module.css` | Frontend Source & Config | 1679 | `f503aa217b5a13049de115f23c9a0228a0fd135db6c52b4ce484be87b7144986` |
| `frontend/src/context/ToastContext.tsx` | Frontend Source & Config | 3041 | `a53e09df75172f8b06a9883130dae7a801a9d41207cdd8725af25a8b961ea8f8` |
| `frontend/src/design-system/components/GlassPanel.tsx` | Frontend Source & Config | 2447 | `e475c89498dc47072bd188344638e0d533f7007b01e20a50eb01061c6a0e2c8d` |
| `frontend/src/design-system/components/IraLogo.tsx` | Frontend Source & Config | 2207 | `480f64d8288227a9c8f65c8a36b592d01206593a7337932cd5babb0bf1dd6454` |
| `frontend/src/design-system/components/StatCard.tsx` | Frontend Source & Config | 2679 | `7c1bb6a4528be808bda388a1b129529fba71180c3ab8f1a7979db108d4eca457` |
| `frontend/src/design-system/components/StateViews.tsx` | Frontend Source & Config | 3845 | `a707d259e5893822df40b578db6f0a1c7e5117f5731bb51bfe38555190f05288` |
| `frontend/src/design-system/components/StatusBadge.tsx` | Frontend Source & Config | 2072 | `20ff356e08fb51fcf91026c659cf7496ff084802445d4bb3a673a69c37b11fb7` |
| `frontend/src/design-system/tokens/ira-tokens.css` | Frontend Source & Config | 9809 | `0df9dbd73e97660273037d124713f3ea3c57c253ee8856039b30b785a309ea5d` |
| `frontend/src/hooks/useFirebaseOtp.ts` | Frontend Source & Config | 7501 | `03c3ee7a156be76b6115e1edaeb88795549a5a9fb837e6f878a6c9c125a27a2d` |
| `frontend/src/hooks/useGoogleAuth.ts` | Frontend Source & Config | 2977 | `ac52fecd7b4dd0224434ed62cd3c1812c29b4d0e8d9a82ad5db29f5705691186` |
| `frontend/src/hooks/useOnlineStatus.ts` | Frontend Source & Config | 586 | `7909ee0553aa837d4ef0d7fbe5a3423822851d380d61f2a3c97e03c5b336743b` |
| `frontend/src/hooks/useTheme.ts` | Frontend Source & Config | 191 | `ba6bfb82c023ee7be14a169d7f81e3c2dd2bfc11acd5a2ff3ddb03c8c8d42139` |
| `frontend/src/i18n.ts` | Frontend Source & Config | 564 | `9c8552fa12d807bbf7b0a20b5a083fdb7379fe8793c119a288fa92e3970df486` |
| `frontend/src/index.css` | Frontend Source & Config | 2781 | `201f6d68cee89c10455e4e06be4e2757f61b4a6bdaf8b3490379846ced460a66` |
| `frontend/src/layouts/AuthLayout.module.css` | Frontend Source & Config | 1228 | `ae1fb111aada431db0590c5a2dfc29e2c949eaf71a3b7156f12aab39779774cf` |
| `frontend/src/layouts/AuthLayout.tsx` | Frontend Source & Config | 1315 | `bf43ff4390da29ba31f23367bd39ca07714f639f2078bfa74118830dfc630098` |
| `frontend/src/layouts/DashboardLayout.module.css` | Frontend Source & Config | 2278 | `b787d9e087be350c5d5f231e1fe333f7437b823727c74b7b1594930c4f8fc092` |
| `frontend/src/layouts/DashboardLayout.tsx` | Frontend Source & Config | 5432 | `a896567dcdbf3a2c903dbf6dfd456019f005bd39bef3f2aacf437e3eb8fa5cd1` |
| `frontend/src/locales/bn.json` | Frontend Source & Config | 26240 | `17f85b913efdc5c23aeb5c4f79f5dbcf4d54f4422aef0d75c2facbd6f0cf2010` |
| `frontend/src/locales/en.json` | Frontend Source & Config | 14815 | `739f0f8ecd4074e6fcd4c87f157578cc6a24b0abe5f91666752eb5059724f35b` |
| `frontend/src/main.tsx` | Frontend Source & Config | 402 | `a837aa70b08209ee0c9a8a7bd31467120678c88f98d9291cd6ebf4b663ab8796` |
| `frontend/src/pages/Auth/ActivateAccount.tsx` | Frontend Source & Config | 8944 | `f91ecc2bb3087458e5e406a316bf4ded687e3af24dda3f72631552416356c57f` |
| `frontend/src/pages/Auth/Auth.module.css` | Frontend Source & Config | 2598 | `2444666afc9e3b100880cb8e2bf2c8ade528af8214f58f7e374ab50e5bb940ff` |
| `frontend/src/pages/Auth/ForgotPassword.tsx` | Frontend Source & Config | 10135 | `d6a4eb995fee5074b81335007d1fde79eba3b90953d6c4f786478e3c9f55868b` |
| `frontend/src/pages/Auth/PhoneLogin.module.css` | Frontend Source & Config | 9014 | `37e7219f909e47becaf12244149db00889762df23f9dab04d392ceead2d3e586` |
| `frontend/src/pages/Auth/PhoneLogin.tsx` | Frontend Source & Config | 20202 | `3ede9d9796999033afab636f735e303a896da7cad6059ce68b528eda51612e7b` |
| `frontend/src/pages/Auth/ResetPassword.tsx` | Frontend Source & Config | 15202 | `0ac1b1c56f0a60a39173a69ede45c60811bfb8ed9562d4f2aa0330af08dabae4` |
| `frontend/src/pages/Auth/Signup.tsx` | Frontend Source & Config | 9885 | `6f4085ccf4fe331df126ee8ac4dbe729825ccd64146f841f31df7a033a0d42e1` |
| `frontend/src/pages/Borrower/BorrowerDashboard.module.css` | Frontend Source & Config | 6194 | `33a59cb285c90da2ab9a9b83c8d856781925a0a0580bec1613dc1afe5767230e` |
| `frontend/src/pages/Borrower/BorrowerDashboard.tsx` | Frontend Source & Config | 16421 | `5530b453898d2bb0ee3536a386d57c9c25c3e8a374cb8df341215b73cbbab3f3` |
| `frontend/src/pages/Borrower/BorrowerMyLoans.tsx` | Frontend Source & Config | 22158 | `36315ff56e9ad86cc13f47dc1148b3d6efe16f4bdb46e4e4c53f76282daee54b` |
| `frontend/src/pages/Borrower/UpcomingDues.tsx` | Frontend Source & Config | 13538 | `0cf4beee48d90f052bc33b195a2482b20cfe24921edb48876f91ee0c03c1d7ea` |
| `frontend/src/pages/Landing.tsx` | Frontend Source & Config | 46118 | `9cea72937b370fe752ad1b2e344fbf629ffdcace34993fdf087c2e05ab70b2fc` |
| `frontend/src/pages/Lender/AddBorrower.module.css` | Frontend Source & Config | 15730 | `ade7311c79874daaf7263dc99928ffee4725ee40a1d1dc91018f3b53310a9935` |
| `frontend/src/pages/Lender/AddBorrower.tsx` | Frontend Source & Config | 38073 | `101da2a70b5ff69c0de808be2e005f5089e1316bc3b4dc452e26bec3d6dbfe02` |
| `frontend/src/pages/Lender/BorrowerHistory.module.css` | Frontend Source & Config | 2496 | `774f30b68883b779669819859b34099370c49f59a789b0bc3ce462723b68aa52` |
| `frontend/src/pages/Lender/BorrowerHistory.tsx` | Frontend Source & Config | 5065 | `5e5537c879d28a512663d7e65ae69af8e25824da59065f159a66b7d5c197f3f5` |
| `frontend/src/pages/Lender/BorrowerList.module.css` | Frontend Source & Config | 6354 | `7f40e326448e2ad389fb6a950c96db193330acfc45c7aef677c07bba23c8fbac` |
| `frontend/src/pages/Lender/BorrowerList.tsx` | Frontend Source & Config | 18132 | `9ccf806b3ccadb4eb4314b48c6a6a729ec0c16c9437f985caf896ce789e62aaa` |
| `frontend/src/pages/Lender/LenderDashboard.module.css` | Frontend Source & Config | 5621 | `d46d9257f8a6e689f14ce8eb15c723f85e6dcb3fb673af1c7f6ba9855395dce9` |
| `frontend/src/pages/Lender/LenderDashboard.tsx` | Frontend Source & Config | 15233 | `38373508fa900fa2c53ba27b2ea84496296b3e5d09dc80d408e976686b2e1437` |
| `frontend/src/pages/Lender/PendingPayments.tsx` | Frontend Source & Config | 11035 | `af6c6b417936ed03b8c760e6be9d6d94babd67a44eebcbecfd67ea278418e4ad` |
| `frontend/src/pages/Lender/RecordPayment.module.css` | Frontend Source & Config | 3271 | `34d6ae534658270030a24b7087f6d9aa3f5806bee080724336f151e784ad258c` |
| `frontend/src/pages/Lender/RecordPayment.tsx` | Frontend Source & Config | 20790 | `0d81af9a403dbdfd50f17bd37566a1515e6d5e4fab3dde6da474bd850d56157c` |
| `frontend/src/pages/Lender/Reports.module.css` | Frontend Source & Config | 1559 | `356d2cc3e57b1141325621dbafded4a2545c79e5147d838052559c03db518d93` |
| `frontend/src/pages/Lender/Reports.tsx` | Frontend Source & Config | 13150 | `ee70b96f5a6f3949b39f5b34a4dba18a8a1fecd241ca98ed8364d41c94245c91` |
| `frontend/src/pages/Login.tsx` | Frontend Source & Config | 2381 | `1ce4917e7422a0a466bc264601dba0366d9528b91755d1bdeed8afd97963b97a` |
| `frontend/src/pages/logoBase64.ts` | Frontend Source & Config | 3044773 | `94fad39a770434f88dad71bf5e7caa7e0d09bd8c7f16d03242e47f7e7855841b` |
| `frontend/src/pages/OfflinePage.tsx` | Frontend Source & Config | 2993 | `b9dcb98c9dfacb20be7b976d2ac07340a0d40405c434126408085db684b44062` |
| `frontend/src/pages/Settings/Settings.module.css` | Frontend Source & Config | 7334 | `b877227a973b27d86e6cb44c875620f8f035550cb5e9cbb7c802c96d4dfa05ac` |
| `frontend/src/pages/Settings/Settings.tsx` | Frontend Source & Config | 17731 | `f7117da849c7d3e380d918169eb1237295868ab81ed5cae1fc53f7535b931e69` |
| `frontend/src/pages/Shared/PaymentHistory.module.css` | Frontend Source & Config | 2273 | `ad31d0997042631ce7dfccfa9b69c1592e03f44681b9b534a8dde1301e8ab338` |
| `frontend/src/pages/Shared/PaymentHistory.tsx` | Frontend Source & Config | 7215 | `b7f9f18352a8fa6869b282d87228ddd2e1094f60769dfab6b560f301a0dc9a5b` |
| `frontend/src/services/auth.ts` | Frontend Source & Config | 721 | `c01bd44cb782c9a39be722a5283d6822a711196278f83aa3967e9c2869ee561a` |
| `frontend/src/services/firebase.ts` | Frontend Source & Config | 120 | `32287a2471166b226778288d27c632d0cddd95cba889b3dedd5fb09ba2e04cce` |
| `frontend/src/services/socket.ts` | Frontend Source & Config | 2241 | `6d80128670a4f628ce327152165f479be748e06efaec4da1ff4c7cc3d2606c91` |
| `frontend/src/tailwind.build.css` | Frontend Source & Config | 18932 | `23c6c6e23dfeb14930fbeeb69e8261cbda8ad2797e54df57fe4fd71936bfeb19` |
| `frontend/src/tailwind.css` | Frontend Source & Config | 452 | `c3121cc2ac84b941ff2cffa31eeeae4e9d9eda06c571c4c2c8dd3ef4db146b98` |
| `frontend/src/utils/interest.ts` | Frontend Source & Config | 2829 | `d11e34bff02d67e3bca60fc1f25a17089afcb51764c355d892c0d3cd711b4fcd` |
| `frontend/src/utils/paymentRetry.ts` | Frontend Source & Config | 4002 | `02947132ef2fb3028c911e0ac4bac598831e16730320f40f5e4590a1ae369471` |
| `frontend/src/utils/validators.ts` | Frontend Source & Config | 321 | `86b396ca542fa160c60f1da387df77893ceb9343db8340e29152895098a49a12` |
| `frontend/src/vite-env.d.ts` | Frontend Source & Config | 38 | `65996936fbb042915f7b74a200fcdde7e410f32a669b1ab9597cfaa4b0faddb5` |
| `frontend/tailwind.config.js` | Frontend Source & Config | 1740 | `9a1b8837b6e74ce661c5dbed23d27cae26a25f0d31353a9b0b12b36d818de2df` |
| `frontend/tsconfig.app.json` | Frontend Source & Config | 665 | `15de47f71c24b7dfa95c382c8c01561481cd5365ef8c97ab27016461af2af77a` |
| `frontend/tsconfig.json` | Frontend Source & Config | 119 | `770b4140bbb581e2dfd9ea9946ffc9c75a1d86ba7d2db5f77c83e37cbdf9d808` |
| `frontend/tsconfig.node.json` | Frontend Source & Config | 593 | `cdf03296db009821b4da76adbc99712072f85fa48731d5c0b4e7f8d28a82f453` |
| `frontend/vercel.json` | Frontend Source & Config | 96 | `0ecff71cc2ad5da02ba9cdae5333431044f59c4b7f9376e50356e856fec2e20a` |
| `frontend/vite.config.ts` | Frontend Source & Config | 1593 | `d670a6eece755ee8efd6d284d35d54ca5926e45a496e9859f2960b06f56c49cf` |
| `infra/monitoring/ira_alerts.yml` | Infrastructure, Monitoring & Backup | 3166 | `8bbd061e42ef2fa80dcbc64b5b5ed1ce3a2723b6cf26a1ff364977eba251dc3a` |
| `infra/monitoring/nginx-metrics-relay.conf.template` | Infrastructure, Monitoring & Backup | 1658 | `c8fdc4304c273498ceb5ea687434a51a5b9734f6474b7b21db1439b15195f6b2` |
| `infra/monitoring/prometheus.yml` | Infrastructure, Monitoring & Backup | 774 | `9994ee1053479122540689c7452ddac1fe40433f9cf07319ea078315814f642d` |
| `infra/nginx.ha-test.conf` | Infrastructure, Monitoring & Backup | 3030 | `36007186b2dc1cd1168a9308fc02e50f178f411aa734b3c17c79f928a585c6a5` |
| `infra/nginx.production.conf` | Infrastructure, Monitoring & Backup | 4315 | `cd83fff62507e9790c45a4fb01802c2030cad7c9fbe752473b29ce02d6b45ab7` |
| `infra/scripts/backup_crypto.js` | Infrastructure, Monitoring & Backup | 12276 | `c76001d25e2b979626ad8293f8c5b565ef0db8184da4da41184bf561a7c4bd9b` |
| `infra/scripts/backup_encrypt_verify.sh` | Infrastructure, Monitoring & Backup | 4507 | `6922fc0633f220341148ba2f04ad29ee4e43e8f85e3591ab07f2b729915879a0` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_ARCHITECTURE.md` | Phase Reports & Handoff Docs | 2589 | `33930be567af9fe5144578e186a8cd9a055aa64d078fd6dd0785ab541d5d68b3` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_BACKUP_AND_DISASTER_RECOVERY.md` | Phase Reports & Handoff Docs | 2413 | `9dcb663e485d8908049f891643bb5dd91d79f5d7652b2031b4574a5fc2837da8` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_FINANCIAL_INTEGRITY_REPORT.md` | Phase Reports & Handoff Docs | 2441 | `95e6f0860f3d61c946866b399688109596e8c7709dabd52db0d9b85e11df4e22` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_INFRASTRUCTURE_CONFIGURATION.md` | Phase Reports & Handoff Docs | 2506 | `13411b58c4cd94f1112bb4bfb214013d8b71e94c3a746aea9c80b476858938dc` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3096 | `620119809679d45c3a07dee566b03132286502dabf3ada4327c5cb97fbb91b1f` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_RELEASE_MANIFEST.md` | Phase Reports & Handoff Docs | 2385 | `5b17995d33455149c9e47676999a2996aaaa807ac3a81cd92ccf60f5e8dcb053` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2087 | `a17c5a23fb706ef4ba772b8784189d9826d73f8f3e0c8ed0160687ba33fff700` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_SECURITY_AUDIT.md` | Phase Reports & Handoff Docs | 3666 | `a873ce820e405476192eda5b3a57191a4560402fc98ed4f1b6533a2250a5c625` |
| `IRA_FINAL_HANDOFF/IRA_FINAL_STAGING_ACCEPTANCE.md` | Phase Reports & Handoff Docs | 2198 | `dbb7421eced6ecb81aad17b9b62c196c538364db987d604070c6ede7cf511ee9` |
| `IRA_FINAL_HANDOFF/IRA_MASTER_COMPLETION_REPORT.md` | Phase Reports & Handoff Docs | 5632 | `7c02db956ab4851c89c4712a5f82d4bc4c2fa97a21e4fd36c8708225d5489afc` |
| `IRA_FINAL_HANDOFF/IRA_OWNER_ACTION_AND_APPROVAL_REGISTER.md` | Phase Reports & Handoff Docs | 2811 | `599320cb65e50a2992a8831980aca8f036fb53e7463a91236596c393d8aa01d9` |
| `IRA_FINAL_HANDOFF/IRA_PRODUCTION_READINESS_CHECKLIST.md` | Phase Reports & Handoff Docs | 3077 | `d50a66fe4cc1e672f3a3b33e63669dcf1e0aad3e71e564c495271effca6deb10` |
| `IRA_PHASE_A_REPORT/IRA_BRAND_MIGRATION_REPORT.md` | Phase Reports & Handoff Docs | 5373 | `d8e6f00fe169304daefcf8a3083daa4904b8629df2de13bf1ab5161bfd0fc107` |
| `IRA_PHASE_A_REPORT/IRA_FINANCIAL_INTEGRITY_REPORT.md` | Phase Reports & Handoff Docs | 5166 | `dca276f96c3e686950fb91530942fe86d7397d85f8e8f6194c64f5d02ee9611a` |
| `IRA_PHASE_A_REPORT/IRA_LEDGER_RECONCILIATION_REPORT.md` | Phase Reports & Handoff Docs | 3329 | `164405147c92a182a95c9f69506af857da58991cb21319f82ba235829bb9439a` |
| `IRA_PHASE_A_REPORT/IRA_PHASE_A_CHANGELOG.md` | Phase Reports & Handoff Docs | 6004 | `e1bf3f3ef5aaf989f51cf8ddf827cca762a8c6edacf949044a8f9f02e543c761` |
| `IRA_PHASE_A_REPORT/IRA_PHASE_A_EXECUTION_REPORT.md` | Phase Reports & Handoff Docs | 6372 | `e9c389229265fb5b8b65ed0fe119068bf48f942b67bf45670f0460d8291de650` |
| `IRA_PHASE_A_REPORT/IRA_PHASE_A_REMAINING_TASKS.md` | Phase Reports & Handoff Docs | 3282 | `03659b24b48c0c0055809d048c357579b48b53b7b575caae4ad99e9dff1a269d` |
| `IRA_PHASE_A_REPORT/IRA_PHASE_A_TEST_RESULTS.md` | Phase Reports & Handoff Docs | 4818 | `b7165a426c91cd002943baf27197d33c56bae48a9c8cc05001fcc1213b17dfc1` |
| `IRA_PHASE_A_REPORT/IRA_SECURITY_REMEDIATION_REPORT.md` | Phase Reports & Handoff Docs | 5990 | `c9ef8ab91e27f07893fbfe2747f95424f8cb4dfc584dd9da02d03a912f850c78` |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/IRA_FINANCIAL_CALCULATION_TESTS.md` | Phase Reports & Handoff Docs | 3255 | `4fc80897f551e2dd58633f9316ee6222b1baf766e5608702eefe33fc77e2ed50` |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/IRA_HISTORICAL_LOAN_PROTECTION_REPORT.md` | Phase Reports & Handoff Docs | 2783 | `97ba42624d87242547ff616aff37503efa6006460a22993de8cdebaf9e65a093` |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/IRA_INTEREST_IMPLEMENTATION_REPORT.md` | Phase Reports & Handoff Docs | 5557 | `d21d7beb690c825db3dc5732613a87a1254115440f7708a62e08914b0deef49c` |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/IRA_INTEREST_MODEL_DECISION.md` | Phase Reports & Handoff Docs | 2773 | `55e5778f607833e37bdc7d68226cbabd6ca6b1400f55e6e489c4b1e61238ba67` |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/IRA_PHASE_A01_CHANGELOG.md` | Phase Reports & Handoff Docs | 3959 | `1914ff84a774c140597d056f387164d38d486a15c5553d5f5d1358d15631cfee` |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/IRA_PHASE_A01_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 2227 | `d634a0dd68344a56b3f2952c315cfa7f2230ded34fa6285e4ef6213f09eac425` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_API_CONTRACT_REPORT.md` | Phase Reports & Handoff Docs | 5618 | `97cd1a9d2a10ed2b7fc088ca6bab935415e21093ac9341b9ea35f09d5a5036bb` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_CHANGELOG.md` | Phase Reports & Handoff Docs | 3015 | `c3e1b0e60d61bc5571d9d780de26497945d6fb7dfd38ba52305277ec166a0c57` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_IMPLEMENTATION_REPORT.md` | Phase Reports & Handoff Docs | 6359 | `a71181dfc9e514b1b47dd47e5b02ff647f3f4de9841988561586fc0695786f56` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 4391 | `5b2c03252180b5d67689ee701d2b57612b79bf7f8792b490f98e0b11656773ed` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3064 | `784d249cccb014423d843ff9fbe63e354705042dcb8ff0c863c011ffa77dd1f6` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2739 | `97bca9dd3edc2568eca22d9ccd3d9354afdb1f423b27a98b3671b7a0439c773c` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_SECURITY_AND_DATA_ISOLATION_REPORT.md` | Phase Reports & Handoff Docs | 2766 | `92209dd6fcdf2d4a4e4a13a3bdb2a42783ab03a546598f637cd86b04322eb0e6` |
| `IRA_PHASE_F01_REPORT/IRA_PHASE_F01_TEST_REPORT.md` | Phase Reports & Handoff Docs | 4977 | `60ec80d12b886b867958bb5dbd472e69e7a0fee2c1086ee75fef4d465ca410a2` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_AUTH_IMPLEMENTATION_REPORT.md` | Phase Reports & Handoff Docs | 5544 | `e3a17855efb077bcc049faf241bc23760355ca11bc9f6dbe69cd62c358d07e38` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_CACHE_INVALIDATION_REPORT.md` | Phase Reports & Handoff Docs | 3453 | `24e9793cd943ad6c57a1a9163a844721ef2e846553bc7038d9f45d1feb19560c` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_CHANGELOG.md` | Phase Reports & Handoff Docs | 3932 | `90bc898fb750289c16ae587d4a9dca2c6100ff5a5357befba6a7b9e7b20d65ed` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_EMAIL_DELIVERY_REPORT.md` | Phase Reports & Handoff Docs | 3022 | `9e593c8a44e7267befa2ea7d61e1e4ae878333702a0f7c7e71bb6d9206f4db36` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 8572 | `784edf9dade86d0b7688706e96c5d1b5b68e5f45dba6c7aa4eac2a6cfff26009` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 2966 | `77d73c761833896125cb9b4df766a0423fb24f5eefeb203ebf8e404ff9ec2780` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 3541 | `d37d93adce99da88a7a6f925f0acb1e691eac24ff1d3a9a545dbe9d8cfc80336` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_SECURITY_REPORT.md` | Phase Reports & Handoff Docs | 3009 | `0d73e84949317284c49e90634bc87cb1fff72f91a420c4fca2fc1098cfd57282` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_TEST_REPORT.md` | Phase Reports & Handoff Docs | 3679 | `8a0659bdbfbbf1e41c1c892ac991f9f26a70bdd41033738d78d1f45b8b4dd393` |
| `IRA_PHASE_F02_REPORT/IRA_PHASE_F02_UI_VERIFICATION_REPORT.md` | Phase Reports & Handoff Docs | 4527 | `f9de2ea04ae14f8abd5ca426b52c9a4253bbfe0e450fbd39e30a803359959339` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_CHANGELOG.md` | Phase Reports & Handoff Docs | 3197 | `15c300d0e7d88394f70075989b967960f96154139f65e7e49aa5fbb42fd9e526` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_PASSWORD_CHANGE_AND_RESET_REPORT.md` | Phase Reports & Handoff Docs | 2588 | `5d2333e68cd05c46da7c3f0539110c2bd9d10b0e050394fe36524a5245adeaa1` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_PERFORMANCE_REPORT.md` | Phase Reports & Handoff Docs | 1936 | `1e6871dcfbbe7787d3af3090bddc0ec3eee1025029b9d76bd4b1a8774cc48ebd` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 5514 | `79854d0ff8105ef5dd29f9c12e487150fb026fe7873525f55517160e16b0bf73` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_REDIS_INVALIDATION_REPORT.md` | Phase Reports & Handoff Docs | 2012 | `ed92705558119b87aaf804917f836eeef26062f91a5122fd45656745d1ddfdbb` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 2210 | `7c537caa3145e49edd89a4bcd8d9da163a0355a7e4c062b0ff1269f47f6c903a` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2921 | `7c8f3a126afb90536e86baf67a916ec20c6a8dcf713fae69ed5a33656a57a2f9` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_REST_AUTH_REPORT.md` | Phase Reports & Handoff Docs | 2079 | `f061f1d01da2813e88fc2c826e731f6584a51de33f95522e0f217a0c32eb707c` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_SECURITY_TEST_REPORT.md` | Phase Reports & Handoff Docs | 2340 | `4a2d3d382a5cf7f4e4104ddb261cea58c137470276484cfd69c2581da8050229` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_SOCKET_SESSION_REPORT.md` | Phase Reports & Handoff Docs | 2244 | `ea4b7cb70e38c388c76a52ed8ffb61785af8234c015e6fc6de413b958fa57f76` |
| `IRA_PHASE_F03_REPORT/IRA_PHASE_F03_TOKEN_VERSION_IMPLEMENTATION_REPORT.md` | Phase Reports & Handoff Docs | 2391 | `a9693e4ffb788661fd8888f1657dbc74784a7f172549b5b903a440df7a1c84f9` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_BACKUP_RESTORE_REPORT.md` | Phase Reports & Handoff Docs | 2519 | `418be24694aa84eb72ff4e76531d83dbe4fb846e8060769a5a9ce41208d07b72` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_CHANGELOG.md` | Phase Reports & Handoff Docs | 968 | `eea8e37a3733303030cde252436c6032d5be8510a88d28a117a2d0901ae84b94` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_FINANCIAL_INTEGRITY_REPORT.md` | Phase Reports & Handoff Docs | 2451 | `41723ff12150c61999a4a8e7ebc4a4812a713afbf5285f4bd585fa7b137b6c93` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_INDEX_MIGRATION_PLAN.md` | Phase Reports & Handoff Docs | 3149 | `95581739a7506db219c67d4e12e10b65c2fbb0ee3ee524b08fcbeb1a65a52f7c` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_LEDGER_DISCREPANCY_INVESTIGATION.md` | Phase Reports & Handoff Docs | 3717 | `7e5b09335782b38fe653b79a1cb5195e13e2ff6baea98fd2581f39cf6d462045` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_MONGODB_TOPOLOGY_REPORT.md` | Phase Reports & Handoff Docs | 1807 | `11b14ed233ec2c0e38aeba589518a64c434ff58b56aa643886442d98ee34fab7` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 3296 | `f1050ded38e3ed66cae37ec5785224c83f19a56ca57f5316a17a2cc55a0c431f` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 1973 | `cf49aa04f7db2fef57b2cac92fa79d5d9a41a82fec1d5fa9304486beb732b357` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 3153 | `6c6740628caa04320eb25645619209ac5064a7c93fdff2082999573f23a929b1` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_SCHEMA_AND_INDEX_AUDIT.md` | Phase Reports & Handoff Docs | 4863 | `05fe398e95ce47e8deae241a4d3d0d518519667465c417a46fff8b7583bf7eb6` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_TEST_REPORT.md` | Phase Reports & Handoff Docs | 2371 | `5a8a2b79b5ae94e3ade1d4ae6c72e7bb7216769fb251a870a47ef977bc591113` |
| `IRA_PHASE_G01_REPORT/IRA_PHASE_G01_TRANSACTION_COMMIT_ABORT_REPORT.md` | Phase Reports & Handoff Docs | 2426 | `fd1939efb70171f500199cc89fc5755304dde052a5e220a8c934194d783447b8` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_BACKUP_RESTORE_VERIFICATION_REPORT.md` | Phase Reports & Handoff Docs | 3819 | `886aadf2d071fcdd40b336dcabd7112684f0cb556fa65aa53e216deae3019f40` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_CHANGELOG.md` | Phase Reports & Handoff Docs | 1470 | `28cc9649b7ba10a0912ef36e13dd53c138ebbe41ff92bcfa79e216340290b2d1` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_DATABASE_RECOVERY_RUNBOOK.md` | Phase Reports & Handoff Docs | 3514 | `a654f1caedcb8b3284240de74fde980648a4b172086f0530ba9e477e3d660f9c` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_INDEX_GUARD_SECURITY_REPORT.md` | Phase Reports & Handoff Docs | 2333 | `1fb25027300c000237140a884e62348caaa1dd86f5ffaf88cc283a40e26f544a` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_LEDGER_STATUS_REPORT.md` | Phase Reports & Handoff Docs | 1072 | `1d37376027a19a2b18ccdd25534c4721d4cd2673c0db657cd19311f4262de52a` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 3203 | `a354aeaefe5dded43883e511e7641a2e8b9fe03a74af965ea9bd256bfa31b926` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 1688 | `8797592fb0686c5a226298a9e44edb5e141ff7099575bf8513d0fd62e67af114` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2430 | `ff887b096415f163730ad66d4bec557ecaae7b3774fc031ef6cf17d48f26c1c4` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_REPLICA_SET_CONFIGURATION_REPORT.md` | Phase Reports & Handoff Docs | 2518 | `d4d42ec0057ea153f7cb26bc4caf97bfba85f691db6febfc6182d6f7d33a1531` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_SCHEMA_INDEX_VERIFICATION_REPORT.md` | Phase Reports & Handoff Docs | 4653 | `cf65d35d1521a8b67d65d06c0146fb8978a17d3e6516c4c7a419911157297939` |
| `IRA_PHASE_G02_REPORT/IRA_PHASE_G02_TEST_REPORT.md` | Phase Reports & Handoff Docs | 2082 | `2cd81005a99f8a0ff4b37b77edcdb0f633d136d50a59e6ca7f3f2704cb073321` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_AUTHENTICATION_PERFORMANCE_REPORT.md` | Phase Reports & Handoff Docs | 2864 | `3f243dcc03752a21423b1c7bd7c91c5eb108dfb68f0ef78fd49d67c791b3dcbc` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_CAPACITY_AND_BOTTLENECK_ANALYSIS.md` | Phase Reports & Handoff Docs | 2854 | `8988db5aab02c461f3487ac06d6162f78f36cfc622edac46df4d4afa9f6bf3a6` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_CHANGELOG.md` | Phase Reports & Handoff Docs | 3286 | `19fea38156282111e8a29b45fb0c6bf49d1416a6b728c248ca6cf78642749d06` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_FINANCIAL_INTEGRITY_REPORT.md` | Phase Reports & Handoff Docs | 1354 | `7fa208500b8eff78b0347a5794704e9f896d6ac15bbe8d163c8d3a291fcd196d` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_INFRASTRUCTURE_REPORT.md` | Phase Reports & Handoff Docs | 2267 | `267900d38caf63e053816ae41b340ba59b5b9f387b349621d1057faa2fa0df91` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_LOAD_TEST_PLAN.md` | Phase Reports & Handoff Docs | 1794 | `5c4eef29d11a4428fc7ec94ce4c9647f9ad28d49e3bb51b11d1145a6f62b4d23` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_LOAD_TEST_RESULTS.md` | Phase Reports & Handoff Docs | 2854 | `94bc06e69dcfd29e0d1e673709799e9f0767461b0c237ff3f3285a78fe58ba48` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_NODE_AND_DATABASE_PERFORMANCE_REPORT.md` | Phase Reports & Handoff Docs | 1827 | `ac55e71c8f149602f4a626fcb89900ab3b278d8702d78935d5dd2ba694f9fe30` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 4581 | `65399c3def7efac50f32baa4fcbc702e94ce0991e5da44cbf984d723ec4961c8` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_REDIS_SCALABILITY_REPORT.md` | Phase Reports & Handoff Docs | 1789 | `06d669f30acb02dd8918141692874db535d51287af130062a137742d65910c6e` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 2520 | `14dafbfa429584baa8e72bc85700bb248deff51300842abcf403482c414f05e1` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2679 | `dfa5c8f201714a71d8f76c57c004328f3be650e3e2bf0ebb190035144a81f786` |
| `IRA_PHASE_H01_REPORT/IRA_PHASE_H01_SOCKET_IO_SCALING_REPORT.md` | Phase Reports & Handoff Docs | 2620 | `01d3d34d3352ff08c54eccf6344e9d12e31001685b6c0a45c5b809b755fe2e16` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_AUTH_RATE_LIMIT_REPORT.md` | Phase Reports & Handoff Docs | 4778 | `37743c85ccdb4c4dc0c9c87bc88f2a14af62f171797d9a75f6d3e4e26885b682` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_CHANGELOG.md` | Phase Reports & Handoff Docs | 4651 | `abf85c35cfd53286bcad4a906ad9c6692e6603af1379da611ce80c78a987bc68` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_DATABASE_REDIS_METRICS.md` | Phase Reports & Handoff Docs | 3422 | `31821f53e1d98caacd2efd5f9cb7004499b0fc00cafd0a0c79f739e82afa3793` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_EVENT_LOOP_PERFORMANCE_REPORT.md` | Phase Reports & Handoff Docs | 4887 | `8e8015fd3e5ac1e7cfc035cd6382d4d4cdf9157a939320fa93c385c9d5491935` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_FINANCIAL_INTEGRITY_REPORT.md` | Phase Reports & Handoff Docs | 2057 | `b80a4ec8460267a9739010582f93738a8ccc57b72505c252a1cfebdae1406709` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_K6_CONFIGURATION_REPORT.md` | Phase Reports & Handoff Docs | 3142 | `10d4d60872b5180b4854b179db21a3d43bd84eb1037c6fb2a385ea5a10f89a4e` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_PASSWORD_HASHING_REPORT.md` | Phase Reports & Handoff Docs | 4042 | `cb78c23a7030fba8d77a2e8327041333c88dfbede3cd93bd4f43664a56b338ba` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 3455 | `beafb0ba83911b3c443cfbab7efbbf75cdd8ecc83c6de86a658fbd17da5d6e10` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3226 | `724f8a82f0dc2502423c2b0f76d14a2cb7873ac48ef48280c2a7319de9ea8b31` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 3146 | `f187565de72ad22728cac94fad2f6db0ec92f893b5a90d501ba569c885dc5793` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_SECURITY_REVIEW.md` | Phase Reports & Handoff Docs | 4892 | `ab5dbcbb1c2bf804df8e55876692a3093db17b1412ed4aac2c104fa952a419dd` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_SOCKET_STABILITY_REPORT.md` | Phase Reports & Handoff Docs | 1958 | `90e4932fdaf625d294a287d32efc61724782d63cff43b4bc31cde78c65df3d97` |
| `IRA_PHASE_H02_REPORT/IRA_PHASE_H02_SUSTAINED_LOAD_RESULTS.md` | Phase Reports & Handoff Docs | 4609 | `762108584383d0c446952565acaabb13fc6e14d8c5284fc3a8dcaf5e2009e8af` |
| `IRA_PHASE_H03_REPORT/IRA_PHASE_H03_DEPENDENCY_CHANGELOG.md` | Phase Reports & Handoff Docs | 6932 | `cf93ffb9ffdfd7b02ff8f2839e596d0ceb502ac5ea20341646224fc8a631363b` |
| `IRA_PHASE_H03_REPORT/IRA_PHASE_H03_FINAL_SECURITY_AUDIT.md` | Phase Reports & Handoff Docs | 4127 | `8f15c5fd022e86f5eda89efb621b8061b6b214e875eff7d575ee414e3a91e013` |
| `IRA_PHASE_H03_REPORT/IRA_PHASE_H03_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 3785 | `71447d49aca8c3e8c952b93d9de39b868fb775b788c3194e11a6d1f664f971d1` |
| `IRA_PHASE_H03_REPORT/IRA_PHASE_H03_REDIS_FAILURE_TEST_REPORT.md` | Phase Reports & Handoff Docs | 2984 | `1c38f76b8a33cb5e61e7d33739aa931629c504613fafcf1cb5f8c824a519e260` |
| `IRA_PHASE_H03_REPORT/IRA_PHASE_H03_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3813 | `6291cc8fb281852a56e96d0c57e6af6dae7dc934aa43e3f368a089fbf8a245b0` |
| `IRA_PHASE_H03_REPORT/IRA_PHASE_H03_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 1980 | `fc66ea16deaabdc95eac4134513d159ef237ac68bfbc94003cc60afc2f242774` |
| `IRA_PHASE_H03_REPORT/IRA_PHASE_H03_VULNERABILITY_MATRIX.md` | Phase Reports & Handoff Docs | 9376 | `291ed6186b95dc602e4b2d065b8391703a9e847150aa85eee7bcdd421b7620e4` |
| `IRA_PHASE_H04_REPORT/IRA_PHASE_H04_FIREBASE_MIGRATION_REPORT.md` | Phase Reports & Handoff Docs | 3552 | `c01da3b6eb1d9e1084ce1feaff5cd3100d2b0b5f4bb11fbc4d00a60dacb395fd` |
| `IRA_PHASE_H04_REPORT/IRA_PHASE_H04_NODE_COMPATIBILITY_MATRIX.md` | Phase Reports & Handoff Docs | 3169 | `8057db6aec61bdfdc34e2ecd88b0e8d0ad3a5cbc2f618450af098d982893b46e` |
| `IRA_PHASE_H04_REPORT/IRA_PHASE_H04_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 2653 | `862ae787fe8d91225ec28819ca340425b7ab1717a78eb7de629f7406c8773bd5` |
| `IRA_PHASE_H04_REPORT/IRA_PHASE_H04_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3145 | `43245c6f41e37e18b4c9096ca501086e4f60e1cc6d997df971f9a30b761ec1a2` |
| `IRA_PHASE_H04_REPORT/IRA_PHASE_H04_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 1803 | `5cbb22d4b9821ec9c39accd28d1e75c85173d742c30b35a7679c5e277b9d1519` |
| `IRA_PHASE_H04_REPORT/IRA_PHASE_H04_RUNTIME_UPGRADE_REPORT.md` | Phase Reports & Handoff Docs | 2104 | `70fb29e9519191138e7f86666587185d23bd8761329d56b22000e4d1400449db` |
| `IRA_PHASE_H04_REPORT/IRA_PHASE_H04_SECURITY_AUDIT.md` | Phase Reports & Handoff Docs | 2318 | `e4affd13a7e12717a978abdb480f4bc702cf0110bbbc8465c8c7c287afb1c866` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_BACKUP_RESTORE_DR_REPORT.md` | Phase Reports & Handoff Docs | 2629 | `458dca68c26ce881fcf64eab53e6a35dce0ed20b7bffd64ac42dc700d5c28e29` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_LOAD_AND_FAILOVER_REPORT.md` | Phase Reports & Handoff Docs | 3253 | `d9332d0524e729a625c7ff872bcf41687602af50333765a39b9438fd222a408a` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_MONGODB_HA_REPORT.md` | Phase Reports & Handoff Docs | 2527 | `f53e726affbe86d36a4b0eb407f78d03e50c1ea8c0a91147635fc67261f7b204` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_OBSERVABILITY_REPORT.md` | Phase Reports & Handoff Docs | 3696 | `4bba5136fde9e3e9fc52e55c67f68e91fbe4802d76795d4f52ba1841a130709e` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 4737 | `cdeba621e99776d3a53f3311ddab9c63abedee95bfd82be33db846eed8c6cc04` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_PRODUCTION_ARCHITECTURE.md` | Phase Reports & Handoff Docs | 5436 | `6b099dedf6114e818dba8164325256dd4b898f5ec6f23962e827fc3b5520d9bd` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_REDIS_HA_REPORT.md` | Phase Reports & Handoff Docs | 3568 | `b2371270828e87ff103e2c787bf10e122237db697857f9584f59bd7809dfca9d` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3889 | `e007d19df93c3b6d4964628dddc844df18a66d205a710817da168d7c9d65b15c` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2615 | `21166f30f365d64efad7195f8be768a14e3051bd4192897bd4d069dc49feb60b` |
| `IRA_PHASE_H05_REPORT/IRA_PHASE_H05_TLS_NETWORK_SECURITY_REPORT.md` | Phase Reports & Handoff Docs | 4025 | `aee17fbd797b09d850e677452ac531cea291c5338ca5a8651e9c7bf5fa998cd0` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_BACKUP_SECURITY_REPORT.md` | Phase Reports & Handoff Docs | 2456 | `8cc87433bcfee5c3a9215154a5d5c97c6e20010e803cc9fd47cc94b57e4cd087` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_CONCURRENT_FAILOVER_REPORT.md` | Phase Reports & Handoff Docs | 8573 | `c2440e7be2c6c12e07bcde1bb6590547dd0c366e9eab98ea9c522df2fbb5f97e` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_EXTENDED_LOAD_TEST_REPORT.md` | Phase Reports & Handoff Docs | 7308 | `a75b77f836da18c64aa718e831b03a15bd14b89dca33dbb5b1853ac21548bba7` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_FIREBASE_STAGING_REPORT.md` | Phase Reports & Handoff Docs | 2400 | `2ee5ac0457f1ca8db3303311dca1cfb210044a27b14800576566622965ce4828` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_OBSERVABILITY_INTEGRATION_REPORT.md` | Phase Reports & Handoff Docs | 2818 | `078100f74bc8cd2a5a1e6365cde1278c70b97ba92dd726debcf761c988b73521` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 3312 | `59d99bfc50043e6bb430de41858d3678352a5d57132135cb08702d86587f2c4d` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_REDIS_ISOLATION_REPORT.md` | Phase Reports & Handoff Docs | 2828 | `50d13d7f214926818c29255bbde56d128a3923eb8aaa5bb84ca137d4648ad509` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3637 | `7a583e13bfdfc3e2d739d935b3c33361c8d8914876b39e8a67beb750a4520cbb` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 5182 | `feedcdbc27829dbe7fb42e939ab1ea3e1dcecf52dcf48298644ab61001cb02e7` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_SMTP_STAGING_REPORT.md` | Phase Reports & Handoff Docs | 2676 | `3d7d5be535d5681529215d2e27bb91607ba7f4b4f13a46e494ac96170044b49b` |
| `IRA_PHASE_H06_REPORT/IRA_PHASE_H06_STAGING_DEPLOYMENT_READINESS.md` | Phase Reports & Handoff Docs | 4590 | `720037021925d39b38435e1eff4864fb0555e996fd048bda6edb2c7e840830bd` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_BACKUP_CRYPTOGRAPHIC_HARDENING.md` | Phase Reports & Handoff Docs | 3487 | `98bebbc07420ed9ad9efc7907e9391d16401f387ae4ac89237407b8cc2ae7aad` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_FIREBASE_STAGING_REPORT.md` | Phase Reports & Handoff Docs | 1816 | `eae657ebccaf5869295eb3348d55ea2c012971f64df72102c595117d71a6bd47` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_GIT_RELEASE_READINESS.md` | Phase Reports & Handoff Docs | 3198 | `82765878f7f23b945f7589f855f8bf018921568c7faceae844de5345a455b0b6` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_OBSERVABILITY_STAGING_REPORT.md` | Phase Reports & Handoff Docs | 3155 | `2f7bfdb35c03a1fa3e3bf6956a7a6c078c217b10bd1389a064f50c2184f729af` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_OWNER_PROVISIONING_MATRIX.md` | Phase Reports & Handoff Docs | 3864 | `2314c39ec341636e3627f4a4aad54d124d09aea7749154c4f1e358f4c32785eb` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_PAYMENT_RETRY_IDEMPOTENCY_REPORT.md` | Phase Reports & Handoff Docs | 5250 | `d035f8f880e36d37dc9cf03ca482e79f45f82741cbc0193e2856b392d2a80c9b` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 3315 | `038d550d71008a082ed2c56c7ed1eacd45aab48252278f5c9b80e70675360935` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_REDIS_RESILIENCE_REPORT.md` | Phase Reports & Handoff Docs | 3553 | `7d1b44957985ed595adac9a0363376e6d14b106ed15079ac6584d5d81b470931` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 2949 | `2376ba9eb31ce69c445602e1b1627c1e36a5559a4bd1caccdf5120beef4a1b4c` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 3456 | `52907b2e907318eb6bda03fd6d11aa924836479f69db8714a73d3a5d910fdadb` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_SMTP_STAGING_REPORT.md` | Phase Reports & Handoff Docs | 1889 | `62d9674724159248b9f7cbcb7dc6b6245f415710cc49eebfec6074def113b32d` |
| `IRA_PHASE_H07_REPORT/IRA_PHASE_H07_STAGING_DEPLOYMENT_RUNBOOK.md` | Phase Reports & Handoff Docs | 4121 | `928773b4e394b5560b5245d3be5555cd8164abf57cef691e92914e56fa44aba3` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_BACKUP_RESTORE_ACCEPTANCE.md` | Phase Reports & Handoff Docs | 3342 | `37b043726de8bc6d5069661ca7ac6c755e5731f3977f23d0e0bc030bbb6123f1` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_DOCKER_ACCEPTANCE_REPORT.md` | Phase Reports & Handoff Docs | 1956 | `f9d69960e7f59db9a467640730b7ab6ad4b5ba36475dd0f34251bd13514c5a6b` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_GIT_RELEASE_CONSOLIDATION.md` | Phase Reports & Handoff Docs | 17181 | `34081feb9eaebe85b53efbe050a05e7a0951e34e882c4b19eb452acfa8901f6b` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_PAYMENT_FAILOVER_ACCEPTANCE.md` | Phase Reports & Handoff Docs | 3127 | `9f00f10ffd68c2e3a81877f8b4a0b5e4aa32b817229ca8c107853d4deadd27b3` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 3400 | `a27cc6176eeffb3d17b2496052f4fb0c9e827ead413bd535a5433d29fd1f66b6` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_REDIS_OBSERVABILITY_ACCEPTANCE.md` | Phase Reports & Handoff Docs | 2841 | `077f4d847ed92d9171a0450ef3aaca7bb82c1ed0bb718a44fd620abaa79fb4a5` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 1829 | `74113143bfa39c539830b1a5445169c72d4483cf2ca36363b241a8b964138221` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 3351 | `5035ce68651756bec1b3982fdde761e30d05941197f4de680fa75e14cf7ac9da` |
| `IRA_PHASE_H08_REPORT/IRA_PHASE_H08_STAGING_READINESS.md` | Phase Reports & Handoff Docs | 3690 | `0965a915f359cc029cb4e461f977f41e699a1120d03b41e01c5a5d66725061af` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_BACKUP_FRESHNESS_REPORT.md` | Phase Reports & Handoff Docs | 1979 | `837cf67b9e091954f5eeeab76cccb830ae1fa67202642a34ab42b6e0283d47a7` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_BACKUP_POLICY_REPORT.md` | Phase Reports & Handoff Docs | 2588 | `ca4c69c3912509f6dc97262124e94d7808719c05e17f06fdb15a3d7703f29d9a` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_DOCKER_ACCEPTANCE_REPORT.md` | Phase Reports & Handoff Docs | 2510 | `207dbfe11c1617100a3159f728130943773bfe1528ad0aee93cee3195656ea0f` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_GIT_RELEASE_INVENTORY.md` | Phase Reports & Handoff Docs | 15915 | `44506ab63d9edf13bb90f54e9efbbb228801e93ca0744a46d148cc43b62e3eab` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_LOG_REDACTION_REPORT.md` | Phase Reports & Handoff Docs | 2217 | `44e4d70801a7aebbe3884633c79a8f6e80716b654fa80172af6cb5fa88eb8ff6` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_MOBILE_PAYMENT_IDEMPOTENCY_REPORT.md` | Phase Reports & Handoff Docs | 2641 | `55cdce7da5ae5d30b235eeefdd619dfafaf4118c3ab970b3a44cc788cad732d4` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_PAYMENT_CLASSIFICATION_REPORT.md` | Phase Reports & Handoff Docs | 1896 | `10ff5b32769538e4746bb0e0d7b641f396c281c4ae95e7e1337b22f9371ddc16` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 2106 | `3f9c3a2d406bfbba514ce4b1ae58091c0df58a72534b12269daea576862b5958` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 1966 | `b60a74e4a93457907b16a174fc56043645adb2ad55f9bef5dc71aceadcf78b11` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 3041 | `30ccee1463c2a6822c748d94e3bbfe8db648af2239cd15b4da7e6af3379baad5` |
| `IRA_PHASE_H09_REPORT/IRA_PHASE_H09_STAGING_READINESS.md` | Phase Reports & Handoff Docs | 3368 | `9eeaad9716e2f43e693903e06000f136410e3b0ca648f2653a49fe02ae97d537` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_BACKUP_OFFSITE_POLICY.md` | Phase Reports & Handoff Docs | 2356 | `50b728488b4af7f9f45840d0d4ee24f6a86a64d404a43913b4ecdae4c02de7e3` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_LOGGING_PRIVACY_AUDIT.md` | Phase Reports & Handoff Docs | 2531 | `698a05b57d1b13c50421f4f84d1b51936f0be492b61c05cebeafbf931949a7ad` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_MOBILE_INTERACTION_REPORT.md` | Phase Reports & Handoff Docs | 842 | `156ac25b5142462e34cc4992a2914afb26b23dd19e9d1d406067c12363207962` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_MONGODB_FAILOVER_ACCEPTANCE.md` | Phase Reports & Handoff Docs | 2505 | `1a151f5a1afb9b310eff513f4594ac9d19e74c65773eb1d92101ccc2da09b2f7` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_OWNER_HANDOFF.md` | Phase Reports & Handoff Docs | 2938 | `8be8ce7e7b95f4b69f57fc8feee8c2dbf0d4c553e8917e2552d9c12249914cc3` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 1454 | `4a7e2751895b530b2a74ae2183d7f4188e4b730355d63828845d8ea99d798f38` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 2652 | `a419648bc5e05e0870dd98384879e9300329fd763613a4c28de7a2089ec8d240` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md` | Phase Reports & Handoff Docs | 18966 | `e62c7b1db29ade3124da25d77b566cc2abfffe0611f8fcb69beda199c8f1b575` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2104 | `abfa639b1d3c67f69deb86944e47aaa0b971a6e7a923661f046e3c264ebd6b96` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_SECRET_SCAN_RECONCILIATION.md` | Phase Reports & Handoff Docs | 1934 | `966439161ea1dcf6611c9b18fa90455e3e7b611edae1711437c27e0389a7069c` |
| `IRA_PHASE_H10_REPORT/IRA_PHASE_H10_STAGING_READINESS.md` | Phase Reports & Handoff Docs | 2426 | `3adb85bdd720e5bcecae1aacf26b0c802f30ef201ed833d17fb204ad0bb61ac6` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_BACKUP_AND_MONITORING_READINESS.md` | Phase Reports & Handoff Docs | 2221 | `74292678d579979c00a56f2acd9fe99064a750b7c062b829538b245886cf7528` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_EXTERNAL_INTEGRATION_PREFLIGHT.md` | Phase Reports & Handoff Docs | 2074 | `0a62ca9bf5cf4ce1f3a858ed1b3434e600d340462ff20f37d0b0af85302d28db` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_OWNER_PROVISIONING_STATUS.md` | Phase Reports & Handoff Docs | 2487 | `ad10b5bb360872a1657950a6c3bbfe0ae248a5d235739ab9f1defe1b1c43a76c` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_PRE_IMPLEMENTATION_AUDIT.md` | Phase Reports & Handoff Docs | 1181 | `fb4e26b69467d05226804cb5c33a73df1dcc6df478c7adbc80105a6f1678cf7f` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_RELEASE_CANDIDATE_REVIEW.md` | Phase Reports & Handoff Docs | 2887 | `a36299b3584b2a77786c80aa82080145619796eb24995567ccef6340c59559a7` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 2812 | `abefe27547d2508152f7e70ec4fcb6193000f5be4547b350858afdb738d272a2` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_SECURITY_CONFIGURATION_REVIEW.md` | Phase Reports & Handoff Docs | 2254 | `017a4c30bf53cce10cfef74933e9ec6de1a90e8ea89c9aab3f2e425cbdb33dae` |
| `IRA_PHASE_H11_REPORT/IRA_PHASE_H11_STAGING_ENTRY_DECISION.md` | Phase Reports & Handoff Docs | 1926 | `1033bfb4662e2fedfb1ff5eb3a9b675b4efd84649d8a68ff7daf87a8c6bf4119` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_BROWSER_CONSOLE_AND_NETWORK_REPORT.md` | Phase Reports & Handoff Docs | 1196 | `92db573a2231d7db99c223b39205f9e97cf4d5f62c92877e31acc3a911c48be7` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_CORE_WEB_VITALS_REPORT.md` | Phase Reports & Handoff Docs | 2317 | `f25697a4c540484aa57174529cb9d25cd38e9ce13cd80ca6d42311666ca27930` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_DESIGN_SYSTEM.md` | Phase Reports & Handoff Docs | 6608 | `14a15ee11637caad55d96940a962ac8f5a201d709961bea771184779f7ff6914` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_LIVE_BROWSER_QA_REPORT.md` | Phase Reports & Handoff Docs | 5883 | `cc1594749c0db83e4e9216d1ebf0ac6945bcdcdfd6d3217572fd00834c2ef6d3` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_PAGE_TRANSFORMATION_REPORT.md` | Phase Reports & Handoff Docs | 10123 | `d44a7f14af2aa14788b297f51d7360383046d7d949c14699760100968e85c94f` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_PERFORMANCE_REPORT.md` | Phase Reports & Handoff Docs | 4771 | `64a63e4bf919f57b11c36ec85be9e7c0ff0fc9e88f00ee7e20534577d4ed568b` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_RESPONSIVE_QA_REPORT.md` | Phase Reports & Handoff Docs | 4356 | `36851dc1f11c1c3237601e52c1193e7052a6f9e0dec32f420d065c49c6d54048` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/01-landing-desktop.png` | Phase Reports & Handoff Docs | 627525 | `6fa0835aba53dcaa709ff534cd5765f3a0bc040572492803e89fe0973c3668c3` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/01-landing-mobile.png` | Phase Reports & Handoff Docs | 264371 | `c10dff44a200579999e51b9738094d686d67935781960c843c8f0e57f6759c35` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/02-login-desktop.png` | Phase Reports & Handoff Docs | 337594 | `f424568b56f777e6856b03c195c9706eeca80757daf8105d60ecb6620fa12374` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/02-login-mobile.png` | Phase Reports & Handoff Docs | 112108 | `caca3d8a3c02cb5ec657abeab0c0eca0f0356b521803cb16ab841ebd7144ccf9` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/03-signup-desktop.png` | Phase Reports & Handoff Docs | 367807 | `1cfbb0f389e92b0f1f732b63af457895e36569410cf8fe4b27ad585c2660e4a2` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/04-phone-login-desktop.png` | Phase Reports & Handoff Docs | 360131 | `0596749deeb73899da340e9a59ef326f5daa244fe767cb8f8539c036d2c2178a` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/05-forgot-password-desktop.png` | Phase Reports & Handoff Docs | 365054 | `d322fe79794f32e8437f7c8b20fdd414abcd756cea6b41515cf2d57c2eed0e5b` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/06-activate-account-desktop.png` | Phase Reports & Handoff Docs | 345610 | `6537a17892959b632d96ba20f5d26c8bc8fa3943fb8f2566d2751fddffa09079` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/07-lender-dashboard-desktop.png` | Phase Reports & Handoff Docs | 363246 | `7fa2c28467aec17370488d86daede9911362dadf2e4fc064afd6947376204bcd` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/07-lender-dashboard-mobile.png` | Phase Reports & Handoff Docs | 161602 | `95736a046653c9849a9c8bdca2c95738e5c27a0d82619160c34c17957803a37d` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/08-lender-add-borrower-desktop.png` | Phase Reports & Handoff Docs | 509673 | `3619c57fcab5145e813a95519e03fab59590f6ba8047bbeb24d3d51390449118` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/09-lender-active-loans-desktop.png` | Phase Reports & Handoff Docs | 232092 | `60b898e022f05e74d663ff13ce2345063e58a6f32931944c21f54be525330814` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/09-lender-active-loans-mobile.png` | Phase Reports & Handoff Docs | 112364 | `8f74b5ff2bdbcabb9c777ad19d7399b51041138a13b59c935e18e3cca139ae09` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/10-lender-pending-payments-desktop.png` | Phase Reports & Handoff Docs | 190206 | `1df1e7464f32d2ce270986c339f889f0e40b95fd975525feda4019acf1df5b45` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/11-lender-record-payment-desktop.png` | Phase Reports & Handoff Docs | 332210 | `d0df3d33757976e571839d8315365e14c87f9994bf4a7c2dee1af51ce6ba844c` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/12-lender-payment-history-desktop.png` | Phase Reports & Handoff Docs | 219090 | `30676c35ed581b92f6af592124bb8f297fcdc602c10439427d16c9ec9dd86e07` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/13-lender-borrower-history-desktop.png` | Phase Reports & Handoff Docs | 192373 | `bb3059b9e5fc7926e416017ac95bfa583ded9ad37f8162d08d97728c6c7c7a55` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/14-lender-reports-desktop.png` | Phase Reports & Handoff Docs | 291689 | `d6d7c33045d1eaa9814500a90d69d5e82f592638ee827810505f3668882f6464` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/15-settings-dark-desktop.png` | Phase Reports & Handoff Docs | 350305 | `3893a4aa2ac5efd36711f51dc0be3f21469d0aec3b76812a8025abc7e980863f` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/15-settings-light-desktop.png` | Phase Reports & Handoff Docs | 309083 | `45350e1b959582783f0d8c5255e0e1be685d9c5cc47ee9fc3864372f3affba35` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/16-borrower-dashboard-desktop.png` | Phase Reports & Handoff Docs | 452648 | `a8caffe5077486d19911041b4fea0da327f52a6ce6e03d1687fa6528638e1e42` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/16-borrower-dashboard-mobile.png` | Phase Reports & Handoff Docs | 208646 | `71a842490c934cd4378fef952bb6cd44c182e100d2417e18dba1646c4bc526a9` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/17-borrower-my-loans-desktop.png` | Phase Reports & Handoff Docs | 288231 | `b42847bd3f7bb72cab4374e88d8765e57b696e36b0c92e53e8d6a8edaa91aba8` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/18-borrower-upcoming-dues-desktop.png` | Phase Reports & Handoff Docs | 324259 | `3ec1275574afdd61699c418329ac2e9d7789b23628748286792aaa7a6df6c9d9` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/19-borrower-payment-history-desktop.png` | Phase Reports & Handoff Docs | 211342 | `7101b3df8906f9347b22b570d1e2699f55399fabb1667bd114111191d3599490` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/20-borrower-reports-desktop.png` | Phase Reports & Handoff Docs | 285157 | `d0522c5ceeac6ac3092066a5127ab9d98348ddbbd46ca1f9b7719000f381d3ba` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-borrower-reports-dark.png` | Phase Reports & Handoff Docs | 283904 | `9695fb4f5169b6a8af6713907275fd3f62447ab2e170ec747e080912e6585fd6` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-borrower-reports-light.png` | Phase Reports & Handoff Docs | 232448 | `a0591374ec07f52d66279aca8c6c6e19a11d4c86e20dae9cab533c4ecd308e1f` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-borrower-reports-mobile.png` | Phase Reports & Handoff Docs | 125102 | `5046c70a5b7b4cfa34395f713832d82f92a234dd83a833288ad9a018ee62da06` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-forgot-password-confirmation.png` | Phase Reports & Handoff Docs | 368002 | `1fb6fbb75fb898b54aa03035af952def5a6cb2e1aec7df30d85eb89c1da115c9` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-lender-reports-dark.png` | Phase Reports & Handoff Docs | 291378 | `b36479ccaba9c933393c15a9e1a945e54d098113d3b2c51ab4e7652335b1fe88` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-reset-invalid-token.png` | Phase Reports & Handoff Docs | 371601 | `5517d3f4da6ca970609bb02552d8ed9fe71e082939a811292e337f3e932aa529` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-reset-password-success.png` | Phase Reports & Handoff Docs | 378880 | `44fc069e5c64b0a5c66a24461ec5ed00d7fbf6c59fe29a0a1551d680750f8ae2` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/README.md` | Phase Reports & Handoff Docs | 1320 | `4e71aa3bac4c62caeaaccaf511fd3dfbe84bf7d81b5b81ffb0ff5762064c2d65` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_UI_CHANGELOG.md` | Phase Reports & Handoff Docs | 6129 | `d1f23c819668278954c3362dca0d090465271c8a44b7ba75e207549f48e28157` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_UI_FINAL_ACCEPTANCE_REPORT.md` | Phase Reports & Handoff Docs | 2703 | `31e2202c44a0080ecdbc41f1f0902b61b32130ee861f9509fcc752f547cd1746` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_UI_REGRESSION_REPORT.md` | Phase Reports & Handoff Docs | 3631 | `bc2a7b4606adee593427847cbfafd934d3fe07530becd468d0780344607d55e2` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_UI_REMAINING_ISSUES.md` | Phase Reports & Handoff Docs | 3063 | `e8a66b3ca5aafb4271496f40fad80d6713ea069dd6a08ef99a13b3ae68d8e109` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_UI_SCREENSHOT_GALLERY/README.md` | Phase Reports & Handoff Docs | 1717 | `9662fb9280770d7b16f70429b092e759d614f3ae669bccd7bf5048d04ed7c11c` |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_VISUAL_REFERENCE_COMPARISON.md` | Phase Reports & Handoff Docs | 2632 | `ab6a50eb588d3a1ad41ee4474b242111c99b621a5108720feb6b29a562f94851` |
| `IRA_ZERO_COST_ARCHITECTURE/IRA_RENDER_FREE_ARCHITECTURE_AND_RUNBOOK.md` | Phase Reports & Handoff Docs | 3971 | `8c632437fa7c266373cf2a871a8c9fcf21473631dcd774225d4a66b2ac3c83be` |
| `IRA_ZERO_COST_ARCHITECTURE/IRA_ZERO_COST_ARCHITECTURE_AND_TRADEOFFS.md` | Phase Reports & Handoff Docs | 3463 | `7b7056bce0f7ce70be4eae04e1bd390d2bdbe674de597381a5131f47a8dbf095` |
| `IRA_ZERO_COST_ARCHITECTURE/IRA_ZERO_COST_AUTH_AND_BACKUP_POLICY.md` | Phase Reports & Handoff Docs | 2606 | `5b764db68f25ea5b1bfe9c7f9f23965c29e23ee1539016001cf9eca016a15570` |
| `IRA_ZERO_COST_ARCHITECTURE/IRA_ZERO_COST_DEPLOYMENT_RUNBOOK.md` | Phase Reports & Handoff Docs | 3176 | `253cff1f3beb37d38c44184468559f6687c21c706c641a9623c795f4887ff76a` |
| `IRA_ZERO_COST_ARCHITECTURE/IRA_ZERO_COST_PROVIDER_MATRIX.md` | Phase Reports & Handoff Docs | 5162 | `6e686c35c5698ef2a0a00b185db0a2036993946fd4e63f985827bc5d0ba16f8e` |
| `KNOWN_ISSUES.md` | Root Config & Release Docs | 1713 | `62ec707fe6bd25b0a24158ba83c82f6a74d1491fd6bb484ca828ae14ef340bd4` |
| `loadtest/k6/auth_burst.js` | Load Testing (k6) | 1289 | `bb8a78064c1eb13d0387da4a920fd28b0bdf981d630a211fda0584503146964d` |
| `loadtest/k6/h06_mixed_rw_60vu.js` | Load Testing (k6) | 2443 | `60e509781cd849e80d6b4e37cbbe7e159d77a8c6b1542491bfb99c84b899eac8` |
| `loadtest/k6/h06_sustained_tls_100vu.js` | Load Testing (k6) | 1989 | `f2f6c01c553e0ab99ba2f56baaec414735c2d045a3768a1a2577a63c421df1b8` |
| `loadtest/k6/ha_mixed_rw.js` | Load Testing (k6) | 2309 | `29f4a3d3b522d2f1d984582c80ebcd25cca68d3ba75ec7b4e7b4f29806d357a9` |
| `loadtest/k6/ha_read_100vu.js` | Load Testing (k6) | 1817 | `2530ae48ce7ae69d92f82df053f3942a89e2abe18bc8f45b96d998618e3f55a1` |
| `loadtest/k6/sustained_100vu.js` | Load Testing (k6) | 2291 | `53a55e88ef107bf78ca9ffb1add60c85f5d8077ab3f11c3778508a559a402a9e` |
| `loadtest/nginx.loadtest.conf` | Load Testing (k6) | 1598 | `0eff5fe2441fcb22d6519202401eca08f6ae0bf031989f03035a7c0593ed7c0d` |
| `MIGRATION_NOTES.md` | Root Config & Release Docs | 1939 | `79491ed465dea4022f4bbd0e30b20cc90ee15b5bdeaed0f7718fa85350241ba1` |
| `mobile/.gitignore` | Mobile App & Shared Package | 440 | `5936b94a73a28b6735de672b54c2c058a33c9ae1edb62d87d6a4418e14447805` |
| `mobile/app.json` | Mobile App & Shared Package | 839 | `ef08451e033d03dd871b2708a42e8630ee31a0aee428d008f87d4e55df77c24e` |
| `mobile/App.tsx` | Mobile App & Shared Package | 1898 | `eda185ac2ecf77e2d75f5b3818de202971724db8832d376e0611fe77021754a1` |
| `mobile/apps/borrower/app.json` | Mobile App & Shared Package | 942 | `5018977f54592d46e00bc9789fac0d9d3fae52f8d303fb6e6cee9e1e4d0c667e` |
| `mobile/apps/borrower/App.tsx` | Mobile App & Shared Package | 478 | `dc56909125a7cf19b3b879e5bab9ec4a8834bf95e1696a005655f892823ec772` |
| `mobile/apps/borrower/assets/adaptive-icon.png` | Mobile App & Shared Package | 17547 | `5f4c0a732b6325bf4071d9124d2ae67e037cb24fcc9c482ef82bea742109a3b8` |
| `mobile/apps/borrower/assets/favicon.png` | Mobile App & Shared Package | 1466 | `24272cdaeff82cc5facdaccd982a6f05b60c4504704bbf94c19a6388659880bb` |
| `mobile/apps/borrower/assets/icon.png` | Mobile App & Shared Package | 22380 | `74c64047eb557b1341bba7a2831eedde9ddb705e6451a9ad9f5552bf558f13de` |
| `mobile/apps/borrower/assets/splash-icon.png` | Mobile App & Shared Package | 17547 | `5f4c0a732b6325bf4071d9124d2ae67e037cb24fcc9c482ef82bea742109a3b8` |
| `mobile/apps/borrower/babel.config.js` | Mobile App & Shared Package | 157 | `7750b65193d0c4d35c3e98965f769ed3b79226848d32efeb71914447243039fd` |
| `mobile/apps/borrower/eas.json` | Mobile App & Shared Package | 1222 | `abe2cfcc43da491577187f4a01510ee225eefab795a7f37234b57877a353d95b` |
| `mobile/apps/borrower/index.ts` | Mobile App & Shared Package | 306 | `c60e54e1a1fd912b84e91bf17562341f5de297ab5d5eb047abfa395ed6c7b582` |
| `mobile/apps/borrower/metro.config.js` | Mobile App & Shared Package | 687 | `e8ba4559fefb032b95c64d8df6ba19c96081fc29df40a4a3003517bbdbdee570` |
| `mobile/apps/borrower/package.json` | Mobile App & Shared Package | 1088 | `46d3f5fb21016e2874e1d70b5dae1901a62206b52865f28ab72f5a2884cc2ed9` |
| `mobile/apps/borrower/src/navigation/AuthStack.tsx` | Mobile App & Shared Package | 657 | `27d081fced07ea9d54167677a466fddf0da77f57ce611a3c40d914ddda3ff371` |
| `mobile/apps/borrower/src/navigation/BorrowerTabs.tsx` | Mobile App & Shared Package | 2325 | `1799ce326e83861db867ac7337ffc825ee6eca9557ff32bfcfeffe52e7cdb211` |
| `mobile/apps/borrower/src/navigation/RootNavigator.tsx` | Mobile App & Shared Package | 767 | `d743f2b0c1d406a6648d61a724c99f9b0fb082aba649ddeb71cf8958903943f0` |
| `mobile/apps/borrower/src/screens/Auth/LoginScreen.tsx` | Mobile App & Shared Package | 4952 | `243a715c98de49e1ad07cff4e686d204460ffdc40024f5c0db81baa4062570f4` |
| `mobile/apps/borrower/src/screens/Auth/SignupScreen.tsx` | Mobile App & Shared Package | 6415 | `694ec24ec8ae60464f077ddb06feff93ed03023557fe066b165dff62e0570c38` |
| `mobile/apps/borrower/src/screens/Borrower/DashboardScreen.tsx` | Mobile App & Shared Package | 10791 | `39d83ecdf21bc9b227fb5f0b4dbf16ce99b5758c77238ba8242b12aed8a8d0ca` |
| `mobile/apps/borrower/src/screens/Borrower/MyLoansScreen.tsx` | Mobile App & Shared Package | 5911 | `edf4365c756ad0f45cecbf12a6f0d2f370f11a60305bc286fcbc3e8b8af4158f` |
| `mobile/apps/borrower/src/screens/Borrower/UpcomingDuesScreen.tsx` | Mobile App & Shared Package | 4420 | `47b30510f27378f5de11f1f53e4336a586f7bb38a0fa7c7b4b3a08820de024ee` |
| `mobile/apps/borrower/src/screens/Shared/ConnectivityScreen.tsx` | Mobile App & Shared Package | 7273 | `f77d16706ff29a8ca2a45422dddbb079c93f3230fddf023e31f443a5df21508a` |
| `mobile/apps/borrower/src/screens/Shared/RoleMismatchScreen.tsx` | Mobile App & Shared Package | 3032 | `06405c14863bde6e224228bef464896be908cfe854e35a1a1df2b61e59f40558` |
| `mobile/apps/borrower/src/screens/Shared/SettingsScreen.tsx` | Mobile App & Shared Package | 5449 | `6f148122dd835a70396f393ac27e6c977d818f3d521ff54decc14e2bd5990dda` |
| `mobile/apps/borrower/tsconfig.json` | Mobile App & Shared Package | 244 | `081af261d5aeae8afb39ec99ecf67d61fc759854d64cdfe20bc308867a220c66` |
| `mobile/apps/lender/app.json` | Mobile App & Shared Package | 932 | `329be518d48a55acfd40ed87ceeca700070754cd370733c563499fc955810356` |
| `mobile/apps/lender/App.tsx` | Mobile App & Shared Package | 476 | `f4c33aac939e746ea5af29fa74976a09ec0ed7c56556ca99a4e59f47d2a6a717` |
| `mobile/apps/lender/assets/adaptive-icon.png` | Mobile App & Shared Package | 17547 | `5f4c0a732b6325bf4071d9124d2ae67e037cb24fcc9c482ef82bea742109a3b8` |
| `mobile/apps/lender/assets/favicon.png` | Mobile App & Shared Package | 1466 | `24272cdaeff82cc5facdaccd982a6f05b60c4504704bbf94c19a6388659880bb` |
| `mobile/apps/lender/assets/icon.png` | Mobile App & Shared Package | 22380 | `74c64047eb557b1341bba7a2831eedde9ddb705e6451a9ad9f5552bf558f13de` |
| `mobile/apps/lender/assets/splash-icon.png` | Mobile App & Shared Package | 17547 | `5f4c0a732b6325bf4071d9124d2ae67e037cb24fcc9c482ef82bea742109a3b8` |
| `mobile/apps/lender/babel.config.js` | Mobile App & Shared Package | 157 | `7750b65193d0c4d35c3e98965f769ed3b79226848d32efeb71914447243039fd` |
| `mobile/apps/lender/eas.json` | Mobile App & Shared Package | 1222 | `abe2cfcc43da491577187f4a01510ee225eefab795a7f37234b57877a353d95b` |
| `mobile/apps/lender/index.ts` | Mobile App & Shared Package | 306 | `c60e54e1a1fd912b84e91bf17562341f5de297ab5d5eb047abfa395ed6c7b582` |
| `mobile/apps/lender/metro.config.js` | Mobile App & Shared Package | 687 | `e8ba4559fefb032b95c64d8df6ba19c96081fc29df40a4a3003517bbdbdee570` |
| `mobile/apps/lender/package.json` | Mobile App & Shared Package | 1086 | `267f2494b996d7ee81053b75d0568848b0f3dc75378e29eaeac5a85b3ede21ee` |
| `mobile/apps/lender/src/navigation/AuthStack.tsx` | Mobile App & Shared Package | 657 | `dc28253c45155eb404525da2fc9a6565e0964552915db56ce9954523e93c27b1` |
| `mobile/apps/lender/src/navigation/LenderTabs.tsx` | Mobile App & Shared Package | 2709 | `50bc7811164642e9d78d3ede3271cfe79c82bc72ec590ca405202be48a76464b` |
| `mobile/apps/lender/src/navigation/RootNavigator.tsx` | Mobile App & Shared Package | 759 | `9ea486d7100641505cb89cb9f9a43fd74a6ea00754dda78a12d85968630cc58c` |
| `mobile/apps/lender/src/screens/Auth/LoginScreen.tsx` | Mobile App & Shared Package | 4874 | `a12b329a422a4a41287e3fd21d6316489ad1d7b94fe98d5db3d64969830ac1f4` |
| `mobile/apps/lender/src/screens/Auth/SignupScreen.tsx` | Mobile App & Shared Package | 6453 | `1bb2ba186e49a95a20c8cbebf2c5b4f9bc63795e186d5f903db434eb68ff69e9` |
| `mobile/apps/lender/src/screens/Lender/ActiveLoansScreen.tsx` | Mobile App & Shared Package | 6367 | `febb639bb91e456438e1e9945675959873ed866b2438c38d30e797d472c080be` |
| `mobile/apps/lender/src/screens/Lender/AddBorrowerScreen.tsx` | Mobile App & Shared Package | 10949 | `d02720916c5e16969976b6b22479d612e25cdabdb6afae6a6ba2e32a8cb145a5` |
| `mobile/apps/lender/src/screens/Lender/DashboardScreen.tsx` | Mobile App & Shared Package | 9653 | `0d5ea58f89da7221f449e87e8ac1d9f1f17c292e4230ac45cc6aac5e354873ef` |
| `mobile/apps/lender/src/screens/Lender/PendingPaymentsScreen.tsx` | Mobile App & Shared Package | 11479 | `194bb9c465913d552c0ec9d86d49bad5809e4b5c0e058edc694ed93bce4028ab` |
| `mobile/apps/lender/src/screens/Shared/ConnectivityScreen.tsx` | Mobile App & Shared Package | 7272 | `5707f14169776764806d1bcf6b87cc260720eabdc7afab349a1bb74b67145295` |
| `mobile/apps/lender/src/screens/Shared/RoleMismatchScreen.tsx` | Mobile App & Shared Package | 3000 | `7d88d142b420491742984cee51ecb95f9d7e6f897257bce18d73afc343e98fdb` |
| `mobile/apps/lender/src/screens/Shared/SettingsScreen.tsx` | Mobile App & Shared Package | 5405 | `21c881fb89c8bb79e8cc73844784afcf9a225ba2f0737cbda270119e6c1fef83` |
| `mobile/apps/lender/tsconfig.json` | Mobile App & Shared Package | 244 | `081af261d5aeae8afb39ec99ecf67d61fc759854d64cdfe20bc308867a220c66` |
| `mobile/assets/adaptive-icon.png` | Mobile App & Shared Package | 17547 | `5f4c0a732b6325bf4071d9124d2ae67e037cb24fcc9c482ef82bea742109a3b8` |
| `mobile/assets/favicon.png` | Mobile App & Shared Package | 1466 | `24272cdaeff82cc5facdaccd982a6f05b60c4504704bbf94c19a6388659880bb` |
| `mobile/assets/icon.png` | Mobile App & Shared Package | 22380 | `74c64047eb557b1341bba7a2831eedde9ddb705e6451a9ad9f5552bf558f13de` |
| `mobile/assets/splash-icon.png` | Mobile App & Shared Package | 17547 | `5f4c0a732b6325bf4071d9124d2ae67e037cb24fcc9c482ef82bea742109a3b8` |
| `mobile/babel.config.js` | Mobile App & Shared Package | 157 | `7750b65193d0c4d35c3e98965f769ed3b79226848d32efeb71914447243039fd` |
| `mobile/eas.json` | Mobile App & Shared Package | 1182 | `cf135448e7e98414e495230bbfe1203744ea7288e2fb7bce908ca8480aaa9b22` |
| `mobile/index.ts` | Mobile App & Shared Package | 307 | `5c157f4d44972d9c84415e1e4bda595b3abcd8cf733f8a9cd20935bec3eccc42` |
| `mobile/jest.config.js` | Mobile App & Shared Package | 528 | `913a4c894a01aeb385274752c16d1891e15bd6210f430c0bea19f0ab1133e66a` |
| `mobile/jest.setup.js` | Mobile App & Shared Package | 637 | `ea3056f03c3f708b9bd9a27b2aa9d782cf638027bc41d6d0e50a676b2054d9f8` |
| `mobile/package-lock.json` | Mobile App & Shared Package | 717281 | `24e43be6edec63801a1b5493ddd84f596a5f87fe802ad33305230c2d75e73db7` |
| `mobile/package.json` | Mobile App & Shared Package | 1471 | `f869a42b81beff8e0f9f4f34f892dc49dd8b81185b0c8843a67049a082ea929b` |
| `mobile/packages/shared/package.json` | Mobile App & Shared Package | 384 | `f178e4bb9dc201ad82b3e6cfb51bc92cc3d0f5b03fe4e22b895eeaab935c4db4` |
| `mobile/packages/shared/src/__tests__/apiClient.test.ts` | Mobile Tests | 2633 | `07c540b704aea18fad4a91ee14901ac0eefbe714975413de5287ec1ef53ba067` |
| `mobile/packages/shared/src/__tests__/envConfig.test.ts` | Mobile Tests | 6329 | `7a551d68249a1c57d267c6f07986d20154d782a012a4cf20d758bb34d0c4b670` |
| `mobile/packages/shared/src/__tests__/interest.test.ts` | Mobile Tests | 1594 | `58ae6a81df0b96ea769bf7fdfdb7590d0d3908c876e5e947d08055c5290a452b` |
| `mobile/packages/shared/src/__tests__/legacyPaymentRetry.test.ts` | Mobile Tests | 3573 | `b4ea89337b84c5a8cb7e095d22aaad328ae620d6c7e0481995c916de34adb29d` |
| `mobile/packages/shared/src/__tests__/paymentRetry.test.ts` | Mobile Tests | 3386 | `efb6c269935ce98f346057f0904f2131ad2775458151b1277c9c709693759af1` |
| `mobile/packages/shared/src/__tests__/roleGuard.test.ts` | Mobile Tests | 3166 | `b46cae90321e48a217d2c764a80085d5740a26e7f4aed274a1b95a75faccfce8` |
| `mobile/packages/shared/src/__tests__/session.test.ts` | Mobile Tests | 1418 | `dfb2e13505bfa5911253e4934e5118adb3f687e129f3291d38b4bcbc27057d96` |
| `mobile/packages/shared/src/__tests__/socketService.test.ts` | Mobile Tests | 1011 | `4d3c44021f56b2cad981fc26c46d6639b7d204f2042a5a5fd4873e9e663f938e` |
| `mobile/packages/shared/src/api/client.ts` | Mobile App & Shared Package | 3287 | `232d2b24cd3d5d89c21bc4a1d4bdac7cac60db7cca4498bf8ca0cbcbe7b3a349` |
| `mobile/packages/shared/src/api/endpoints.ts` | Mobile App & Shared Package | 8204 | `2699c32c288f702f92e8415e85d22f35c10a80b6a7e2dfa1619a0c99a6d7417b` |
| `mobile/packages/shared/src/auth/AuthContext.tsx` | Mobile App & Shared Package | 7052 | `2c101350e2670ddccfb792a48fe247c23a74cc54fcdae2695c5158f6959b0427` |
| `mobile/packages/shared/src/auth/roleGuard.ts` | Mobile App & Shared Package | 2294 | `d2b08042896210237aced44a4fa95e3c8e19dca206a1fbb9a981592ca05b8308` |
| `mobile/packages/shared/src/auth/session.ts` | Mobile App & Shared Package | 2744 | `c95660d7c99d270f012d0e51ea2c001d28a41f4748ae7465cb8cfae489fae468` |
| `mobile/packages/shared/src/components/Button.tsx` | Mobile App & Shared Package | 2555 | `dbe0ca2bb1911a70853beee6c6e6e685df9c6f604256ed5a3b3160dbb3128ce6` |
| `mobile/packages/shared/src/components/Card.tsx` | Mobile App & Shared Package | 1403 | `75ef6e74e751b8e66947a5b4e4f63d97fd145dd5155eb4a29e4528399d22ac1c` |
| `mobile/packages/shared/src/components/ConnectivityBanner.tsx` | Mobile App & Shared Package | 1899 | `1f32547a0f384ebbf9db18adaeb2d5ad5edf57c3d254d0650d4cda4b6cc3617f` |
| `mobile/packages/shared/src/components/EmptyState.tsx` | Mobile App & Shared Package | 1485 | `b680639bbe54168d71b4d59bb5828743145d912aa4b128ae8514c769aae259d8` |
| `mobile/packages/shared/src/components/Input.tsx` | Mobile App & Shared Package | 2546 | `e566d8a8eaed708e7c40095956a423e1bc96b799d9f3cc731ea322ba48aaffd1` |
| `mobile/packages/shared/src/components/LoadingScreen.tsx` | Mobile App & Shared Package | 765 | `c4db341f5690b214025bb4a7d19e8b997709d3b7f8cae75ef4b2835e200b762e` |
| `mobile/packages/shared/src/components/RoleBadge.tsx` | Mobile App & Shared Package | 1142 | `66c1d283178fe261e896b5606090f342600ffd27d7c649c7c488f65d0ff1eabb` |
| `mobile/packages/shared/src/components/ScreenContainer.tsx` | Mobile App & Shared Package | 1565 | `344842b710cf1bcda7f540a5fc0dc011ad21d96c0a30ed965f138372b13e1869` |
| `mobile/packages/shared/src/components/StatCard.tsx` | Mobile App & Shared Package | 1600 | `6fcb3a96e3fca91dd305d7c527f72f368e5a063188a7892be02ea498e09d12be` |
| `mobile/packages/shared/src/components/StatusBadge.tsx` | Mobile App & Shared Package | 1336 | `62932d5242cc3cbb6c1a251d2cd7c057d200e577550247c96a5dac2fff307222` |
| `mobile/packages/shared/src/config/env.ts` | Mobile App & Shared Package | 5122 | `3cc9472b287dd43ccff4235e5af942323caff6976766562d82dd367f216ee48a` |
| `mobile/packages/shared/src/index.ts` | Mobile App & Shared Package | 824 | `472ac122e19e64bcb3340c66e62abb3d575c306bf016d0013357fa5cc147db18` |
| `mobile/packages/shared/src/socket/socketService.ts` | Mobile App & Shared Package | 5847 | `b034c1f6d5a565e16ea6d8c3d0fbe46e967448fe98eff1516b82414b06904147` |
| `mobile/packages/shared/src/theme/colors.ts` | Mobile App & Shared Package | 935 | `d176ee59f6fc635c08ce62bd187278437bee24e4ff6723579cccc02952565743` |
| `mobile/packages/shared/src/theme/theme.ts` | Mobile App & Shared Package | 850 | `05716d181db883e56d3e6ff4310d11d82a19e0065aad0be3dc964c02e3b0a488` |
| `mobile/packages/shared/src/theme/typography.ts` | Mobile App & Shared Package | 356 | `8b563f5ca759343801993cb39236cb27b7673d0f3403b87e40eaa5abf9f625f6` |
| `mobile/packages/shared/src/types/api.ts` | Mobile App & Shared Package | 543 | `cc9175487e5989b2483429e6c0213400be76da902d30beb638d32495f4c766ac` |
| `mobile/packages/shared/src/types/auth.ts` | Mobile App & Shared Package | 1197 | `6711775113da151dbbe90795340042529ca128d601c0dbc1a3c76eec51f3e20f` |
| `mobile/packages/shared/src/types/index.ts` | Mobile App & Shared Package | 126 | `bd7dfbc7b78ec15e142e8f61d51865a41fda0ab596a07b8e3ca96d409841936a` |
| `mobile/packages/shared/src/types/loans.ts` | Mobile App & Shared Package | 2026 | `6f9b8c5f2459ed0d8db772a92dc53d6341252d5f33e9e3a739029e12a39fcb20` |
| `mobile/packages/shared/src/types/payments.ts` | Mobile App & Shared Package | 1145 | `a8da6618e92be439e427962a65425c4e076513f74cc0f3774539300031397844` |
| `mobile/packages/shared/src/types/socket.ts` | Mobile App & Shared Package | 506 | `95500d2266da998005ebab849027bf81819b0203ff4044552cd0cee32390c779` |
| `mobile/packages/shared/src/utils/interest.ts` | Mobile App & Shared Package | 2650 | `88897d31068687a286f0112a53f4717e2264e38ba2bc677dee076e259158ee0b` |
| `mobile/packages/shared/tsconfig.json` | Mobile App & Shared Package | 347 | `e767abe4817cb2aef1f9d0f039f8225d18cc8c8d2ae8e129ef68535e5928e3df` |
| `mobile/README.md` | Mobile App & Shared Package | 9408 | `0a2b4f0a101884ee45fc42c0bf2109e318ce73f5e320952f82171d4bb0f4f0fe` |
| `mobile/src/api/client.ts` | Mobile App & Shared Package | 8399 | `3b8afdd7354edb8685343a8ab322ca874193fc8e158c9f68fd7c71005bb345a6` |
| `mobile/src/components/Button.tsx` | Mobile App & Shared Package | 2637 | `6da8af190c9363b0a6d6c1a6c5c91a9641d166a75779894ffb774be3b8aabbe8` |
| `mobile/src/components/Card.tsx` | Mobile App & Shared Package | 1498 | `548304e78129ac84a353272b29a638135450a6e9725c5b001dbd564feab15171` |
| `mobile/src/components/EmptyState.tsx` | Mobile App & Shared Package | 1671 | `e1e447479df1ea7a6ae5449d9b25be502eabe52b693aa4f25f6447de585e793a` |
| `mobile/src/components/Input.tsx` | Mobile App & Shared Package | 1829 | `6c2055309ad2e5519e7280a241946119f60624eba406e262ac0d92d83dfe5e41` |
| `mobile/src/components/LoadingScreen.tsx` | Mobile App & Shared Package | 631 | `eb4a09f78c981759bf9940fd66842f60e2267e3f087d45ea71390f2b903d507e` |
| `mobile/src/components/StatCard.tsx` | Mobile App & Shared Package | 2145 | `1ccd5d5548371bc857c1e71f0b20e0aaf15ce0953720a9acec7a74e0c7a8e237` |
| `mobile/src/components/StatusBadge.tsx` | Mobile App & Shared Package | 1591 | `b094d24c13269ea826c858cfa5d7e56cc3259107f8cd73276c5233b819b889a1` |
| `mobile/src/context/AuthContext.tsx` | Mobile App & Shared Package | 2368 | `27f13fea7fe80b896287d728a762d44dc64fa5a65e778d26724d232c64f313ea` |
| `mobile/src/context/LoanContext.tsx` | Mobile App & Shared Package | 909 | `4475bfe137bc1cb5426684eac201e366cd8aefd460553fddc9d7ac0cb2fbd21f` |
| `mobile/src/context/ThemeContext.tsx` | Mobile App & Shared Package | 1492 | `1ad1724ac48ac73282c9f789d71e9b62b249e01997b199075a580217bd9a66de` |
| `mobile/src/context/ToastContext.tsx` | Mobile App & Shared Package | 4137 | `0bcc626c3ee740f5042804dc29b7304a759583561874c2802f26933678e07362` |
| `mobile/src/navigation/AuthStack.tsx` | Mobile App & Shared Package | 753 | `392d90191d5a902dfa2cc65825efb25e7615d845fd2bb6b781d6b107ca88248f` |
| `mobile/src/navigation/BorrowerTabs.tsx` | Mobile App & Shared Package | 2102 | `d0c60245542f9f4cbfc2cd0625d5a95a968cc360830246faa3b20305ebedf54e` |
| `mobile/src/navigation/LenderTabs.tsx` | Mobile App & Shared Package | 4464 | `a7558c4493ab90dd87cd645d009a51e6178d01eee6ddba1404a56865c4859bd4` |
| `mobile/src/navigation/RootNavigator.tsx` | Mobile App & Shared Package | 1223 | `4cbb107d6c7310721719044c5abb9afaac1959822d8094ffb199cd4516ae6cc3` |
| `mobile/src/screens/Auth/LoginScreen.tsx` | Mobile App & Shared Package | 5391 | `81f8d0fa8e9a9878822b8b1cecbab340662e5b5ce8d1086812aad2270f195505` |
| `mobile/src/screens/Auth/SignupScreen.tsx` | Mobile App & Shared Package | 6694 | `041f3b03f69a5d828754704744038485c30aa85067fa3f63c2625caca124c085` |
| `mobile/src/screens/Borrower/DashboardScreen.tsx` | Mobile App & Shared Package | 6390 | `01439e8903583bc64d86a058256c292769480984c41d2d2589bdde90949c9813` |
| `mobile/src/screens/Lender/AddBorrowerScreen.tsx` | Mobile App & Shared Package | 4878 | `f40b1550036e6ee29d1292ac9fb4ef4f7a30c85afcd2caf757c33ba8b82ddc5a` |
| `mobile/src/screens/Lender/BorrowerHistoryScreen.tsx` | Mobile App & Shared Package | 4501 | `13152f1813a5968fc2d891cf48ddd15ec18bbfee97b4847f2e6cfc6f0e6496b8` |
| `mobile/src/screens/Lender/BorrowerListScreen.tsx` | Mobile App & Shared Package | 7751 | `0e2a9efb810406b7733f3d3a1d104f7df8638c31ac5a9276053a5b45ed2acd05` |
| `mobile/src/screens/Lender/DashboardScreen.tsx` | Mobile App & Shared Package | 7442 | `457bb4fc863e6fb14b261f8a63db43b1975e93ac6d6437df9e789db850f64971` |
| `mobile/src/screens/Lender/PendingPaymentsScreen.tsx` | Mobile App & Shared Package | 5502 | `e26485accb92a5b2b6418fbaac622aed9860d7e2ff60cabe2f7fdf80081782bf` |
| `mobile/src/screens/Lender/RecordPaymentScreen.tsx` | Mobile App & Shared Package | 8051 | `ee65acd34286ad36b18c8688468cc3cf8d36735947e1bdc6cee72d7b40fa4d7a` |
| `mobile/src/screens/Lender/ReportsScreen.tsx` | Mobile App & Shared Package | 4485 | `226b63ab39c394dd22aac034441a5e1edb7e874d1185f370c4942839439ad89b` |
| `mobile/src/screens/Shared/PaymentHistoryScreen.tsx` | Mobile App & Shared Package | 5824 | `008ce06bcb1c3aff04df9e3319bff89fe12384003316013ee03633c1a5e18098` |
| `mobile/src/screens/Shared/SettingsScreen.tsx` | Mobile App & Shared Package | 7221 | `bf1474750f8f6f5771ed963887bded9b93288e2e361e627b49cfd95b4c95f344` |
| `mobile/src/theme/theme.ts` | Mobile App & Shared Package | 3398 | `ab03d353526b23b7c5387e042de6188e68e65265cb297240c2179033db354143` |
| `mobile/tsconfig.json` | Mobile App & Shared Package | 85 | `712583ff9cdb4b4e4f9b000a4a56d68db8dc1921cbfbc36d490a3a9f2be3dd72` |
| `README.md` | Root Config & Release Docs | 7591 | `aecf06efa48bdc5877350bd005f51b7c80b75b930f32c7539770fedf494cde46` |
| `render.yaml` | Root Config & Release Docs | 1808 | `65174083f57f9352dd75eaa9153e12d154ebd3bb390f4120b236deb6cae342db` |
| `SECURITY.md` | Root Config & Release Docs | 2490 | `58b56ddd5b5c12545b4fea7a70b5b03cb09a29fd10f35406867765cbacf8e612` |
| `TEST_REPORT.md` | Root Config & Release Docs | 16446 | `48e19e7caacbfa9bc1546e03ecc97e985f1788fb662e40b86410050c858bcf29` |
| `RELEASE_MANIFEST.md` | Root Config & Release Docs | *(self — see `SHA256SUMS.txt`)* | *(self — see `SHA256SUMS.txt`)* |
| `SHA256SUMS.txt` | Root Config & Release Docs | *(self)* | *(excluded from self)* |
