/**
 * Failed-secret throttle (CWE-307) for recipient PINs and edit passcodes, backed by the
 * `pin_attempts` D1 table (migrations/0002_pin_attempts.sql). Keyed per (slug, ip_hash, kind).
 */
import { jsonResponse, type D1Database } from './types';
import { editTokenMatches, getClientIp } from './capsule';
import { hashClientIp } from '../../src/lib/capsule/hashing';
import type { CapsuleRow } from '../../src/lib/capsule/types';

export type ThrottleKind = 'pin' | 'edit';

export const MAX_FAILED_ATTEMPTS = 5;
export const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
export const LOCKOUT_MS = 15 * 60 * 1000;

interface AttemptRow {
  failures: number;
  window_start: string;
  locked_until: string | null;
}

async function readAttempts(db: D1Database, slug: string, ipHash: string, kind: ThrottleKind) {
  return db
    .prepare('SELECT failures, window_start, locked_until FROM pin_attempts WHERE slug = ? AND ip_hash = ? AND kind = ?')
    .bind(slug, ipHash, kind)
    .first<AttemptRow>();
}

/** Seconds until the lockout ends, or 0 if this (slug, ip, kind) may try again now. */
export async function lockoutSeconds(db: D1Database, slug: string, ipHash: string, kind: ThrottleKind, now = new Date()): Promise<number> {
  const row = await readAttempts(db, slug, ipHash, kind);
  if (!row?.locked_until) return 0;
  const ms = Date.parse(row.locked_until) - now.getTime();
  return ms > 0 ? Math.ceil(ms / 1000) : 0;
}

/** Records one failed attempt; returns the lockout length in seconds if this failure triggered it. */
export async function recordFailure(db: D1Database, slug: string, ipHash: string, kind: ThrottleKind, now = new Date()): Promise<number> {
  const row = await readAttempts(db, slug, ipHash, kind);
  const nowMs = now.getTime();
  const windowExpired =
    !row || Date.parse(row.window_start) <= nowMs - ATTEMPT_WINDOW_MS || (row.locked_until !== null && Date.parse(row.locked_until) <= nowMs);
  const failures = windowExpired ? 1 : row.failures + 1;
  const windowStart = windowExpired ? now.toISOString() : row.window_start;
  const lockedUntil = failures >= MAX_FAILED_ATTEMPTS ? new Date(nowMs + LOCKOUT_MS).toISOString() : null;
  await db
    .prepare(
      `INSERT INTO pin_attempts (slug, ip_hash, kind, failures, window_start, locked_until) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (slug, ip_hash, kind) DO UPDATE SET failures = excluded.failures, window_start = excluded.window_start, locked_until = excluded.locked_until`,
    )
    .bind(slug, ipHash, kind, failures, windowStart, lockedUntil)
    .run();
  return lockedUntil ? Math.ceil(LOCKOUT_MS / 1000) : 0;
}

/** Clears the failure counter after a successful check. */
export async function resetAttempts(db: D1Database, slug: string, ipHash: string, kind: ThrottleKind): Promise<void> {
  await db.prepare('DELETE FROM pin_attempts WHERE slug = ? AND ip_hash = ? AND kind = ?').bind(slug, ipHash, kind).run();
}

export function rateLimitedResponse(kind: ThrottleKind, retryAfterSeconds: number): Response {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  const body =
    kind === 'pin'
      ? { pinRequired: true, code: 'pin_rate_limited', retryAfter: retryAfterSeconds, error: `Too many incorrect PINs. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.` }
      : { code: 'edit_rate_limited', retryAfter: retryAfterSeconds, error: `Too many incorrect passcodes. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.` };
  return jsonResponse(body, 429, { 'Retry-After': String(retryAfterSeconds) });
}

/**
 * Throttled X-Edit-Token check shared by GET/PATCH /api/capsules/:slug and POST /api/checkout.
 * Returns null when the passcode is valid (and resets the counter); otherwise the error Response
 * (429 during lockout, else `failStatus` invalid_edit_token).
 */
export async function guardEditToken(
  db: D1Database,
  request: Request,
  row: CapsuleRow,
  token: string,
  failStatus: 401 | 403,
  now = new Date(),
): Promise<Response | null> {
  const ipHash = await hashClientIp(getClientIp(request));
  const wait = await lockoutSeconds(db, row.slug, ipHash, 'edit', now);
  if (wait > 0) return rateLimitedResponse('edit', wait);
  if (!(await editTokenMatches(row, token))) {
    await recordFailure(db, row.slug, ipHash, 'edit', now);
    return jsonResponse({ error: 'Invalid edit passcode', code: 'invalid_edit_token' }, failStatus);
  }
  await resetAttempts(db, row.slug, ipHash, 'edit');
  return null;
}
