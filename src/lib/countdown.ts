import { LOCALE_COPY, type Locale } from './i18n';

export interface PlainDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface CountdownSnapshot {
  target: PlainDateParts;
  calendarDays: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
  wholeWeeks: number;
  remainingDaysAfterWeeks: number;
  decimalWeeks: string;
}

export interface HolidayYearRow {
  year: number;
  isoDate: string;
  weekday: string;
  formattedDate: string;
  note: string;
}

export interface SimpleHolidayRef {
  isoDate: string;
  name: string;
  href?: string;
}

interface TemporalLikeZonedDateTime {
  until(
    other: unknown,
    options: { largestUnit: 'day'; smallestUnit: 'second' },
  ): {
    sign: number;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  };
}

interface TemporalLikeGlobal {
  Instant?: {
    fromEpochMilliseconds(epochMilliseconds: number): {
      toZonedDateTimeISO(timeZone: string): TemporalLikeZonedDateTime;
    };
  };
  PlainDate: {
    from(item: { year: number; month: number; day: number }): {
      toZonedDateTime(opts: { timeZone: string; plainTime: string }): unknown;
    };
  };
}

export const DEFAULT_BUILD_TIMEZONE = 'America/New_York';

/**
 * Returns a local midnight Date matching the calendar date in `timeZone`
 * (default America/New_York) so static build snapshots stay deterministic
 * regardless of the build server's system time zone.
 */
export function getBuildReferenceDate(
  timeZone: string = DEFAULT_BUILD_TIMEZONE,
  now: Date = new Date(),
): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function getLocalPlainDate(now: Date = new Date()): PlainDateParts {
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

export function comparePlainDates(a: PlainDateParts, b: PlainDateParts): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export function calendarDaysBetween(from: PlainDateParts, to: PlainDateParts): number {
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

/**
 * Resolves the next occurrence of a fixed annual calendar date (month/day)
 * on or after today's local date.
 */
export function resolveRollingDate(month: number, day: number, now: Date = new Date()): PlainDateParts {
  const today = getLocalPlainDate(now);
  const candidate: PlainDateParts = { year: today.year, month, day };
  if (comparePlainDates(today, candidate) <= 0) {
    return candidate;
  }
  return { year: today.year + 1, month, day };
}

/**
 * Valentine's Day target: Feb 14, 2027 while today <= 2027-02-14,
 * then automatically rolls to the next Feb 14 (2028-02-14, etc.).
 */
export function resolveValentinesTarget(now: Date = new Date()): PlainDateParts {
  const today = getLocalPlainDate(now);
  const initialTarget: PlainDateParts = { year: 2027, month: 2, day: 14 };
  if (comparePlainDates(today, initialTarget) <= 0) {
    return initialTarget;
  }
  return resolveRollingDate(2, 14, now);
}

/**
 * Next New Year midnight (January 1, 00:00:00 in the visitor's local time zone) strictly after `now`.
 * Any local moment in year Y counts down to January 1 of Y+1; at 00:00:00 on January 1 the moment has
 * arrived, so the target rolls straight to the following January 1.
 */
export function resolveNewYearMidnightTarget(now: Date = new Date()): PlainDateParts {
  return { year: now.getFullYear() + 1, month: 1, day: 1 };
}

export type FeaturedHolidayKey = 'christmas' | 'newYear' | 'valentines';

/**
 * Picks whichever featured home-page countdown (next Christmas Day, next New Year's Day or
 * next Valentine's Day — the holidays featured in the home page card list) comes first on or
 * after today's local date. Each holiday stays featured through its own day and rolls over at
 * the following local midnight: Christmas through Dec 25, New Year's Day from Dec 26 through
 * Jan 1, then Valentine's Day from Jan 2 through Feb 14, then the next Christmas.
 */
export function resolveFeaturedHoliday(
  now: Date = new Date(),
): { key: FeaturedHolidayKey; target: PlainDateParts } {
  const candidates: { key: FeaturedHolidayKey; target: PlainDateParts }[] = [
    { key: 'christmas', target: resolveRollingDate(12, 25, now) },
    { key: 'newYear', target: resolveRollingDate(1, 1, now) },
    { key: 'valentines', target: resolveValentinesTarget(now) },
  ];
  return candidates.reduce((best, c) => (comparePlainDates(c.target, best.target) < 0 ? c : best));
}

/** Countdown-card accent for a featured holiday (New Year's Day uses the neutral holiday accent). */
export function featuredCardTheme(key: FeaturedHolidayKey): 'christmas' | 'valentines' | 'holidays' {
  return key === 'newYear' ? 'holidays' : key;
}

/**
 * Resolves the next upcoming holiday from a sorted 2027 holiday list (through 2027-12-31),
 * dynamically rolling to the next January 1 once all 2027 dates have passed.
 */
export function resolveNextHoliday2027(
  holidays: readonly SimpleHolidayRef[],
  now: Date = new Date(),
): { name: string; target: PlainDateParts; href?: string } {
  const today = getLocalPlainDate(now);
  for (const h of holidays) {
    const [yStr, mStr, dStr] = h.isoDate.split('-');
    const target: PlainDateParts = {
      year: Number(yStr),
      month: Number(mStr),
      day: Number(dStr),
    };
    if (comparePlainDates(today, target) <= 0) {
      return { name: h.name, target, href: h.href };
    }
  }
  const nextNewYear = resolveRollingDate(1, 1, now);
  return {
    name: `New Year's Day ${nextNewYear.year}`,
    target: nextNewYear,
  };
}

/**
 * Computes a live countdown snapshot to target 00:00:00 local time.
 * Uses native Temporal when available, with a DST-safe calendar fallback.
 */
export function computeCountdown(target: PlainDateParts, now: Date = new Date()): CountdownSnapshot {
  const today = getLocalPlainDate(now);
  const calendarDays = Math.max(0, calendarDaysBetween(today, target));
  const isToday = calendarDays === 0;
  const wholeWeeks = Math.floor(calendarDays / 7);
  const remainingDaysAfterWeeks = calendarDays % 7;
  const decimalWeeks = (calendarDays / 7).toFixed(1);

  if (isToday) {
    return {
      target,
      calendarDays: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isToday: true,
      wholeWeeks: 0,
      remainingDaysAfterWeeks: 0,
      decimalWeeks: '0.0',
    };
  }

  const maybeTemporal = (globalThis as { Temporal?: TemporalLikeGlobal }).Temporal;
  if (
    maybeTemporal &&
    typeof maybeTemporal.Instant?.fromEpochMilliseconds === 'function' &&
    typeof maybeTemporal.PlainDate?.from === 'function'
  ) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const zNow = maybeTemporal.Instant.fromEpochMilliseconds(now.getTime()).toZonedDateTimeISO(tz);
      const zTarget = maybeTemporal.PlainDate.from(target).toZonedDateTime({
        timeZone: tz,
        plainTime: '00:00:00',
      });
      const dur = zNow.until(zTarget, { largestUnit: 'day', smallestUnit: 'second' });
      if (dur.sign >= 0) {
        return {
          target,
          calendarDays,
          days: dur.days,
          hours: dur.hours,
          minutes: dur.minutes,
          seconds: dur.seconds,
          isToday: false,
          wholeWeeks,
          remainingDaysAfterWeeks,
          decimalWeeks,
        };
      }
    } catch {
      // Fall through to local calendar/wall-clock calculation
    }
  }

  const isExactMidnight =
    now.getHours() === 0 &&
    now.getMinutes() === 0 &&
    now.getSeconds() === 0 &&
    now.getMilliseconds() === 0;
  if (isExactMidnight) {
    return {
      target,
      calendarDays,
      days: calendarDays,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isToday: false,
      wholeWeeks,
      remainingDaysAfterWeeks,
      decimalWeeks,
    };
  }

  const targetMidnight = new Date(target.year, target.month - 1, target.day, 0, 0, 0, 0);
  const diffMs = Math.max(0, targetMidnight.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const totalHours = Math.floor(totalMinutes / 60);
  const hours = totalHours % 24;

  // Use calendarDays minus 1 when current local time is after midnight, ensuring
  // DST transitions don't shift the remaining day count by +/- 1.
  const days = Math.max(0, calendarDays - 1);

  return {
    target,
    calendarDays,
    days,
    hours,
    minutes,
    seconds,
    isToday: false,
    wholeWeeks,
    remainingDaysAfterWeeks,
    decimalWeeks,
  };
}

export function formatPlainDate(target: PlainDateParts, locale: Locale): string {
  const intlLocale = LOCALE_COPY[locale].intlLocale;
  const utcDate = new Date(Date.UTC(target.year, target.month - 1, target.day, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat(intlLocale, { weekday: 'long', timeZone: 'UTC' }).format(utcDate);
  const datePart = new Intl.DateTimeFormat(intlLocale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate);

  if (locale === 'en') {
    return `${weekday}, ${datePart}`;
  }
  // French writes the first day of a month as an ordinal: « vendredi 1er janvier 2027 ».
  if (locale === 'fr' && target.day === 1) {
    return `${weekday} ${datePart.replace(/^1(?=\s)/, '1er')}`;
  }
  return `${weekday} ${datePart}`;
}

export function getWeekdayName(target: PlainDateParts, locale: Locale): string {
  const intlLocale = LOCALE_COPY[locale].intlLocale;
  const utcDate = new Date(Date.UTC(target.year, target.month - 1, target.day, 12, 0, 0));
  return new Intl.DateTimeFormat(intlLocale, { weekday: 'long', timeZone: 'UTC' }).format(utcDate);
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function buildHolidayYearNote(
  year: number,
  month: number,
  day: number,
  utcWeekdayIndex: number,
  locale: Locale,
): string {
  const leap = isLeapYear(year);
  const isSat = utcWeekdayIndex === 6;
  const isSun = utcWeekdayIndex === 0;
  const isChristmas = month === 12 && day === 25;
  const isNewYear = month === 1 && day === 1;

  if (locale === 'fr') {
    if (isSat || isSun) {
      return leap ? 'Week-end · Année bissextile' : 'Week-end';
    }
    return leap ? 'Année bissextile' : 'Jour de semaine';
  }
  if (locale === 'es') {
    if (isSat || isSun) {
      return leap ? 'Fin de semana · Año bisiesto' : 'Fin de semana';
    }
    return leap ? 'Año bisiesto' : 'Día entre semana';
  }

  if (isSat) {
    const base = isChristmas
      ? 'Weekend · US federal observed Fri, Dec 24'
      : isNewYear
        ? 'Weekend · US federal observed Fri, Dec 31 (prior year)'
        : 'Weekend';
    return leap ? `${base} · Leap year` : base;
  }
  if (isSun) {
    const base = isChristmas
      ? 'Weekend · US federal observed Mon, Dec 26'
      : isNewYear
        ? 'Weekend · US federal observed Mon, Jan 2'
        : 'Weekend';
    return leap ? `${base} · Leap year` : base;
  }
  return leap ? 'Leap year' : 'Weekday';
}

export function getUpcomingFixedHolidayYears(
  month: number,
  day: number,
  count: number,
  locale: Locale,
  now: Date = new Date(),
): HolidayYearRow[] {
  const startYear = resolveRollingDate(month, day, now).year;
  const intlLocale = LOCALE_COPY[locale].intlLocale;
  const rows: HolidayYearRow[] = [];

  for (let i = 0; i < count; i++) {
    const year = startYear + i;
    const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const weekday = new Intl.DateTimeFormat(intlLocale, { weekday: 'long', timeZone: 'UTC' }).format(utcDate);
    const formattedDate = new Intl.DateTimeFormat(intlLocale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(utcDate);
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const note = buildHolidayYearNote(year, month, day, utcDate.getUTCDay(), locale);
    rows.push({
      year,
      isoDate: `${year}-${mm}-${dd}`,
      weekday,
      formattedDate,
      note,
    });
  }

  return rows;
}

/**
 * Anonymous Gregorian algorithm for Western Easter Sunday (month 3 or 4).
 */
export function computeGregorianEaster(year: number): PlainDateParts {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { year, month, day };
}

export function resolveEasterTarget(now: Date = new Date()): PlainDateParts {
  const today = getLocalPlainDate(now);
  const candidate = computeGregorianEaster(today.year);
  if (comparePlainDates(today, candidate) <= 0) {
    return candidate;
  }
  return computeGregorianEaster(today.year + 1);
}

/**
 * Computes the nth occurrence (1-indexed) of a weekday (0=Sun..6=Sat) in a month.
 */
export function computeNthWeekdayOfMonth(
  year: number,
  month: number,
  utcWeekday: number,
  nth: number,
): PlainDateParts {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1, 12, 0, 0)).getUTCDay();
  const offset = (utcWeekday - firstWeekday + 7) % 7;
  const day = 1 + offset + 7 * (nth - 1);
  return { year, month, day };
}

export function resolveNthWeekdayTarget(
  month: number,
  utcWeekday: number,
  nth: number,
  now: Date = new Date(),
): PlainDateParts {
  const today = getLocalPlainDate(now);
  const candidate = computeNthWeekdayOfMonth(today.year, month, utcWeekday, nth);
  if (comparePlainDates(today, candidate) <= 0) {
    return candidate;
  }
  return computeNthWeekdayOfMonth(today.year + 1, month, utcWeekday, nth);
}

export function getUpcomingMovableHolidayYears(
  resolverForYear: (year: number) => PlainDateParts,
  firstTargetYear: number,
  count: number,
  locale: Locale,
  noteFn?: (year: number, parts: PlainDateParts) => string,
): HolidayYearRow[] {
  const intlLocale = LOCALE_COPY[locale].intlLocale;
  const rows: HolidayYearRow[] = [];

  for (let i = 0; i < count; i++) {
    const year = firstTargetYear + i;
    const parts = resolverForYear(year);
    const utcDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0));
    const weekday = new Intl.DateTimeFormat(intlLocale, { weekday: 'long', timeZone: 'UTC' }).format(utcDate);
    const formattedDate = new Intl.DateTimeFormat(intlLocale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(utcDate);
    const mm = String(parts.month).padStart(2, '0');
    const dd = String(parts.day).padStart(2, '0');
    const note = noteFn ? noteFn(year, parts) : isLeapYear(year) ? 'Leap year' : 'Standard year';
    rows.push({
      year,
      isoDate: `${year}-${mm}-${dd}`,
      weekday,
      formattedDate,
      note,
    });
  }

  return rows;
}

/**
 * Computes the last occurrence of a weekday (0=Sun..6=Sat) in a month,
 * e.g. Memorial Day = last Monday in May.
 */
export function computeLastWeekdayOfMonth(
  year: number,
  month: number,
  utcWeekday: number,
): PlainDateParts {
  const daysInMonth = new Date(Date.UTC(year, month, 0, 12, 0, 0)).getUTCDate();
  const lastWeekday = new Date(Date.UTC(year, month - 1, daysInMonth, 12, 0, 0)).getUTCDay();
  const offset = (lastWeekday - utcWeekday + 7) % 7;
  return { year, month, day: daysInMonth - offset };
}

export type HolidayRule =
  | { kind: 'fixed'; month: number; day: number }
  | { kind: 'nth'; month: number; weekday: number; nth: number }
  | { kind: 'last'; month: number; weekday: number };

export interface RuleHoliday {
  rule: HolidayRule;
  /** True for statutory US federal holidays under 5 U.S.C. § 6103. */
  federal: boolean;
  /** Optional custom status note for the upcoming-years table. */
  describe?: (parts: PlainDateParts) => string;
}

export type RuleHolidayKey =
  | 'mlk-day'
  | 'presidents-day'
  | 'st-patricks-day'
  | 'memorial-day'
  | 'juneteenth'
  | 'independence-day'
  | 'labor-day'
  | 'halloween'
  | 'fathers-day'
  | 'columbus-day'
  | 'veterans-day'
  | 'new-years-eve';

export const RULE_HOLIDAYS: Record<RuleHolidayKey, RuleHoliday> = {
  'mlk-day': { rule: { kind: 'nth', month: 1, weekday: 1, nth: 3 }, federal: true },
  'presidents-day': { rule: { kind: 'nth', month: 2, weekday: 1, nth: 3 }, federal: true },
  'st-patricks-day': { rule: { kind: 'fixed', month: 3, day: 17 }, federal: false },
  'memorial-day': { rule: { kind: 'last', month: 5, weekday: 1 }, federal: true },
  juneteenth: { rule: { kind: 'fixed', month: 6, day: 19 }, federal: true },
  'independence-day': { rule: { kind: 'fixed', month: 7, day: 4 }, federal: true },
  'labor-day': { rule: { kind: 'nth', month: 9, weekday: 1, nth: 1 }, federal: true },
  halloween: { rule: { kind: 'fixed', month: 10, day: 31 }, federal: false },
  'fathers-day': { rule: { kind: 'nth', month: 6, weekday: 0, nth: 3 }, federal: false },
  'columbus-day': { rule: { kind: 'nth', month: 10, weekday: 1, nth: 2 }, federal: true },
  'veterans-day': { rule: { kind: 'fixed', month: 11, day: 11 }, federal: true },
  'new-years-eve': {
    rule: { kind: 'fixed', month: 12, day: 31 },
    federal: false,
    // Dec 31 becomes the federal observed New Year's Day when the next Jan 1 is a Saturday.
    describe: (parts) => {
      const nextJan1 = new Date(Date.UTC(parts.year + 1, 0, 1, 12, 0, 0)).getUTCDay();
      if (nextJan1 === 6) return `Federal observed New Year's Day ${parts.year + 1}`;
      const weekday = new Date(Date.UTC(parts.year, 11, 31, 12, 0, 0)).getUTCDay();
      return weekday === 0 || weekday === 6 ? 'Weekend · not a federal holiday' : 'Weekday · not a federal holiday';
    },
  },
};

export function isRuleHolidayKey(value: string): value is RuleHolidayKey {
  return Object.prototype.hasOwnProperty.call(RULE_HOLIDAYS, value);
}

export function computeHolidayRuleDate(rule: HolidayRule, year: number): PlainDateParts {
  if (rule.kind === 'fixed') return { year, month: rule.month, day: rule.day };
  if (rule.kind === 'nth') return computeNthWeekdayOfMonth(year, rule.month, rule.weekday, rule.nth);
  return computeLastWeekdayOfMonth(year, rule.month, rule.weekday);
}

export function resolveHolidayRuleTarget(rule: HolidayRule, now: Date = new Date()): PlainDateParts {
  const today = getLocalPlainDate(now);
  const candidate = computeHolidayRuleDate(rule, today.year);
  if (comparePlainDates(today, candidate) <= 0) {
    return candidate;
  }
  return computeHolidayRuleDate(rule, today.year + 1);
}

/**
 * Snapshot for the compact "Countdown to Midnight" (January 1, 00:00:00 local) on /new-years-eve/.
 * Only NewYearMidnightCountdown.astro uses this; the shared Countdown.astro is unchanged.
 *
 * The main /new-years-eve/ tile (Countdown.astro, mode 'new-years-eve') shows Days as calendar days
 * to December 31 plus the exact h/m/s remainder. To keep the two targets visibly exactly one day apart,
 * Days here is derived from that very same snapshot: main Days + 1, with identical h/m/s. On
 * December 31 itself (main tile in its "today" state) Days is the exact remainder to midnight (0).
 */
export function computeNewYearMidnightCountdown(now: Date = new Date()): CountdownSnapshot {
  const target = resolveNewYearMidnightTarget(now);
  const exact = computeCountdown(target, now);
  const eve = computeCountdown(resolveHolidayRuleTarget(RULE_HOLIDAYS['new-years-eve'].rule, now), now);
  if (eve.isToday) return exact;
  return { ...exact, days: eve.calendarDays + 1 };
}

/**
 * Federal in-lieu-of rule (5 U.S.C. § 6103(b) and Executive Order 11582):
 * a Saturday holiday is observed the preceding Friday, a Sunday holiday the following Monday.
 */
export function computeFederalObservedDate(parts: PlainDateParts): PlainDateParts {
  const utc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0));
  const weekday = utc.getUTCDay();
  const shift = weekday === 6 ? -1 : weekday === 0 ? 1 : 0;
  if (shift === 0) return parts;
  const shifted = new Date(utc.getTime() + shift * 86_400_000);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate() };
}

function describeRuleHolidayYear(holiday: RuleHoliday, parts: PlainDateParts): string {
  if (holiday.describe) return holiday.describe(parts);
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0)).getUTCDay();
  if (!holiday.federal) {
    return weekday === 0 || weekday === 6 ? 'Weekend · not a federal holiday' : 'Weekday · not a federal holiday';
  }
  const observed = computeFederalObservedDate(parts);
  if (observed === parts) return 'Federal holiday · no weekend shift';
  const label = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(observed.year, observed.month - 1, observed.day, 12, 0, 0)));
  return `Weekend · federal observed ${label}`;
}

export function getUpcomingRuleHolidayYears(
  key: RuleHolidayKey,
  firstTargetYear: number,
  count: number,
  locale: Locale,
): HolidayYearRow[] {
  const holiday = RULE_HOLIDAYS[key];
  return getUpcomingMovableHolidayYears(
    (y) => computeHolidayRuleDate(holiday.rule, y),
    firstTargetYear,
    count,
    locale,
    (_year, parts) => describeRuleHolidayYear(holiday, parts),
  );
}
