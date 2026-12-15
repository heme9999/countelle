import type { CapsuleDayStored, CapsuleDayView, CapsuleDuration } from './types';

/**
 * 2027 Valentine's Day date alignment and server-side unlock stripping.
 *
 * Fixed 2027 alignment (ends on Sunday, 2027-02-14):
 * - 14-day: 2027-02-01 (Mon) .. 2027-02-14 (Sun)
 * - 7-day:  2027-02-08 (Mon) .. 2027-02-14 (Sun)
 * - 3-day:  2027-02-12 (Fri) .. 2027-02-14 (Sun)
 */

export const START_DATE_BY_DURATION: Record<CapsuleDuration, string> = {
  3: '2027-02-12',
  7: '2027-02-08',
  14: '2027-02-01',
};

export const MIN_TZ_OFFSET = -720;
export const MAX_TZ_OFFSET = 840;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isCapsuleDuration(value: unknown): value is CapsuleDuration {
  return value === 3 || value === 7 || value === 14;
}

/** Returns the fixed 2027 start ISO date (YYYY-MM-DD) for a capsule duration. */
export function getStartDateForDuration(duration: CapsuleDuration): string {
  const start = START_DATE_BY_DURATION[duration];
  if (!start) throw new RangeError(`Unsupported capsule duration: ${String(duration)}`);
  return start;
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Builds ordered YYYY-MM-DD unlock dates for day 1..duration ending on 2027-02-14. */
export function buildUnlockSchedule(duration: CapsuleDuration): string[] {
  const start = getStartDateForDuration(duration);
  return Array.from({ length: duration }, (_, i) => addDaysIso(start, i));
}

/**
 * Parses recipient timezone offset in minutes east of UTC (`-720..840`).
 * Convention: `-new Date().getTimezoneOffset()` (UTC+8 => +480, UTC-5 => -300).
 * Missing/empty input defaults to 0. Non-integer or out-of-range input throws RangeError
 * (the API maps that to HTTP 400).
 */
export function parseTzOffsetMinutes(raw: string | number | null | undefined): number {
  if (raw === null || raw === undefined || raw === '') return 0;
  const value = typeof raw === 'number' ? raw : /^-?\d{1,4}$/.test(raw.trim()) ? Number(raw.trim()) : NaN;
  if (!Number.isInteger(value) || value < MIN_TZ_OFFSET || value > MAX_TZ_OFFSET) {
    throw new RangeError('tzOffset must be an integer between -720 and 840');
  }
  return value;
}

/** Computes recipient local YYYY-MM-DD from `now` (UTC ms) and validated `tzOffsetMinutes` (-720..840). */
export function getRecipientLocalDate(now: Date, tzOffsetMinutes: number): string {
  const shifted = new Date(now.getTime() + tzOffsetMinutes * 60_000);
  return shifted.toISOString().slice(0, 10);
}

/** True iff `recipientLocalDate >= unlockDate` (both strict YYYY-MM-DD). */
export function isDayUnlocked(unlockDate: string, recipientLocalDate: string): boolean {
  if (!ISO_DATE_RE.test(unlockDate) || !ISO_DATE_RE.test(recipientLocalDate)) return false;
  return recipientLocalDate >= unlockDate;
}

/**
 * Server-side day visibility filter for recipient mode.
 * Days with `recipientLocalDate < day.unlockDate` are stripped of
 * `title`, `message`, `songUrl`, and `couponText`, returning only
 * `{ day, unlockDate, locked: true }`.
 * `includePaidFields` controls whether songUrl/couponText survive on unlocked days.
 */
export function stripLockedDays(
  days: readonly CapsuleDayStored[],
  recipientLocalDate: string,
  includePaidFields = true,
): CapsuleDayView[] {
  return days.map((d) => {
    if (!isDayUnlocked(d.unlockDate, recipientLocalDate)) {
      return { day: d.day, unlockDate: d.unlockDate, locked: true as const };
    }
    const view: CapsuleDayView = {
      day: d.day,
      unlockDate: d.unlockDate,
      title: d.title,
      message: d.message,
      locked: false as const,
    };
    if (includePaidFields) {
      if (d.songUrl) view.songUrl = d.songUrl;
      if (d.couponText) view.couponText = d.couponText;
    }
    return view;
  });
}
