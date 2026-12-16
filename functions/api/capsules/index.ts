import { jsonResponse, type PagesHandler } from '../../_shared/types';
import {
  FREE_MAX_DAYS,
  RATE_LIMIT_PER_DAY,
  RATE_LIMIT_PER_HOUR,
  HttpError,
  badRequest,
  capsuleUrls,
  getClientIp,
  handleError,
  isCapsuleTheme,
  parseDays,
  parseLocale,
  parseName,
  paymentRequired,
  readJsonObject,
} from '../../_shared/capsule';
import { CAPSULE_EXPIRES_AT, FREE_THEME, type CapsuleTheme } from '../../../src/lib/capsule/types';
import { getStartDateForDuration, isCapsuleDuration } from '../../../src/lib/capsule/dates';
import {
  generateEditPasscode,
  generateRandomSlug,
  hashClientIp,
  hashEditToken,
} from '../../../src/lib/capsule/hashing';

/**
 * POST /api/capsules
 *
 * Creates a new Love Notes Capsule (3-, 7-, or 14-day aligned to Valentine's Day 2027).
 * - Always inserts is_paid = 0. Unpaid capsules may store at most 3 notes (days 1..3),
 *   no songUrl / couponText, and a 3-day capsule must use the free classic-cream theme.
 *   A 7/14-day capsule is a pre-checkout draft: recipients get 403 until the webhook marks it paid.
 * - Per-IP-hash rate limit: 5 per rolling hour and 15 per rolling 24 hours (429).
 * - Plaintext three-word passcode returned ONCE; DB stores only its SHA-256.
 * - expires_at = "2027-05-15T00:00:00Z".
 * - Optional `locale` (en | fr | es, default en) is stored so /c/* renders in the creator's language.
 */
export const onRequestPost: PagesHandler = async ({ request, env }) => {
  try {
    const body = await readJsonObject(request);
    const senderName = parseName(body.senderName, 'senderName');
    const recipientName = parseName(body.recipientName, 'recipientName');
    const duration = body.duration;
    if (!isCapsuleDuration(duration)) throw badRequest('duration must be 3, 7, or 14', 'duration');
    let theme: CapsuleTheme = FREE_THEME;
    if (body.theme !== undefined && body.theme !== null && body.theme !== '') {
      if (!isCapsuleTheme(body.theme)) throw badRequest('Unknown theme', 'theme');
      theme = body.theme;
    }
    if (duration === 3 && theme !== FREE_THEME) {
      throw paymentRequired('Premium themes are part of the full unlock.');
    }
    const locale = parseLocale(body.locale);
    const days = parseDays(body.days, duration, false);
    if (days.length > FREE_MAX_DAYS) throw paymentRequired('Unlock the full capsule to save more notes.');

    const now = new Date();
    const nowIso = now.toISOString();
    const ipHash = await hashClientIp(getClientIp(request));
    const hourAgo = new Date(now.getTime() - 3_600_000).toISOString();
    const dayAgo = new Date(now.getTime() - 86_400_000).toISOString();
    const counts = await env.DB.prepare(
      'SELECT SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS hour_cnt, COUNT(*) AS day_cnt FROM capsules WHERE created_ip_hash = ? AND created_at >= ?',
    )
      .bind(hourAgo, ipHash, dayAgo)
      .first<{ hour_cnt: number | null; day_cnt: number | null }>();
    if ((counts?.hour_cnt ?? 0) >= RATE_LIMIT_PER_HOUR || (counts?.day_cnt ?? 0) >= RATE_LIMIT_PER_DAY) {
      throw new HttpError(
        429,
        { error: 'Too many capsules created. Please try again later.', code: 'rate_limited' },
        { 'Retry-After': '3600' },
      );
    }

    const editToken = generateEditPasscode();
    const editTokenHash = await hashEditToken(editToken);
    const startDate = getStartDateForDuration(duration);
    const daysJson = JSON.stringify(days);

    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = generateRandomSlug();
      try {
        await env.DB.prepare(
          `INSERT INTO capsules (slug, edit_token_hash, sender_name, recipient_name, duration, start_date, theme, is_paid, creem_order_id, owner_email, pin_hash, days_json, created_ip_hash, created_at, updated_at, expires_at, locale)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, NULL, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(slug, editTokenHash, senderName, recipientName, duration, startDate, theme, daysJson, ipHash, nowIso, nowIso, CAPSULE_EXPIRES_AT, locale)
          .run();
      } catch (err) {
        if (err instanceof Error && /UNIQUE|constraint/i.test(err.message)) continue;
        throw err;
      }
      return jsonResponse(
        {
          slug,
          editToken,
          ...capsuleUrls(env, slug),
          duration,
          startDate,
          expiresAt: CAPSULE_EXPIRES_AT,
          isPaid: false,
          locale,
        },
        201,
      );
    }
    throw new HttpError(503, { error: 'Could not allocate a capsule link. Please try again.' });
  } catch (err) {
    return handleError(err);
  }
};
