#!/bin/sh
# IRA — Authenticated MongoDB Backup + AES-256-GCM + Keyed HMAC + Freshness Metric (Phase H-09)
#
# Strict staging/production policy (BACKUP_STRICT=true, default for NODE_ENV=staging|production):
#  - Requires BACKUP_KEY_FILE (>= 32 random bytes, stored in KMS/secrets manager)
#  - Requires independent BACKUP_MAC_KEY_FILE (>= 32 random bytes, must differ from BACKUP_KEY_FILE)
#  - Requires explicit versioned BACKUP_KEY_ID (rejects default/test/dev/local/placeholder)
#  - Updates BACKUP_STATUS_FILE (Prometheus textfile format) ONLY after ALL steps succeed
#    (dump + encrypt + GCM/HMAC verify + optional offsite upload command).
#
# Never hardcode credentials or pass key material via command-line arguments.
set -eu

: "${MONGO_URI:?MONGO_URI is required}"
: "${BACKUP_KEY_FILE:?BACKUP_KEY_FILE is required (stored in KMS/secrets manager outside repo)}"

BACKUP_STRICT="${BACKUP_STRICT:-false}"
ENV_LC="$(printf '%s' "${NODE_ENV:-}" | tr '[:upper:]' '[:lower:]')"
if [ "$ENV_LC" = "production" ] || [ "$ENV_LC" = "staging" ]; then
  BACKUP_STRICT="true"
fi

BACKUP_KEY_ID="${BACKUP_KEY_ID:-default}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE="${BACKUP_DIR}/ira_${STAMP}.archive.gz"
ENC_ARCHIVE="${ARCHIVE}.enc"

if [ "$BACKUP_STRICT" = "true" ]; then
  : "${BACKUP_MAC_KEY_FILE:?BACKUP_MAC_KEY_FILE is required in strict staging/production mode}"
  case "$(printf '%s' "$BACKUP_KEY_ID" | tr '[:upper:]' '[:lower:]')" in
    ""|default|test|dev|local|changeme|placeholder)
      echo "ERROR: Explicit non-default versioned BACKUP_KEY_ID is required in strict mode" >&2
      exit 1
      ;;
  esac
  if [ -z "${BACKUP_UPLOAD_CMD:-}" ] && [ "${BACKUP_ALLOW_LOCAL_ONLY:-false}" != "true" ]; then
    echo "ERROR: Strict mode requires BACKUP_UPLOAD_CMD for offsite transfer (or explicit BACKUP_ALLOW_LOCAL_ONLY=true)" >&2
    exit 1
  fi
fi

mkdir -p "$BACKUP_DIR"

# Guarantee temporary plaintext archive is removed even on failure
cleanup() {
  rm -f "$ARCHIVE"
}
trap cleanup EXIT INT TERM

echo "[1/5] Dumping compressed MongoDB archive..."
mongodump --uri="$MONGO_URI" --archive="$ARCHIVE" --gzip --quiet

echo "[2/5] Encrypting archive with AES-256-GCM (scrypt KDF, strict=${BACKUP_STRICT}, keyId=${BACKUP_KEY_ID})..."
if [ -n "${BACKUP_MAC_KEY_FILE:-}" ]; then
  node "${SCRIPT_DIR}/backup_crypto.js" encrypt \
    --in "$ARCHIVE" --out "$ENC_ARCHIVE" \
    --key-file "$BACKUP_KEY_FILE" --key-id "$BACKUP_KEY_ID" \
    --mac-key-file "$BACKUP_MAC_KEY_FILE" --strict "$BACKUP_STRICT"
else
  node "${SCRIPT_DIR}/backup_crypto.js" encrypt \
    --in "$ARCHIVE" --out "$ENC_ARCHIVE" \
    --key-file "$BACKUP_KEY_FILE" --key-id "$BACKUP_KEY_ID" \
    --strict "$BACKUP_STRICT"
fi
rm -f "$ARCHIVE"

echo "[3/5] Verifying authenticated GCM tag, checksum, and optional HMAC manifest..."
if [ -n "${BACKUP_MAC_KEY_FILE:-}" ]; then
  node "${SCRIPT_DIR}/backup_crypto.js" verify \
    --in "$ENC_ARCHIVE" --key-file "$BACKUP_KEY_FILE" \
    --mac-key-file "$BACKUP_MAC_KEY_FILE"
else
  node "${SCRIPT_DIR}/backup_crypto.js" verify \
    --in "$ENC_ARCHIVE" --key-file "$BACKUP_KEY_FILE"
fi

BACKUP_SCOPE="local_only"
if [ -n "${BACKUP_UPLOAD_CMD:-}" ]; then
  echo "[4/5] Running configured offsite backup upload..."
  BACKUP_ARTIFACT="$ENC_ARCHIVE" sh -c "$BACKUP_UPLOAD_CMD"
  BACKUP_SCOPE="offsite_verified"
else
  echo "[4/5] Offsite upload skipped (BACKUP_ALLOW_LOCAL_ONLY=${BACKUP_ALLOW_LOCAL_ONLY:-false}; NOT an offsite backup)."
fi

# Atomic freshness metric write ONLY after dump, encrypt, verify & required offsite upload ALL succeed!
# Emits explicit scope label so local-only backups are never mistaken for offsite-verified backups.
if [ -n "${BACKUP_STATUS_FILE:-}" ]; then
  NOW_EPOCH="$(date -u +%s)"
  TMP_STATUS="${BACKUP_STATUS_FILE}.tmp.$$"
  mkdir -p "$(dirname -- "$BACKUP_STATUS_FILE")"
  cat > "$TMP_STATUS" <<EOF
# HELP ira_backup_last_success_timestamp_seconds Unix epoch timestamp of last verified encrypted backup
# TYPE ira_backup_last_success_timestamp_seconds gauge
ira_backup_last_success_timestamp_seconds{scope="${BACKUP_SCOPE}"} ${NOW_EPOCH}
EOF
  mv -f "$TMP_STATUS" "$BACKUP_STATUS_FILE"
fi

echo "[5/5] Pruning local backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -name 'ira_*.archive.gz.enc*' -mtime "+${RETENTION_DAYS}" -delete

echo "OK: Authenticated encrypted backup verified at ${ENC_ARCHIVE}"
