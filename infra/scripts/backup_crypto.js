#!/usr/bin/env node
'use strict';

/**
 * IRA — Authenticated Backup Encryption & Integrity Tool (Phase H-07)
 *
 * Algorithm: AES-256-GCM (NIST SP 800-38D) with scrypt KDF (N=32768, r=8, p=1)
 * Envelope format (binary, versioned):
 *   [4B magic="IRA1"][1B version=0x01][1B keyIdLen][keyId][32B salt][12B nonce][16B gcmTag][ciphertext]
 *
 * Additional Authenticated Data (AAD):
 *   magic || version || keyIdLen || keyId || salt
 *
 * Optional Encrypt-then-MAC manifest:
 *   When --mac-key-file is provided, computes HMAC-SHA256 over the full encrypted
 *   envelope using an independent MAC key (separate from the encryption key).
 *
 * Security notes:
 *  - Uses zero external dependencies (Node.js built-in `crypto` and `fs`).
 *  - Never logs or embeds secret key material.
 *  - Deletes partial/unauthenticated output immediately on any error.
 *  - Supports key rotation via non-secret `keyId` envelope metadata.
 *
 * Usage:
 *   node backup_crypto.js encrypt --in <file> --out <file.enc> --key-file <path> [--key-id <id>] [--mac-key-file <path>]
 *   node backup_crypto.js decrypt --in <file.enc> --out <file> --key-file <path> [--mac-key-file <path>]
 *   node backup_crypto.js verify  --in <file.enc> --key-file <path> [--mac-key-file <path>]
 *   node backup_crypto.js inspect --in <file.enc>
 */

const crypto = require('crypto');
const fs = require('fs');

const MAGIC = Buffer.from('IRA1', 'ascii'); // 4 bytes
const VERSION = 0x01;
const SALT_LEN = 32;
const NONCE_LEN = 12;
const TAG_LEN = 16;
const MIN_KEY_ID_LEN = 1;
const MAX_KEY_ID_LEN = 64;
const SCRYPT_OPTS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const parseArgs = (argv) => {
  const args = { cmd: argv[2] || '' };
  for (let i = 3; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const val = argv[i + 1];
      if (val === undefined || val.startsWith('--')) {
        throw new Error(`Missing value for option --${key}`);
      }
      args[key] = val;
      i += 1;
    }
  }
  return args;
};

const MIN_KEY_BYTES_LOCAL = 16;
const MIN_KEY_BYTES_STRICT = 32;
const DISALLOWED_STRICT_KEY_IDS = new Set(['default', 'test', 'dev', 'local', 'changeme', 'placeholder']);

const isStrictMode = (explicitStrict) => {
  if (typeof explicitStrict === 'boolean') return explicitStrict;
  const env = String(process.env.NODE_ENV || '').toLowerCase();
  return process.env.BACKUP_STRICT === 'true' || env === 'production' || env === 'staging';
};

const readKeyFile = (filePath, label, { minBytes = MIN_KEY_BYTES_LOCAL } = {}) => {
  if (!filePath) throw new Error(`Missing required ${label} file path`);
  const raw = fs.readFileSync(filePath);
  const trimmed = raw.toString('utf8').trim();
  const keyBuf = trimmed.length > 0 ? Buffer.from(trimmed, 'utf8') : raw;
  // Support 64-hex-char representation as 32 random bytes, or raw >= minBytes
  const effectiveBytes = /^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0
    ? trimmed.length / 2
    : keyBuf.length;
  if (effectiveBytes < minBytes) {
    throw new Error(`${label} must provide at least ${minBytes} random bytes`);
  }
  return keyBuf;
};

const validateStrictPolicy = ({ keyFile, macKeyFile, keyId, strict }) => {
  const active = isStrictMode(strict);
  const minBytes = active ? MIN_KEY_BYTES_STRICT : MIN_KEY_BYTES_LOCAL;
  if (active) {
    if (!macKeyFile) {
      throw new Error('Strict backup policy requires an independent --mac-key-file (BACKUP_MAC_KEY_FILE)');
    }
    const cleanId = String(keyId || '').trim();
    if (!cleanId || DISALLOWED_STRICT_KEY_IDS.has(cleanId.toLowerCase())) {
      throw new Error('Strict backup policy requires an explicit non-default versioned --key-id (e.g. kms-2026-q4)');
    }
  }
  const encKey = readKeyFile(keyFile, 'encryption key', { minBytes });
  let macKey = null;
  if (macKeyFile) {
    macKey = readKeyFile(macKeyFile, 'MAC key', { minBytes });
    if (encKey.length === macKey.length && crypto.timingSafeEqual(encKey, macKey)) {
      throw new Error('Encryption key and HMAC key must be strictly independent (identical keys rejected)');
    }
  }
  return { encKey, macKey, strict: active };
};

const deriveEncKey = (keyMaterial, salt) =>
  crypto.scryptSync(keyMaterial, salt, 32, SCRYPT_OPTS);

const computeHmacHex = (macKey, buffer) =>
  crypto.createHmac('sha256', macKey).update(buffer).digest('hex');

const computeSha256Hex = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');

const parseEnvelope = (buf) => {
  const fixedMin = MAGIC.length + 1 + 1 + 1 + SALT_LEN + NONCE_LEN + TAG_LEN;
  if (buf.length < fixedMin) {
    throw new Error(`Truncated or corrupted envelope (${buf.length} bytes < minimum ${fixedMin} bytes)`);
  }
  if (!buf.subarray(0, 4).equals(MAGIC)) {
    throw new Error('Invalid envelope magic header');
  }
  const version = buf[4];
  if (version !== VERSION) {
    throw new Error(`Unsupported envelope version: ${version}`);
  }
  const keyIdLen = buf[5];
  if (keyIdLen < MIN_KEY_ID_LEN || keyIdLen > MAX_KEY_ID_LEN) {
    throw new Error(`Invalid keyId length: ${keyIdLen}`);
  }
  const headerEnd = 6 + keyIdLen;
  const minWithKeyId = headerEnd + SALT_LEN + NONCE_LEN + TAG_LEN;
  if (buf.length < minWithKeyId) {
    throw new Error(`Truncated envelope payload (${buf.length} bytes < ${minWithKeyId} bytes)`);
  }
  const keyId = buf.subarray(6, headerEnd).toString('utf8');
  const salt = buf.subarray(headerEnd, headerEnd + SALT_LEN);
  const nonce = buf.subarray(headerEnd + SALT_LEN, headerEnd + SALT_LEN + NONCE_LEN);
  const tag = buf.subarray(headerEnd + SALT_LEN + NONCE_LEN, minWithKeyId);
  const aad = buf.subarray(0, headerEnd + SALT_LEN);
  const ciphertext = buf.subarray(minWithKeyId);

  return { version, keyId, salt, nonce, tag, aad, ciphertext };
};

const safeUnlink = (filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch { /* best-effort cleanup */ }
};

const encryptFile = ({ inFile, outFile, keyFile, keyId = 'default', macKeyFile, strict }) => {
  if (!inFile || !outFile || !keyFile) {
    throw new Error('encrypt requires --in, --out, and --key-file');
  }
  const { encKey: keyMaterial, macKey, strict: strictActive } = validateStrictPolicy({
    keyFile, macKeyFile, keyId, strict
  });
  const keyIdBuf = Buffer.from(String(keyId).trim(), 'utf8');
  if (keyIdBuf.length < MIN_KEY_ID_LEN || keyIdBuf.length > MAX_KEY_ID_LEN) {
    throw new Error(`--key-id must be ${MIN_KEY_ID_LEN}..${MAX_KEY_ID_LEN} UTF-8 bytes`);
  }

  const plaintext = fs.readFileSync(inFile);
  const salt = crypto.randomBytes(SALT_LEN);
  const nonce = crypto.randomBytes(NONCE_LEN);
  const encKey = deriveEncKey(keyMaterial, salt);

  const header = Buffer.concat([MAGIC, Buffer.from([VERSION, keyIdBuf.length]), keyIdBuf]);
  const aad = Buffer.concat([header, salt]);

  const cipher = crypto.createCipheriv('aes-256-gcm', encKey, nonce, { authTagLength: TAG_LEN });
  cipher.setAAD(aad);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  const envelope = Buffer.concat([aad, nonce, tag, ciphertext]);
  fs.writeFileSync(outFile, envelope);

  const sha256 = computeSha256Hex(envelope);
  fs.writeFileSync(`${outFile}.sha256`, `${sha256}  ${require('path').basename(outFile)}\n`);

  let hmacSha256 = null;
  if (macKey) {
    hmacSha256 = computeHmacHex(macKey, envelope);
    fs.writeFileSync(`${outFile}.hmac`, `${hmacSha256}  ${require('path').basename(outFile)}\n`);
    macKey.fill(0);
  }

  // Zero sensitive derived buffer
  encKey.fill(0);
  keyMaterial.fill(0);

  return {
    algorithm: 'aes-256-gcm',
    kdf: 'scrypt-N32768-r8-p1',
    version: VERSION,
    keyId: keyIdBuf.toString('utf8'),
    strictPolicy: strictActive,
    encryptedBytes: envelope.length,
    sha256,
    hmacEnabled: Boolean(hmacSha256)
  };
};

const decryptOrVerify = ({ inFile, outFile, keyFile, macKeyFile, verifyOnly }) => {
  if (!inFile || !keyFile || (!verifyOnly && !outFile)) {
    throw new Error(`${verifyOnly ? 'verify' : 'decrypt'} requires --in, --key-file${verifyOnly ? '' : ', and --out'}`);
  }
  const envelope = fs.readFileSync(inFile);

  // Optional Encrypt-then-MAC verification before decryption
  const hmacPath = `${inFile}.hmac`;
  if (macKeyFile) {
    if (!fs.existsSync(hmacPath)) {
      throw new Error('MAC verification requested but .hmac manifest file is missing');
    }
    const macKey = readKeyFile(macKeyFile, 'MAC key');
    const expectedHex = fs.readFileSync(hmacPath, 'utf8').trim().split(/\s+/)[0];
    const actualHex = computeHmacHex(macKey, envelope);
    const a = Buffer.from(expectedHex, 'utf8');
    const b = Buffer.from(actualHex, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new Error('HMAC-SHA256 manifest authentication failed (archive or manifest modified)');
    }
  }

  // Optional SHA-256 manifest verification when present
  const shaPath = `${inFile}.sha256`;
  if (fs.existsSync(shaPath)) {
    const expectedSha = fs.readFileSync(shaPath, 'utf8').trim().split(/\s+/)[0];
    const actualSha = computeSha256Hex(envelope);
    if (expectedSha.toLowerCase() !== actualSha.toLowerCase()) {
      throw new Error('SHA-256 checksum mismatch');
    }
  }

  const parsed = parseEnvelope(envelope);
  const keyMaterial = readKeyFile(keyFile, 'encryption key');
  const encKey = deriveEncKey(keyMaterial, parsed.salt);

  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', encKey, parsed.nonce, { authTagLength: TAG_LEN });
    decipher.setAAD(parsed.aad);
    decipher.setAuthTag(parsed.tag);
    const plaintext = Buffer.concat([decipher.update(parsed.ciphertext), decipher.final()]);

    if (!verifyOnly) {
      fs.writeFileSync(outFile, plaintext);
    }

    return {
      ok: true,
      algorithm: 'aes-256-gcm',
      version: parsed.version,
      keyId: parsed.keyId,
      decryptedBytes: plaintext.length,
      hmacVerified: Boolean(macKeyFile),
      sha256Verified: fs.existsSync(shaPath)
    };
  } catch (err) {
    if (!verifyOnly) safeUnlink(outFile);
    throw new Error(`Authenticated decryption failed (wrong key, corrupted data, or invalid tag): ${err.message}`);
  } finally {
    encKey.fill(0);
  }
};

const inspectEnvelope = ({ inFile }) => {
  if (!inFile) throw new Error('inspect requires --in');
  const envelope = fs.readFileSync(inFile);
  const parsed = parseEnvelope(envelope);
  return {
    algorithm: 'aes-256-gcm',
    version: parsed.version,
    keyId: parsed.keyId,
    saltBytes: parsed.salt.length,
    nonceBytes: parsed.nonce.length,
    authTagBytes: parsed.tag.length,
    ciphertextBytes: parsed.ciphertext.length,
    totalBytes: envelope.length
  };
};

if (require.main === module) {
  try {
    const args = parseArgs(process.argv);
    const strictFlag = args.strict === 'true' ? true : (args.strict === 'false' ? false : undefined);
    let result;
    if (args.cmd === 'encrypt') {
      result = encryptFile({
        inFile: args.in,
        outFile: args.out,
        keyFile: args['key-file'],
        keyId: args['key-id'] || 'default',
        macKeyFile: args['mac-key-file'],
        strict: strictFlag
      });
    } else if (args.cmd === 'decrypt') {
      result = decryptOrVerify({
        inFile: args.in,
        outFile: args.out,
        keyFile: args['key-file'],
        macKeyFile: args['mac-key-file'],
        verifyOnly: false
      });
    } else if (args.cmd === 'verify') {
      result = decryptOrVerify({
        inFile: args.in,
        keyFile: args['key-file'],
        macKeyFile: args['mac-key-file'],
        verifyOnly: true
      });
    } else if (args.cmd === 'inspect') {
      result = inspectEnvelope({ inFile: args.in });
    } else {
      throw new Error('Usage: backup_crypto.js <encrypt|decrypt|verify|inspect> [options]');
    }
    process.stdout.write(JSON.stringify(result) + '\n');
  } catch (err) {
    process.stderr.write(`ERROR: ${err.message}\n`);
    process.exit(1);
  }
}

module.exports = {
  MAGIC,
  VERSION,
  SALT_LEN,
  NONCE_LEN,
  TAG_LEN,
  isStrictMode,
  validateStrictPolicy,
  encryptFile,
  decryptOrVerify,
  inspectEnvelope,
  parseEnvelope
};
