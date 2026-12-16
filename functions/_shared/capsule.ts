/**
 * Shared server-side helpers for the Love Notes Capsule Pages Functions.
 */
import {
  CAPSULE_THEMES,
  FREE_THEME,
  MAX_COUPON_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  type CapsuleDayStored,
  type CapsuleDuration,
  type CapsuleLocale,
  type CapsuleRow,
  type CapsuleTheme,
} from '../../src/lib/capsule/types';
import { buildUnlockSchedule } from '../../src/lib/capsule/dates';
import { exceedsMaxLength, isValidSlugParam, sanitizePlainText, sanitizeSongUrl } from '../../src/lib/capsule/escaping';
import { hashEditToken, timingSafeEqual } from '../../src/lib/capsule/hashing';
import { jsonResponse, type CapsuleEnv, type D1Database } from './types';

export const MAX_JSON_BODY_BYTES = 64 * 1024;
export const FREE_MAX_DAYS = 3;
export const RATE_LIMIT_PER_HOUR = 5;
export const RATE_LIMIT_PER_DAY = 15;
export const DEFAULT_SITE_ORIGIN = 'https://countelle.com';

export function siteOrigin(env: CapsuleEnv): string {
  const raw = (env.SITE_ORIGIN ?? '').trim().replace(/\/+$/, '');
  return /^https:\/\/[a-z0-9.-]+$/i.test(raw) ? raw : DEFAULT_SITE_ORIGIN;
}

export function capsuleUrls(env: CapsuleEnv, slug: string): { shareUrl: string; manageUrl: string } {
  const origin = siteOrigin(env);
  return { shareUrl: `${origin}/c/${slug}`, manageUrl: `${origin}/c/${slug}/manage` };
}

export class HttpError extends Error {
  constructor(
    public status: number,
    public body: Record<string, unknown>,
    public headers?: HeadersInit,
  ) {
    super(String(body.error ?? 'error'));
  }
  toResponse(): Response {
    return jsonResponse(this.body, this.status, this.headers);
  }
}

export function paymentRequired(error: string): HttpError {
  return new HttpError(403, { error, code: 'payment_required' });
}

export function badRequest(error: string, field?: string): HttpError {
  return new HttpError(400, field ? { error, field } : { error });
}

/** Reads and parses a JSON object body with content-type and size limits (415 / 413 / 400). */
export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  const ct = (request.headers.get('Content-Type') ?? '').toLowerCase();
  if (!ct.startsWith('application/json')) {
    throw new HttpError(415, { error: 'Expected application/json' });
  }
  const declared = Number(request.headers.get('Content-Length') ?? '0');
  if (declared > MAX_JSON_BODY_BYTES) throw new HttpError(413, { error: 'Request body too large' });
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_JSON_BODY_BYTES) {
    throw new HttpError(413, { error: 'Request body too large' });
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw badRequest('Invalid JSON');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw badRequest('Invalid JSON');
  return parsed as Record<string, unknown>;
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get('CF-Connecting-IP')?.trim();
  if (cf) return cf;
  const xff = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
  return xff || 'unknown';
}

export function isCapsuleTheme(v: unknown): v is CapsuleTheme {
  return typeof v === 'string' && (CAPSULE_THEMES as readonly string[]).includes(v);
}

export function parseName(raw: unknown, field: 'senderName' | 'recipientName'): string {
  if (typeof raw !== 'string') throw badRequest(`${field} is required`, field);
  if (exceedsMaxLength(raw, MAX_NAME_LENGTH)) {
    throw badRequest(`${field} must be ${MAX_NAME_LENGTH} characters or fewer`, field);
  }
  const value = sanitizePlainText(raw, { maxLength: MAX_NAME_LENGTH });
  if (!value) throw badRequest(`${field} is required`, field);
  return value;
}

function hasText(v: unknown): boolean {
  return typeof v === 'string' && v.trim().length > 0;
}

/**
 * Validates a days array against duration and the free/paid boundary.
 * - Unpaid: max 3 notes, only days 1..3, no songUrl / couponText (403 payment_required).
 * - Paid: up to `duration` notes, songUrl allowlisted to Spotify/YouTube https.
 * Server always computes unlockDate from the fixed 2027 schedule.
 */
export function parseDays(raw: unknown, duration: CapsuleDuration, isPaid: boolean): CapsuleDayStored[] {
  if (!Array.isArray(raw)) throw badRequest('days must be an array', 'days');
  if (raw.length === 0) throw badRequest('Write at least one note', 'days');
  if (raw.length > duration) throw badRequest(`A ${duration}-day capsule has at most ${duration} notes`, 'days');
  if (!isPaid && raw.length > FREE_MAX_DAYS) {
    throw paymentRequired('Unlock the full capsule to save more than 3 notes.');
  }
  const schedule = buildUnlockSchedule(duration);
  const seen = new Set<number>();
  const days: CapsuleDayStored[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw badRequest('Invalid note', 'days');
    const d = item as Record<string, unknown>;
    const day = d.day;
    if (typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > duration) {
      throw badRequest(`day must be an integer between 1 and ${duration}`, 'days');
    }
    if (seen.has(day)) throw badRequest(`Duplicate day ${day}`, 'days');
    seen.add(day);
    if (!isPaid && day > FREE_MAX_DAYS) {
      throw paymentRequired('Unlock the full capsule to write notes beyond day 3.');
    }
    if (!isPaid && (hasText(d.songUrl) || hasText(d.couponText))) {
      throw paymentRequired('Song links and date-night coupons are part of the full unlock.');
    }
    if (d.message !== undefined && typeof d.message !== 'string') throw badRequest('message must be text', 'message');
    if (d.title !== undefined && d.title !== null && typeof d.title !== 'string') {
      throw badRequest('title must be text', 'title');
    }
    if (exceedsMaxLength(d.message, MAX_NOTE_LENGTH, true)) {
      throw badRequest(`Each note must be ${MAX_NOTE_LENGTH} characters or fewer`, 'message');
    }
    if (exceedsMaxLength(d.title, MAX_TITLE_LENGTH)) {
      throw badRequest(`Titles must be ${MAX_TITLE_LENGTH} characters or fewer`, 'title');
    }
    const message = sanitizePlainText(d.message, { maxLength: MAX_NOTE_LENGTH, allowNewlines: true });
    if (!message) throw badRequest(`Day ${day} needs a message`, 'message');
    const title = sanitizePlainText(d.title ?? '', { maxLength: MAX_TITLE_LENGTH });
    const stored: CapsuleDayStored = { day, unlockDate: schedule[day - 1]!, title, message };
    if (isPaid) {
      const song = sanitizeSongUrl(d.songUrl);
      if (song === null) throw badRequest('Song links must be https Spotify or YouTube URLs', 'songUrl');
      if (song) stored.songUrl = song;
      if (d.couponText !== undefined && d.couponText !== null && typeof d.couponText !== 'string') {
        throw badRequest('couponText must be text', 'couponText');
      }
      if (exceedsMaxLength(d.couponText, MAX_COUPON_LENGTH)) {
        throw badRequest(`Coupon text must be ${MAX_COUPON_LENGTH} characters or fewer`, 'couponText');
      }
      const coupon = sanitizePlainText(d.couponText ?? '', { maxLength: MAX_COUPON_LENGTH });
      if (coupon) stored.couponText = coupon;
    }
    days.push(stored);
  }
  return days.sort((a, b) => a.day - b.day);
}

export function parseStoredDays(row: CapsuleRow): CapsuleDayStored[] {
  try {
    const parsed = JSON.parse(row.days_json) as CapsuleDayStored[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Loads a non-expired capsule row by slug (null if invalid slug, missing, or expired). */
/** Request locale: missing / null / '' → 'en'; otherwise must be en | fr | es (400). */
export function parseLocale(raw: unknown): CapsuleLocale {
  if (raw === undefined || raw === null || raw === '') return 'en';
  if (raw === 'en' || raw === 'fr' || raw === 'es') return raw;
  throw badRequest('locale must be en, fr, or es', 'locale');
}

/** Safe read of a stored locale (rows created before 0003, or anything odd, read as 'en'). */
export function normalizeLocale(raw: unknown): CapsuleLocale {
  return raw === 'fr' || raw === 'es' ? raw : 'en';
}

/** Best-effort language for pages without a capsule (404): Accept-Language fr / es, else en. */
export function localeFromAcceptLanguage(header: string | null): CapsuleLocale {
  for (const part of (header ?? '').split(',')) {
    const tag = part.trim().slice(0, 2).toLowerCase();
    if (tag === 'fr' || tag === 'es' || tag === 'en') return tag;
  }
  return 'en';
}

export async function loadCapsule(db: D1Database, slug: unknown, now = new Date()): Promise<CapsuleRow | null> {
  if (!isValidSlugParam(slug)) return null;
  const row = await db.prepare('SELECT * FROM capsules WHERE slug = ?').bind(slug).first<CapsuleRow>();
  if (!row) return null;
  if (Date.parse(row.expires_at) <= now.getTime()) return null;
  return row;
}

export async function editTokenMatches(row: CapsuleRow, token: string | null): Promise<boolean> {
  if (!token || token.length > 100) return false;
  return timingSafeEqual(await hashEditToken(token), row.edit_token_hash);
}

export function normalizeThemeForTier(theme: CapsuleTheme, isPaid: boolean, duration: CapsuleDuration): CapsuleTheme {
  return !isPaid && duration === 3 ? FREE_THEME : theme;
}

export function notFound(): Response {
  return jsonResponse({ error: 'Capsule not found' }, 404);
}

export function handleError(err: unknown): Response {
  if (err instanceof HttpError) return err.toResponse();
  console.error('capsule api error', err instanceof Error ? err.message : 'unknown');
  return jsonResponse({ error: 'Something went wrong. Please try again.' }, 500);
}

/** PUBLIC_CAPSULE_PRICE as a display string (default 9.99). */
export function displayPrice(raw: string | undefined): string {
  const v = (raw ?? '').trim();
  return /^\d{1,3}(\.\d{2})?$/.test(v) ? v : '9.99';
}
