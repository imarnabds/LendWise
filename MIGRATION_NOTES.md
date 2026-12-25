# Fresh-History Migration Plan — NOT EXECUTED

> **STOP:** No GitHub operations, force-pushes, branch resets, or history rewrites were performed. Execute these steps **only after explicit owner authorization**.

## Pre-Migration Requirements

1. Confirm your private external pre-migration backup (remote mirror, portable Git bundle, and full local workspace snapshot) is stored safely **outside** the repository and verified with SHA-256 checksums.
2. Confirm all release items in `KNOWN_ISSUES.md` (including store identity / EAS project ID decisions and dependency upgrade planning) have been reviewed by the owner.
3. Verify the downloaded release ZIP SHA-256 and confirm all entries use forward-slash (`/`) POSIX paths before extraction.

## Planned Fresh-History Procedure (Requires Explicit Owner Approval)

1. Extract the verified release ZIP into a **new empty directory** outside any existing Git working tree.
2. Verify all extracted files match `SHA256SUMS.txt`.
3. Initialize a fresh orphan history:
   ```bash
   git init -b main
   git add -A
   git status --short
   git commit -m "feat: initial IRA release (fresh history replacing legacy LendWise)"
   ```
4. Confirm zero `.env` files, service-account JSON, private keys, or `node_modules` are staged.
5. Add the remote (do **NOT** push yet):
   ```bash
   git remote add origin https://github.com/imarnabds/LendWise.git
   ```
6. **Only with explicit owner approval**, replace `main` using `--force-with-lease` anchored to the verified previous commit SHA:
   ```bash
   git push --force-with-lease=refs/heads/main:<verified-previous-main-sha> origin main
   ```
7. Confirm GitHub Actions CI passes (`.github/workflows/ci.yml`) and no private files exist on GitHub.

## Rollback Plan

Restore the exact previous `main` branch locally from your private verified `remote-history.bundle`:
```bash
git clone <private-backup-dir>/remote-history.bundle restore-lendwise
```
