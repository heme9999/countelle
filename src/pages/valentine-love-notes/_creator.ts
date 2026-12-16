/**
 * Pure helpers for the /valentine-love-notes/ creator script (the leading underscore keeps Astro from routing it).
 * Everything works on the visitor's LOCAL calendar date, because notes unlock by local date too.
 */
export type Duration = 3 | 7 | 14;

/** First note of each capsule length; every capsule ends on Sunday, February 14, 2027. */
export const START: Record<Duration, string> = { 3: '2027-02-12', 7: '2027-02-08', 14: '2027-02-01' };
export const VALENTINE = '2027-02-14';
export const DURATIONS: Duration[] = [3, 7, 14];

/** The visitor's local calendar date as YYYY-MM-DD. */
export function localIso(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

/** Whole local calendar days from today until Valentine's Day 2027 (0 on the day, negative afterwards). */
export function daysUntilValentine(now: Date): number {
  return dayNumber(VALENTINE) - dayNumber(localIso(now));
}

export interface CountdownCopy {
  many: string;
  one: string;
  today: string;
  passed: string;
  tail: string;
}

const EN_COUNTDOWN: CountdownCopy = {
  many: "{n} days until Valentine's Day{tail}",
  one: "1 day until Valentine's Day{tail}",
  today: "Today is Valentine's Day — every 2027 capsule has already started.",
  passed: "Valentine's Day 2027 has passed — every 2027 capsule has already started.",
  tail: ' — start by Feb 1 for 14-day, Feb 8 for 7-day, or Feb 12 for 3-day.',
};

/** The countdown line in any language (`copy` comes from CAPSULE_CREATOR_UI[locale].rt.countdown). */
export function countdownLine(now: Date, copy: CountdownCopy): string {
  const n = daysUntilValentine(now);
  if (n > 1) return copy.many.replace('{n}', String(n)).replace('{tail}', copy.tail);
  if (n === 1) return copy.one.replace('{tail}', copy.tail);
  if (n === 0) return copy.today;
  return copy.passed;
}

/** The plain countdown line shown under the hero subtitle. */
export function countdownText(now: Date): string {
  return countdownLine(now, EN_COUNTDOWN);
}

/** True once the local date is after this length's first note day (starting on the start day itself is fine). */
export function isPastStart(d: Duration, now: Date): boolean {
  return localIso(now) > START[d];
}

/**
 * The duration to select when `requested` may be past its start date: the requested one if still open,
 * otherwise the longest shorter length that is still open, otherwise any open length, otherwise null.
 */
export function pickDuration(requested: Duration, now: Date): Duration | null {
  if (!isPastStart(requested, now)) return requested;
  const open = DURATIONS.filter((d) => !isPastStart(d, now));
  const shorter = open.filter((d) => d < requested);
  return shorter.length ? shorter[shorter.length - 1]! : (open[0] ?? null);
}

/** Auto-Fill asks before overwriting when any note title or body already has text. */
export function notesHaveContent(notes: Iterable<{ title?: string; message?: string }>): boolean {
  for (const n of notes) if ((n.title ?? '').trim() || (n.message ?? '').trim()) return true;
  return false;
}

export const REPLACE_CONFIRM = 'Replace your existing notes with this preset?';

/** Returns true when Auto-Fill may proceed: no existing content, or the visitor confirmed the replacement. */
export function shouldApplyPreset(
  notes: Iterable<{ title?: string; message?: string }>,
  confirmFn: (msg: string) => boolean,
  message: string = REPLACE_CONFIRM,
): boolean {
  return !notesHaveContent(notes) || confirmFn(message);
}
