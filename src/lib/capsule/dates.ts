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

/** Returns the fixed 2027 start ISO date (YYYY-MM-DD) for a capsule duration. */
export function getStartDateForDuration(_duration: CapsuleDuration): string {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: getStartDateForDuration');
}

/** Builds ordered YYYY-MM-DD unlock dates for day 1..duration ending on 2027-02-14. */
export function buildUnlockSchedule(_duration: CapsuleDuration): string[] {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: buildUnlockSchedule');
}

/**
 * Clamps and parses recipient timezone offset in minutes from UTC (`-720..840`),
 * returning the recipient's local calendar date as `YYYY-MM-DD`.
 * Convention matches JS `Date.prototype.getTimezoneOffset()` negated (i.e. UTC+8 => +480, UTC-5 => -300)
 * — see docs/capsule-plan.md §6 for exact sign convention and validation rules.
 */
export function parseTzOffsetMinutes(_raw: string | number | null | undefined): number {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: parseTzOffsetMinutes');
}

/** Computes recipient local YYYY-MM-DD from `now` (UTC ms) and validated `tzOffsetMinutes` (-720..840). */
export function getRecipientLocalDate(_now: Date, _tzOffsetMinutes: number): string {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: getRecipientLocalDate');
}

/** True iff `recipientLocalDate >= unlockDate` (both strict YYYY-MM-DD). */
export function isDayUnlocked(_unlockDate: string, _recipientLocalDate: string): boolean {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: isDayUnlocked');
}

/**
 * Server-side day visibility filter for recipient mode.
 * Days with `recipientLocalDate < day.unlockDate` MUST be stripped of
 * `title`, `message`, `songUrl`, and `couponText`, returning only
 * `{ day, unlockDate, locked: true }`.
 */
export function stripLockedDays(
  _days: readonly CapsuleDayStored[],
  _recipientLocalDate: string,
): CapsuleDayView[] {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: stripLockedDays');
}
