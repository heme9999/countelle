import { afterEach, describe, expect, it } from 'vitest';
import {
  computeCountdown,
  featuredCardTheme,
  formatPlainDate,
  getBuildReferenceDate,
  resolveFeaturedHoliday,
} from '../src/lib/countdown';
import { LOCALE_COPY } from '../src/lib/i18n';

// The home "Next holiday" resolver works on the visitor's local wall clock, so every case is
// replayed with the process time zone switched to zones on both sides of UTC.
const ZONES = ['America/Los_Angeles', 'America/New_York', 'UTC', 'Europe/Paris', 'Pacific/Auckland'];
// The project has no @types/node (see node-shims.d.ts); only process.env is needed here.
declare const process: { env: Record<string, string | undefined> };
const originalTz = process.env.TZ;

afterEach(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

type Case = {
  label: string;
  at: [number, number, number, number, number, number];
  key: 'christmas' | 'newYear' | 'valentines';
  target: { year: number; month: number; day: number };
  days: number;
};

const CASES: Case[] = [
  { label: '2026-12-25 12:00', at: [2026, 12, 25, 12, 0, 0], key: 'christmas', target: { year: 2026, month: 12, day: 25 }, days: 0 },
  { label: '2026-12-26 00:00:00', at: [2026, 12, 26, 0, 0, 0], key: 'newYear', target: { year: 2027, month: 1, day: 1 }, days: 6 },
  { label: '2026-12-31 23:59:59', at: [2026, 12, 31, 23, 59, 59], key: 'newYear', target: { year: 2027, month: 1, day: 1 }, days: 1 },
  { label: '2027-01-01 00:00:01', at: [2027, 1, 1, 0, 0, 1], key: 'newYear', target: { year: 2027, month: 1, day: 1 }, days: 0 },
  { label: '2027-01-02 00:00:00', at: [2027, 1, 2, 0, 0, 0], key: 'valentines', target: { year: 2027, month: 2, day: 14 }, days: 43 },
  { label: '2027-01-02 15:30', at: [2027, 1, 2, 15, 30, 0], key: 'valentines', target: { year: 2027, month: 2, day: 14 }, days: 43 },
  { label: '2027-02-15 00:00', at: [2027, 2, 15, 0, 0, 0], key: 'christmas', target: { year: 2027, month: 12, day: 25 }, days: 313 },
  { label: '2027-12-26 00:00', at: [2027, 12, 26, 0, 0, 0], key: 'newYear', target: { year: 2028, month: 1, day: 1 }, days: 6 },
];

describe('home next-holiday resolver across the 2026 → 2027 rollover', () => {
  for (const tz of ZONES) {
    for (const c of CASES) {
      it(`${c.label} local in ${tz} → ${c.key} ${c.target.year}-${c.target.month}-${c.target.day}`, () => {
        process.env.TZ = tz;
        const [y, mo, d, h, mi, s] = c.at;
        const now = new Date(y, mo - 1, d, h, mi, s);
        expect(now.getDate()).toBe(d); // the zone really is applied to local getters
        const featured = resolveFeaturedHoliday(now);
        expect(featured).toEqual({ key: c.key, target: c.target });
        const snap = computeCountdown(featured.target, now);
        expect(snap.calendarDays).toBe(c.days);
        expect(snap.isToday).toBe(c.days === 0);
      });
    }
  }

  it('build-time snapshot (America/New_York) features New Year’s Day for a Dec 26 build in any server zone', () => {
    for (const tz of ZONES) {
      process.env.TZ = tz;
      // 2026-12-26 06:00 UTC = 01:00 in New York, the daily cron rebuild window.
      const buildNow = getBuildReferenceDate('America/New_York', new Date(Date.UTC(2026, 11, 26, 6, 0, 0)));
      const featured = resolveFeaturedHoliday(buildNow);
      expect(featured.key).toBe('newYear');
      expect(formatPlainDate(featured.target, 'en')).toBe('Friday, January 1, 2027');
      expect(computeCountdown(featured.target, buildNow).calendarDays).toBe(6);
    }
  });

  it('localizes the featured name, badge and dynamic note for New Year’s Day and Valentine’s Day', () => {
    const ny = { year: 2027, month: 1, day: 1 };
    const vd = { year: 2027, month: 2, day: 14 };
    expect(LOCALE_COPY.en.featured.note(LOCALE_COPY.en.featured.newYear.inline, formatPlainDate(ny, 'en'))).toBe(
      "Right now that holiday is New Year's Day, Friday, January 1, 2027.",
    );
    expect(LOCALE_COPY.fr.featured.note(LOCALE_COPY.fr.featured.newYear.inline, formatPlainDate(ny, 'fr'))).toBe(
      'Pour l’instant, cette fête est le Jour de l’An, le vendredi 1er janvier 2027.',
    );
    expect(LOCALE_COPY.es.featured.note(LOCALE_COPY.es.featured.newYear.inline, formatPlainDate(ny, 'es'))).toBe(
      'Por ahora, esa fecha destacada es Año Nuevo, el viernes 1 de enero de 2027.',
    );
    expect(LOCALE_COPY.en.featured.note(LOCALE_COPY.en.featured.valentines.inline, formatPlainDate(vd, 'en'))).toBe(
      "Right now that holiday is Valentine's Day, Sunday, February 14, 2027.",
    );
    expect(LOCALE_COPY.fr.featured.newYear.badge).toBe('Jour de l’An');
    // Only day 1 takes the French ordinal; other days and other locales are unchanged.
    expect(formatPlainDate(ny, 'fr')).toBe('vendredi 1er janvier 2027');
    expect(formatPlainDate({ year: 2027, month: 5, day: 1 }, 'fr')).toBe('samedi 1er mai 2027');
    expect(formatPlainDate(vd, 'fr')).toBe('dimanche 14 février 2027');
    expect(formatPlainDate({ year: 2027, month: 1, day: 11 }, 'fr')).toBe('lundi 11 janvier 2027');
    expect(formatPlainDate({ year: 2027, month: 1, day: 21 }, 'fr')).toBe('jeudi 21 janvier 2027');
    expect(LOCALE_COPY.es.featured.newYear.badge).toBe('Año Nuevo');
    expect(featuredCardTheme('newYear')).toBe('holidays');
    expect(featuredCardTheme('christmas')).toBe('christmas');
    expect(featuredCardTheme('valentines')).toBe('valentines');
  });
});
