import { jsonResponse, type PagesHandler } from '../../_shared/types';
import {
  HttpError,
  badRequest,
  capsuleUrls,
  editTokenMatches,
  handleError,
  isCapsuleTheme,
  loadCapsule,
  notFound,
  parseDays,
  parseName,
  parseStoredDays,
  paymentRequired,
  readJsonObject,
} from '../../_shared/capsule';
import {
  FREE_THEME,
  type CapsuleDayStored,
  type CapsuleDuration,
  type CapsuleRow,
  type CapsuleTheme,
  type GetCapsuleResponse,
  type UpdateCapsuleResponse,
} from '../../../src/lib/capsule/types';
import {
  buildUnlockSchedule,
  getRecipientLocalDate,
  getStartDateForDuration,
  isCapsuleDuration,
  parseTzOffsetMinutes,
  stripLockedDays,
} from '../../../src/lib/capsule/dates';
import { validateCustomSlug } from '../../../src/lib/capsule/escaping';
import { hashCapsulePin, isValidPin, timingSafeEqual } from '../../../src/lib/capsule/hashing';

type SlugParams = { slug: string };

function baseView(row: CapsuleRow, mode: 'recipient' | 'manage', recipientLocalDate: string) {
  const isPaid = row.is_paid === 1;
  return {
    slug: row.slug,
    senderName: row.sender_name,
    recipientName: row.recipient_name,
    duration: row.duration,
    startDate: row.start_date,
    theme: !isPaid && row.duration === 3 ? FREE_THEME : row.theme,
    isPaid,
    hasPin: row.pin_hash !== null,
    mode,
    recipientLocalDate,
    expiresAt: row.expires_at,
  };
}

/**
 * GET /api/capsules/:slug?tzOffset=<minutes>
 * Headers: optional `X-Edit-Token` (manage mode) or `X-Capsule-Pin` (recipient PIN unlock).
 *
 * - Manage mode (valid X-Edit-Token): all days, never hashes / IP / owner email. Invalid token -> 401.
 * - Recipient mode:
 *   1. Unpaid 7/14-day drafts -> 403 payment_required.
 *   2. PIN-protected -> 401 { pinRequired: true } until X-Capsule-Pin matches.
 *   3. Locked days stripped server-side to { day, unlockDate, locked: true }.
 */
export const onRequestGet: PagesHandler<SlugParams> = async ({ request, env, params }) => {
  try {
    const url = new URL(request.url);
    let tzOffset: number;
    try {
      tzOffset = parseTzOffsetMinutes(url.searchParams.get('tzOffset'));
    } catch {
      throw badRequest('tzOffset must be an integer between -720 and 840', 'tzOffset');
    }
    const now = new Date();
    const row = await loadCapsule(env.DB, params.slug, now);
    if (!row) return notFound();
    const recipientLocalDate = getRecipientLocalDate(now, tzOffset);
    const days = parseStoredDays(row);

    const token = request.headers.get('X-Edit-Token');
    if (token !== null) {
      if (!(await editTokenMatches(row, token))) {
        return jsonResponse({ error: 'Invalid edit passcode', code: 'invalid_edit_token' }, 401);
      }
      const body: GetCapsuleResponse = {
        ...baseView(row, 'manage', recipientLocalDate),
        days: days.map((d) => ({ ...d, locked: false as const })),
      };
      return jsonResponse(body);
    }

    const isPaid = row.is_paid === 1;
    if (!isPaid && row.duration !== 3) {
      return jsonResponse({ error: 'This capsule is not unlocked yet', code: 'payment_required' }, 403);
    }
    if (row.pin_hash !== null) {
      const pin = request.headers.get('X-Capsule-Pin');
      if (!pin) return jsonResponse({ pinRequired: true, error: 'PIN required' }, 401);
      const ok = isValidPin(pin) && timingSafeEqual(await hashCapsulePin(row.edit_token_hash, pin), row.pin_hash);
      if (!ok) return jsonResponse({ pinRequired: true, error: 'Incorrect PIN' }, 401);
    }
    const body: GetCapsuleResponse = {
      ...baseView(row, 'recipient', recipientLocalDate),
      days: stripLockedDays(days, recipientLocalDate, isPaid),
    };
    return jsonResponse(body);
  } catch (err) {
    return handleError(err);
  }
};

function remapDays(days: CapsuleDayStored[], duration: CapsuleDuration): CapsuleDayStored[] {
  const schedule = buildUnlockSchedule(duration);
  return days.filter((d) => d.day <= duration).map((d) => ({ ...d, unlockDate: schedule[d.day - 1]! }));
}

/**
 * PATCH /api/capsules/:slug
 * Headers: required `X-Edit-Token` (missing -> 401, wrong -> 403).
 *
 * Unpaid capsules: names, up to 3 notes (days 1..3), duration 3 (or keep current), classic theme.
 * Any paid-only change (premium theme, 7/14 upgrade, >3 notes, songUrl, couponText, customSlug, pin)
 * -> 403 { code: "payment_required" }.
 * Paid capsules: everything, including an atomic custom-slug rename (409 slug_taken on conflict).
 */
export const onRequestPatch: PagesHandler<SlugParams> = async ({ request, env, params }) => {
  try {
    const token = request.headers.get('X-Edit-Token');
    if (!token) return jsonResponse({ error: 'Edit passcode required', code: 'missing_edit_token' }, 401);
    const row = await loadCapsule(env.DB, params.slug);
    if (!row) return notFound();
    if (!(await editTokenMatches(row, token))) {
      return jsonResponse({ error: 'Invalid edit passcode', code: 'invalid_edit_token' }, 403);
    }
    const body = await readJsonObject(request);
    const isPaid = row.is_paid === 1;

    const senderName = body.senderName !== undefined ? parseName(body.senderName, 'senderName') : row.sender_name;
    const recipientName =
      body.recipientName !== undefined ? parseName(body.recipientName, 'recipientName') : row.recipient_name;

    let duration: CapsuleDuration = row.duration;
    if (body.duration !== undefined) {
      if (!isCapsuleDuration(body.duration)) throw badRequest('duration must be 3, 7, or 14', 'duration');
      if (!isPaid && body.duration !== 3 && body.duration !== row.duration) {
        throw paymentRequired('7- and 14-day capsules are part of the full unlock.');
      }
      duration = body.duration;
    }

    let theme: CapsuleTheme = row.theme;
    if (body.theme !== undefined) {
      if (!isCapsuleTheme(body.theme)) throw badRequest('Unknown theme', 'theme');
      if (!isPaid && body.theme !== FREE_THEME && body.theme !== row.theme) {
        throw paymentRequired('Premium themes are part of the full unlock.');
      }
      theme = body.theme;
    }
    if (!isPaid && duration === 3) theme = FREE_THEME;

    let newSlug = row.slug;
    if (body.customSlug !== undefined && body.customSlug !== null && body.customSlug !== '') {
      if (!isPaid) throw paymentRequired('Custom links are part of the full unlock.');
      const result = validateCustomSlug(body.customSlug);
      if (!result.ok || !result.slug) throw badRequest(result.error ?? 'Invalid custom link', 'customSlug');
      newSlug = result.slug;
    }

    let pinHash = row.pin_hash;
    if (body.pin !== undefined) {
      if (body.pin === null || body.pin === '') {
        pinHash = null;
      } else {
        if (!isPaid) throw paymentRequired('PIN protection is part of the full unlock.');
        if (!isValidPin(body.pin)) throw badRequest('PIN must be exactly 4 digits', 'pin');
        pinHash = await hashCapsulePin(row.edit_token_hash, body.pin);
      }
    }

    const days =
      body.days !== undefined ? parseDays(body.days, duration, isPaid) : remapDays(parseStoredDays(row), duration);
    const startDate = getStartDateForDuration(duration);
    const updatedAt = new Date().toISOString();

    let changes = 0;
    try {
      const result = await env.DB.prepare(
        `UPDATE capsules SET slug = ?, sender_name = ?, recipient_name = ?, duration = ?, start_date = ?, theme = ?, pin_hash = ?, days_json = ?, updated_at = ?
         WHERE slug = ? AND edit_token_hash = ? AND is_paid = ?`,
      )
        .bind(newSlug, senderName, recipientName, duration, startDate, theme, pinHash, JSON.stringify(days), updatedAt, row.slug, row.edit_token_hash, row.is_paid)
        .run();
      changes = result.meta?.changes ?? 0;
    } catch (err) {
      if (err instanceof Error && /UNIQUE|constraint/i.test(err.message)) {
        throw new HttpError(409, { error: 'That custom link is already taken.', code: 'slug_taken' });
      }
      throw err;
    }
    if (changes === 0) {
      throw new HttpError(409, { error: 'This capsule changed while you were editing. Please reload.', code: 'conflict' });
    }
    const response: UpdateCapsuleResponse = {
      slug: newSlug,
      ...capsuleUrls(env, newSlug),
      senderName,
      recipientName,
      duration,
      startDate,
      theme,
      isPaid,
      hasPin: pinHash !== null,
      updatedAt,
      days,
    };
    return jsonResponse(response);
  } catch (err) {
    return handleError(err);
  }
};
