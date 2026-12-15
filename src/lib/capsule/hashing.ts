/**
 * Web Crypto hashing, HMAC-SHA256 verification, constant-time comparison,
 * random short slug generation, three-word passcode generation, and PIN hashing.
 */

/** Computes lowercase hex SHA-256 of UTF-8 input using Web Crypto (`crypto.subtle`). */
export async function sha256Hex(_input: string): Promise<string> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: sha256Hex');
}

/** Constant-time equality comparison for ASCII/hex strings. */
export function timingSafeEqual(_a: string, _b: string): boolean {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: timingSafeEqual');
}

/** Computes lowercase hex HMAC-SHA256(secret, payload). */
export async function hmacSha256Hex(_secret: string, _payload: string): Promise<string> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: hmacSha256Hex');
}

/** Verifies a hex HMAC-SHA256 signature against raw payload and secret in constant time. */
export async function verifyHmacSha256Hex(
  _payload: string,
  _signatureHex: string,
  _secret: string,
): Promise<boolean> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: verifyHmacSha256Hex');
}

/** Generates a URL-safe random 6-character lowercase alphanumeric slug (e.g. `x8k2p9`, avoiding ambiguous chars). */
export function generateRandomSlug(): string {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: generateRandomSlug');
}

/** Generates a memorable creator edit passcode in `word-word-NN` format (e.g. `rose-moon-42`). */
export function generateEditPasscode(): string {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: generateEditPasscode');
}

/** Normalizes a user-submitted passcode (trim + lowercase) before SHA-256 hashing. */
export function normalizePasscode(_raw: string): string {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: normalizePasscode');
}

/** Hashes a normalized edit passcode with domain separation (`countelle:edit:` + normalized). */
export async function hashEditToken(_passcode: string): Promise<string> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: hashEditToken');
}

/** Validates a 4-digit numeric PIN (`^\d{4}$`). */
export function isValidPin(_raw: unknown): _raw is string {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: isValidPin');
}

/**
 * Hashes a 4-digit PIN salted with the capsule's immutable `edit_token_hash`
 * (`countelle:pin:` + editTokenHash + `:` + pin) so custom-slug renames do not invalidate the PIN.
 */
export async function hashCapsulePin(_editTokenHash: string, _pin: string): Promise<string> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: hashCapsulePin');
}

/** Hashes a client IP for privacy-preserving rate limiting (`countelle:ip:` + ip). */
export async function hashClientIp(_ip: string): Promise<string> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: hashClientIp');
}
