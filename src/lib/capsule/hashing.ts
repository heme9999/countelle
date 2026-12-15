/**
 * Web Crypto hashing, HMAC-SHA256 verification, constant-time comparison,
 * random short slug generation, three-word passcode generation, and PIN hashing.
 */
import { RESERVED_SLUGS } from './types';

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Computes lowercase hex SHA-256 of UTF-8 input using Web Crypto (`crypto.subtle`). */
export async function sha256Hex(input: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(input)));
}

/** Constant-time equality comparison for ASCII/hex strings. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/** Computes lowercase hex HMAC-SHA256(secret, payload). */
export async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
}

/** Verifies a hex HMAC-SHA256 signature against raw payload and secret in constant time. */
export async function verifyHmacSha256Hex(
  payload: string,
  signatureHex: string,
  secret: string,
): Promise<boolean> {
  if (!secret || typeof signatureHex !== 'string') return false;
  const provided = signatureHex.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(provided)) return false;
  const expected = await hmacSha256Hex(secret, payload);
  return timingSafeEqual(expected, provided);
}

function randomInt(maxExclusive: number): number {
  // Rejection sampling to avoid modulo bias.
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    const v = buf[0]!;
    if (v < limit) return v % maxExclusive;
  }
}

export const SLUG_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Generates a URL-safe random 6-character lowercase alphanumeric slug (e.g. `x8k2p9`, avoiding ambiguous chars). */
export function generateRandomSlug(): string {
  for (;;) {
    let slug = '';
    for (let i = 0; i < 6; i++) slug += SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)];
    if (!RESERVED_SLUGS.has(slug)) return slug;
  }
}

export const PASSCODE_WORDS_A = [
  'rose', 'moon', 'star', 'honey', 'velvet', 'amber', 'coral', 'pearl', 'ruby', 'violet',
  'golden', 'silver', 'sunny', 'misty', 'cozy', 'sweet', 'gentle', 'bright', 'quiet', 'lucky',
  'happy', 'tender', 'warm', 'brave', 'calm', 'dreamy', 'jolly', 'merry', 'rosy', 'shiny',
  'sparkly', 'starry', 'sugar', 'candy', 'cherry', 'peach', 'plum', 'maple', 'cedar', 'willow',
  'lilac', 'poppy', 'tulip', 'daisy', 'lily', 'ivy', 'fern', 'clover', 'meadow', 'river',
  'ocean', 'sky', 'cloud', 'snowy', 'frosty', 'autumn', 'spring', 'summer', 'winter', 'dawn',
  'dusk', 'twilight', 'lunar', 'solar', 'cosmic', 'crimson', 'scarlet', 'blush', 'ivory', 'jade',
  'opal', 'topaz', 'cocoa', 'mocha', 'vanilla', 'caramel', 'cinnamon', 'minty', 'lemon', 'berry',
];

export const PASSCODE_WORDS_B = [
  'moon', 'heart', 'kiss', 'dove', 'swan', 'robin', 'finch', 'wren', 'lark', 'sparrow',
  'petal', 'blossom', 'garden', 'harbor', 'island', 'meadow', 'valley', 'forest', 'canyon', 'comet',
  'planet', 'galaxy', 'nova', 'aurora', 'rainbow', 'breeze', 'candle', 'lantern', 'locket', 'ribbon',
  'letter', 'poem', 'song', 'melody', 'waltz', 'tango', 'sonnet', 'promise', 'wish', 'dream',
  'smile', 'hug', 'cupcake', 'cookie', 'muffin', 'pancake', 'teacup', 'button', 'feather', 'shell',
  'pebble', 'crystal', 'jewel', 'crown', 'castle', 'bridge', 'window', 'balcony', 'porch', 'cottage',
  'kitten', 'puppy', 'bunny', 'fox', 'otter', 'panda', 'koala', 'penguin', 'dolphin', 'seal',
  'tiger', 'lion', 'bear', 'deer', 'owl', 'hawk', 'firefly', 'bee', 'butterfly', 'ladybug',
];

/** Generates a memorable creator edit passcode in `word-word-NN` format (e.g. `rose-moon-42`). */
export function generateEditPasscode(): string {
  const a = PASSCODE_WORDS_A[randomInt(PASSCODE_WORDS_A.length)]!;
  let b = PASSCODE_WORDS_B[randomInt(PASSCODE_WORDS_B.length)]!;
  while (b === a) b = PASSCODE_WORDS_B[randomInt(PASSCODE_WORDS_B.length)]!;
  const n = 10 + randomInt(90);
  return `${a}-${b}-${n}`;
}

/** Normalizes a user-submitted passcode (trim + lowercase, spaces -> hyphens) before SHA-256 hashing. */
export function normalizePasscode(raw: string): string {
  return String(raw).trim().toLowerCase().replace(/\s+/g, '-');
}

/** Hashes a normalized edit passcode with domain separation (`countelle:edit:` + normalized). */
export async function hashEditToken(passcode: string): Promise<string> {
  return sha256Hex(`countelle:edit:${normalizePasscode(passcode)}`);
}

/** Validates a 4-digit numeric PIN (`^\d{4}$`). */
export function isValidPin(raw: unknown): raw is string {
  return typeof raw === 'string' && /^\d{4}$/.test(raw);
}

/**
 * Hashes a 4-digit PIN salted with the capsule's immutable `edit_token_hash`
 * (`countelle:pin:` + editTokenHash + `:` + pin) so custom-slug renames do not invalidate the PIN.
 */
export async function hashCapsulePin(editTokenHash: string, pin: string): Promise<string> {
  return sha256Hex(`countelle:pin:${editTokenHash}:${pin}`);
}

/** Hashes a client IP for privacy-preserving rate limiting (`countelle:ip:` + ip). */
export async function hashClientIp(ip: string): Promise<string> {
  return sha256Hex(`countelle:ip:${ip}`);
}
