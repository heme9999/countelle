import { describe, expect, it } from 'vitest';
import { LLMS_SECTIONS } from '../src/data/llmsDirectory';
import { SITEMAP_LASTMOD } from '../src/data/sitemapLastmod';
import {
  computeCountdown,
  computeFederalObservedDate,
  computeGregorianEaster,
  computeHolidayRuleDate,
  computeLastWeekdayOfMonth,
  computeNthWeekdayOfMonth,
  getUpcomingRuleHolidayYears,
  resolveHolidayRuleTarget,
  RULE_HOLIDAYS,
  formatPlainDate,
  getBuildReferenceDate,
  getUpcomingFixedHolidayYears,
  getWeekdayName,
  resolveEasterTarget,
  resolveFeaturedHoliday,
  resolveNextHoliday2027,
  resolveNthWeekdayTarget,
  resolveRollingDate,
  resolveValentinesTarget,
} from '../src/lib/countdown';
import { HOLIDAYS_2027 } from '../src/data/holidays2027';
import { HOLIDAYS_2028, getWeekendObservedShifts } from '../src/data/holidays2028';
import {
  ABOUT_ROUTE,
  CONTACT_ROUTE,
  DISCLAIMER_ROUTE,
  AUTHORS_ROUTE,
  METHODOLOGY_ROUTE,
  FAQ_ROUTE,
  EASTER_ROUTE,
  FEDERAL_OBSERVED_ROUTE,
  HOLIDAYS_2027_ROUTE,
  FEDERAL_HOLIDAYS_2027_ROUTE,
  US_LONG_WEEKENDS_2027_ROUTE,
  HOW_COUNTDOWNS_WORK_ROUTE,
  LOCALE_COPY,
  FATHERS_DAY_ROUTE,
  COLUMBUS_DAY_ROUTE,
  VETERANS_DAY_ROUTE,
  NEW_YEARS_EVE_ROUTE,
  HOLIDAYS_2028_ROUTE,
  BANKS_OPEN_ROUTE,
  MAIL_DELIVERY_ROUTE,
  FR_HOLIDAYS_2027_ROUTE,
  FR_PONTS_2027_ROUTE,
  FR_PRIVACY_ROUTE,
  ES_PRIVACY_ROUTE,
  GUIDES_ROUTE,
  CLOSURES_2027_ROUTE,
  FIXED_VS_FLOATING_ROUTE,
  FEDERAL_VS_STATE_ROUTE,
  ES_HOLIDAYS_2027_ROUTE,
  ES_PUENTES_2027_ROUTE,

  MLK_DAY_ROUTE,
  PRESIDENTS_DAY_ROUTE,
  ST_PATRICKS_DAY_ROUTE,
  MEMORIAL_DAY_ROUTE,
  JUNETEENTH_ROUTE,
  INDEPENDENCE_DAY_ROUTE,
  LABOR_DAY_ROUTE,
  HALLOWEEN_ROUTE,

  MOTHERS_DAY_ROUTE,
  PRIVACY_ROUTE,
  SITE_ORIGIN,
  SITEMAP_PATHS,
  TERMS_ROUTE,
  THANKSGIVING_ROUTE,
  TRILINGUAL_ROUTES,
  getHreflangLinks,
} from '../src/lib/i18n';
import { PUBLISHER_ORGANIZATION, buildHolidayItemListSchema } from '../src/lib/schema';

describe('countdown date logic', () => {
  it('computes 70 calendar days (10 weeks) from 2026-12-06 to Valentine’s Day 2027-02-14', () => {
    const dec6Midnight = new Date(2026, 11, 6, 0, 0, 0, 0);
    const target = resolveValentinesTarget(dec6Midnight);
    expect(target).toEqual({ year: 2027, month: 2, day: 14 });

    const snap = computeCountdown(target, dec6Midnight);
    expect(snap.calendarDays).toBe(70);
    expect(snap.wholeWeeks).toBe(10);
    expect(snap.remainingDaysAfterWeeks).toBe(0);
    expect(snap.decimalWeeks).toBe('10.0');
    expect(snap.days).toBe(70);
    expect(snap.hours).toBe(0);
    expect(snap.minutes).toBe(0);
    expect(snap.seconds).toBe(0);
  });

  it('computes 69d 09h 00m 00s at 15:00 local on 2026-12-06', () => {
    const dec6ThreePm = new Date(2026, 11, 6, 15, 0, 0, 0);
    const target = resolveValentinesTarget(dec6ThreePm);
    const snap = computeCountdown(target, dec6ThreePm);
    expect(snap.calendarDays).toBe(70);
    expect(snap.days).toBe(69);
    expect(snap.hours).toBe(9);
    expect(snap.minutes).toBe(0);
    expect(snap.seconds).toBe(0);
  });

  it('computes 19 calendar days from 2026-12-06 to Christmas 2026-12-25', () => {
    const dec6 = new Date(2026, 11, 6, 10, 0, 0, 0);
    const target = resolveRollingDate(12, 25, dec6);
    expect(target).toEqual({ year: 2026, month: 12, day: 25 });

    const snap = computeCountdown(target, dec6);
    expect(snap.calendarDays).toBe(19);
    expect(snap.wholeWeeks).toBe(2);
    expect(snap.remainingDaysAfterWeeks).toBe(5);
  });

  it('reports isToday on Christmas Day 2026-12-25 and rolls to 2027-12-25 on Dec 26', () => {
    const dec25 = new Date(2026, 11, 25, 11, 30, 0, 0);
    const targetToday = resolveRollingDate(12, 25, dec25);
    expect(targetToday).toEqual({ year: 2026, month: 12, day: 25 });
    const snapToday = computeCountdown(targetToday, dec25);
    expect(snapToday.isToday).toBe(true);
    expect(snapToday.calendarDays).toBe(0);

    const dec26 = new Date(2026, 11, 26, 0, 1, 0, 0);
    const targetNext = resolveRollingDate(12, 25, dec26);
    expect(targetNext).toEqual({ year: 2027, month: 12, day: 25 });
    const snapNext = computeCountdown(targetNext, dec26);
    expect(snapNext.isToday).toBe(false);
    expect(snapNext.calendarDays).toBe(364);
  });

  it('rolls Valentine’s Day to Monday, February 14, 2028 on Feb 15, 2027', () => {
    const feb15 = new Date(2027, 1, 15, 8, 0, 0, 0);
    const target = resolveValentinesTarget(feb15);
    expect(target).toEqual({ year: 2028, month: 2, day: 14 });
    expect(formatPlainDate(target, 'en')).toBe('Monday, February 14, 2028');
  });

  it('generates 5-year upcoming Christmas table (2026–2030) and rolls on Dec 26, 2026', () => {
    const dec6 = new Date(2026, 11, 6, 12, 0, 0, 0);
    const rows2026 = getUpcomingFixedHolidayYears(12, 25, 5, 'en', dec6);
    expect(rows2026.map((r) => [r.year, r.weekday])).toEqual([
      [2026, 'Friday'],
      [2027, 'Saturday'],
      [2028, 'Monday'],
      [2029, 'Tuesday'],
      [2030, 'Wednesday'],
    ]);

    const dec26 = new Date(2026, 11, 26, 0, 5, 0, 0);
    const rows2027 = getUpcomingFixedHolidayYears(12, 25, 5, 'en', dec26);
    expect(rows2027[0]?.year).toBe(2027);
    expect(rows2027[0]?.weekday).toBe('Saturday');
  });

  it('verifies all 18 2027 US holiday dates and weekdays match UTC calendar', () => {
    expect(HOLIDAYS_2027).toHaveLength(18);
    for (const h of HOLIDAYS_2027) {
      const [y, m, d] = h.isoDate.split('-').map(Number);
      const utc = new Date(Date.UTC(y!, m! - 1, d!, 12, 0, 0));
      const actualWeekday = new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        timeZone: 'UTC',
      }).format(utc);
      expect(actualWeekday).toBe(h.weekday);
    }

    const nextFromJan2 = resolveNextHoliday2027(HOLIDAYS_2027, new Date(2027, 0, 2, 9, 0, 0));
    expect(nextFromJan2.name).toBe('Martin Luther King Jr. Day');
    expect(nextFromJan2.target).toEqual({ year: 2027, month: 1, day: 18 });

    const nextFromDec26 = resolveNextHoliday2027(HOLIDAYS_2027, new Date(2027, 11, 26, 9, 0, 0));
    expect(nextFromDec26.name).toBe("New Year's Day 2028 (observed)");
    expect(nextFromDec26.target).toEqual({ year: 2027, month: 12, day: 31 });

    const jan1Of2028 = new Date(2028, 0, 1, 9, 0, 0);
    const nextOn2028Jan1 = resolveNextHoliday2027(HOLIDAYS_2027, jan1Of2028);
    expect(nextOn2028Jan1.name).toBe("New Year's Day 2028");
    expect(nextOn2028Jan1.target).toEqual({ year: 2028, month: 1, day: 1 });
    expect(computeCountdown(nextOn2028Jan1.target, jan1Of2028).isToday).toBe(true);

    const jan2Of2028 = new Date(2028, 0, 2, 9, 0, 0);
    const nextOn2028Jan2 = resolveNextHoliday2027(HOLIDAYS_2027, jan2Of2028);
    expect(nextOn2028Jan2.name).toBe("New Year's Day 2029");
    expect(nextOn2028Jan2.target).toEqual({ year: 2029, month: 1, day: 1 });
    const snap2028Jan2 = computeCountdown(nextOn2028Jan2.target, jan2Of2028);
    expect(snap2028Jan2.isToday).toBe(false);
    expect(snap2028Jan2.calendarDays).toBe(365);
  });

  it('features the nearest of Christmas, New Year’s Day and Valentine’s Day on the home pages', () => {
    expect(resolveFeaturedHoliday(new Date(2026, 11, 6, 15, 0, 0))).toEqual({
      key: 'christmas',
      target: { year: 2026, month: 12, day: 25 },
    });
    expect(resolveFeaturedHoliday(new Date(2026, 11, 25, 23, 59, 0)).key).toBe('christmas');
    expect(resolveFeaturedHoliday(new Date(2026, 11, 26, 0, 0, 1))).toEqual({
      key: 'newYear',
      target: { year: 2027, month: 1, day: 1 },
    });
    expect(resolveFeaturedHoliday(new Date(2027, 1, 15, 9, 0, 0))).toEqual({
      key: 'christmas',
      target: { year: 2027, month: 12, day: 25 },
    });
  });

  it('formats whole weeks cleanly without decimal redundancy and uses French singular below 2', () => {
    expect(LOCALE_COPY.en.weeksLabel(10, 0, '10.0')).toBe('10 weeks');
    expect(LOCALE_COPY.en.weeksLabel(1, 0, '1.0')).toBe('1 week');
    expect(LOCALE_COPY.fr.weeksLabel(10, 0, '10.0')).toBe('10 semaines');
    expect(LOCALE_COPY.fr.weeksLabel(1, 0, '1.0')).toBe('1 semaine');
    expect(LOCALE_COPY.fr.weeksLabel(0, 0, '0.0')).toBe('0 semaine');
    expect(LOCALE_COPY.fr.weeksLabel(2, 0, '2.0')).toBe('2 semaines');
    expect(LOCALE_COPY.es.weeksLabel(10, 0, '10.0')).toBe('10 semanas');
    expect(LOCALE_COPY.es.weeksLabel(1, 0, '1.0')).toBe('1 semana');

    expect(LOCALE_COPY.en.weeksLabel(2, 5, '2.7')).toBe('2 weeks and 5 days (2.7 weeks)');
    expect(LOCALE_COPY.en.weeksLabel(1, 1, '1.1')).toBe('1 week and 1 day (1.1 weeks)');
    expect(LOCALE_COPY.en.weeksLabel(0, 1, '0.1')).toBe('1 day (0.1 weeks)');

    expect(LOCALE_COPY.fr.weeksLabel(2, 5, '2.7')).toBe('2 semaines et 5 jours (2,7 semaines)');
    expect(LOCALE_COPY.fr.weeksLabel(2, 1, '2.1')).toBe('2 semaines et 1 jour (2,1 semaines)');
    expect(LOCALE_COPY.fr.weeksLabel(1, 6, '1.9')).toBe('1 semaine et 6 jours (1,9 semaine)');
    expect(LOCALE_COPY.fr.weeksLabel(1, 1, '1.1')).toBe('1 semaine et 1 jour (1,1 semaine)');
    expect(LOCALE_COPY.fr.weeksLabel(0, 3, '0.4')).toBe('3 jours (0,4 semaine)');
    expect(LOCALE_COPY.fr.weeksLabel(0, 1, '0.1')).toBe('1 jour (0,1 semaine)');

    expect(LOCALE_COPY.es.weeksLabel(2, 5, '2.7')).toBe('2 semanas y 5 días (2.7 semanas)');
    expect(LOCALE_COPY.es.weeksLabel(1, 1, '1.1')).toBe('1 semana y 1 día (1.1 semanas)');
    expect(LOCALE_COPY.es.weeksLabel(0, 1, '0.1')).toBe('1 día (0.1 semanas)');
  });

  it('formats daysAwayLabel and daysRemainingLabel across days = 0, 1, 2, 70 in EN/FR/ES', () => {
    expect(LOCALE_COPY.en.daysAwayLabel(0)).toBe('today');
    expect(LOCALE_COPY.en.daysAwayLabel(1)).toBe('1 day away');
    expect(LOCALE_COPY.en.daysAwayLabel(2)).toBe('2 days away');
    expect(LOCALE_COPY.en.daysAwayLabel(70)).toBe('70 days away');
    expect(LOCALE_COPY.en.daysRemainingLabel(0)).toBe('today is the day');
    expect(LOCALE_COPY.en.daysRemainingLabel(1)).toBe('there is 1 day remaining');
    expect(LOCALE_COPY.en.daysRemainingLabel(2)).toBe('there are 2 days remaining');
    expect(LOCALE_COPY.en.daysRemainingLabel(70)).toBe('there are 70 days remaining');

    expect(LOCALE_COPY.fr.daysAwayLabel(0)).toBe("aujourd'hui");
    expect(LOCALE_COPY.fr.daysAwayLabel(1)).toBe('dans 1 jour');
    expect(LOCALE_COPY.fr.daysAwayLabel(2)).toBe('dans 2 jours');
    expect(LOCALE_COPY.fr.daysAwayLabel(70)).toBe('dans 70 jours');
    expect(LOCALE_COPY.fr.daysRemainingLabel(0)).toBe("c'est aujourd'hui");
    expect(LOCALE_COPY.fr.daysRemainingLabel(1)).toBe('il reste 1 jour');
    expect(LOCALE_COPY.fr.daysRemainingLabel(2)).toBe('il reste 2 jours');
    expect(LOCALE_COPY.fr.daysRemainingLabel(70)).toBe('il reste 70 jours');

    expect(LOCALE_COPY.es.daysAwayLabel(0)).toBe('hoy');
    expect(LOCALE_COPY.es.daysAwayLabel(1)).toBe('falta 1 día');
    expect(LOCALE_COPY.es.daysAwayLabel(2)).toBe('faltan 2 días');
    expect(LOCALE_COPY.es.daysAwayLabel(70)).toBe('faltan 70 días');
    expect(LOCALE_COPY.es.daysRemainingLabel(0)).toBe('hoy es el día');
    expect(LOCALE_COPY.es.daysRemainingLabel(1)).toBe('falta 1 día');
    expect(LOCALE_COPY.es.daysRemainingLabel(2)).toBe('faltan 2 días');
    expect(LOCALE_COPY.es.daysRemainingLabel(70)).toBe('faltan 70 días');
  });

  it('formats todayLine with localized punctuation and non-breaking space in French', () => {
    const xmas = { year: 2026, month: 12, day: 25 };
    expect(LOCALE_COPY.en.todayLine(formatPlainDate(xmas, 'en'))).toBe('Today is Friday, December 25, 2026!');
    expect(LOCALE_COPY.fr.todayLine(formatPlainDate(xmas, 'fr'))).toBe(
      "Aujourd'hui, c'est le vendredi 25 décembre 2026\u00A0!",
    );
    expect(LOCALE_COPY.es.todayLine(formatPlainDate(xmas, 'es'))).toBe('¡Hoy es viernes 25 de diciembre de 2026!');
  });

  it('provides localized ogImageAlt strings for EN/FR/ES', () => {
    expect(LOCALE_COPY.en.ogImageAlt).toBe('Countelle holiday countdown');
    expect(LOCALE_COPY.fr.ogImageAlt).toBe('Countelle — compte à rebours des fêtes');
    expect(LOCALE_COPY.es.ogImageAlt).toBe('Countelle — cuenta regresiva de fiestas');
  });

  it('lists every sitemap page exactly once in the llms.txt directory', () => {
    const llmsPaths = LLMS_SECTIONS.flatMap((section) => section.entries.map((e) => e.path));
    expect(new Set(llmsPaths).size).toBe(llmsPaths.length);
    expect([...llmsPaths].sort()).toEqual([...SITEMAP_PATHS].sort());
  });

  it('provides a valid YYYY-MM-DD lastmod entry for every sitemap path', () => {
    expect(Object.keys(SITEMAP_LASTMOD).sort()).toEqual([...SITEMAP_PATHS].sort());
    for (const date of Object.values(SITEMAP_LASTMOD)) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('keeps sitemap paths and trilingual route definitions consistent', () => {
    const uniquePaths = new Set(SITEMAP_PATHS);
    expect(uniquePaths.size).toBe(68);
    for (const route of [
      HOLIDAYS_2027_ROUTE,
      FEDERAL_HOLIDAYS_2027_ROUTE,
      US_LONG_WEEKENDS_2027_ROUTE,
      ABOUT_ROUTE,
      CONTACT_ROUTE,
      PRIVACY_ROUTE,
      TERMS_ROUTE,
      DISCLAIMER_ROUTE,
      AUTHORS_ROUTE,
      METHODOLOGY_ROUTE,
      FAQ_ROUTE,
      EASTER_ROUTE,
      MOTHERS_DAY_ROUTE,
      THANKSGIVING_ROUTE,
      FEDERAL_OBSERVED_ROUTE,
      HOW_COUNTDOWNS_WORK_ROUTE,
      MLK_DAY_ROUTE,
      PRESIDENTS_DAY_ROUTE,
      ST_PATRICKS_DAY_ROUTE,
      MEMORIAL_DAY_ROUTE,
      JUNETEENTH_ROUTE,
      INDEPENDENCE_DAY_ROUTE,
      LABOR_DAY_ROUTE,
      HALLOWEEN_ROUTE,
      FATHERS_DAY_ROUTE,
      COLUMBUS_DAY_ROUTE,
      VETERANS_DAY_ROUTE,
      NEW_YEARS_EVE_ROUTE,
      HOLIDAYS_2028_ROUTE,
      BANKS_OPEN_ROUTE,
      MAIL_DELIVERY_ROUTE,
      FR_HOLIDAYS_2027_ROUTE,
      FR_PONTS_2027_ROUTE,
      FR_PRIVACY_ROUTE,
      ES_PRIVACY_ROUTE,
      GUIDES_ROUTE,
      CLOSURES_2027_ROUTE,
      FIXED_VS_FLOATING_ROUTE,
      FEDERAL_VS_STATE_ROUTE,
      ES_HOLIDAYS_2027_ROUTE,
      ES_PUENTES_2027_ROUTE,
    ]) {
      expect(SITEMAP_PATHS).toContain(route);
    }
    for (const group of Object.values(TRILINGUAL_ROUTES)) {
      for (const path of Object.values(group)) {
        expect(SITEMAP_PATHS).toContain(path);
      }
    }
  });

  it('derives deterministic build reference dates in America/New_York', () => {
    const beforeNyMidnight = getBuildReferenceDate('America/New_York', new Date('2026-12-06T03:30:00Z'));
    expect(beforeNyMidnight.getFullYear()).toBe(2026);
    expect(beforeNyMidnight.getMonth()).toBe(11);
    expect(beforeNyMidnight.getDate()).toBe(5);
    expect(beforeNyMidnight.getHours()).toBe(0);

    const afterNyMidnight = getBuildReferenceDate('America/New_York', new Date('2026-12-06T06:00:00Z'));
    expect(afterNyMidnight.getFullYear()).toBe(2026);
    expect(afterNyMidnight.getMonth()).toBe(11);
    expect(afterNyMidnight.getDate()).toBe(6);
    expect(afterNyMidnight.getHours()).toBe(0);
  });

  it('formats localized weekday names and 5-year Christmas notes for EN/FR/ES', () => {
    expect(getWeekdayName({ year: 2026, month: 12, day: 25 }, 'en')).toBe('Friday');
    expect(getWeekdayName({ year: 2026, month: 12, day: 25 }, 'fr')).toBe('vendredi');
    expect(getWeekdayName({ year: 2026, month: 12, day: 25 }, 'es')).toBe('viernes');

    const dec6 = new Date(2026, 11, 6, 12, 0, 0, 0);
    const enRows = getUpcomingFixedHolidayYears(12, 25, 5, 'en', dec6);
    expect(enRows[1]?.note).toBe('Weekend · US federal observed Fri, Dec 24');
    expect(enRows[2]?.note).toBe('Leap year');

    const frRows = getUpcomingFixedHolidayYears(12, 25, 5, 'fr', dec6);
    expect(frRows[1]?.note).toBe('Week-end');
    expect(frRows[2]?.note).toBe('Année bissextile');

    const esRows = getUpcomingFixedHolidayYears(12, 25, 5, 'es', dec6);
    expect(esRows[1]?.note).toBe('Fin de semana');
    expect(esRows[2]?.note).toBe('Año bisiesto');
  });

  it('emits self-referencing en + x-default hreflang links for EN-only routes and none for 404', () => {
    for (const [group, path] of [
      ['holidays2027', HOLIDAYS_2027_ROUTE],
      ['about', ABOUT_ROUTE],
      ['privacy', PRIVACY_ROUTE],
    ] as const) {
      expect(getHreflangLinks(group)).toEqual([
        { hreflang: 'en', href: `${SITE_ORIGIN}${path}` },
        { hreflang: 'x-default', href: `${SITE_ORIGIN}${path}` },
      ]);
    }
    expect(getHreflangLinks('none')).toEqual([]);
  });

  it('builds ItemList JSON-LD for all 18 holidays and points Organization logo to 512x512 logo.png', () => {
    expect(PUBLISHER_ORGANIZATION.logo).toEqual({
      '@type': 'ImageObject',
      url: `${SITE_ORIGIN}/logo.png`,
      width: 512,
      height: 512,
    });

    const schema = buildHolidayItemListSchema(
      HOLIDAYS_2027,
      '2027 US Federal and Cultural Holidays',
      HOLIDAYS_2027_ROUTE,
    );
    expect(schema['@type']).toBe('ItemList');
    expect(schema.numberOfItems).toBe(18);
    const items = schema.itemListElement as Array<Record<string, unknown>>;
    expect(items).toHaveLength(18);
    items.forEach((item, idx) => {
      expect(item.position).toBe(idx + 1);
      expect(typeof item.name).toBe('string');
      expect((item.name as string).length).toBeGreaterThan(0);
      expect(typeof item.description).toBe('string');
      expect((item.description as string).length).toBeGreaterThan(0);
    });
    const valItem = items.find((i) => i.name === "Valentine's Day");
    const xmasItem = items.find((i) => i.name === 'Christmas Day');
    expect(valItem?.url).toBe(`${SITE_ORIGIN}${TRILINGUAL_ROUTES.valentines.en}`);
    expect(xmasItem?.url).toBe(`${SITE_ORIGIN}${TRILINGUAL_ROUTES.christmas.en}`);
  });

  it('keeps exact-midnight countdown at 00:00:00 across DST transitions', () => {
    const march1 = new Date(2027, 2, 1, 0, 0, 0, 0);
    const snap = computeCountdown({ year: 2027, month: 3, day: 28 }, march1);
    expect(snap.calendarDays).toBe(27);
    expect(snap.days).toBe(27);
    expect(snap.hours).toBe(0);
    expect(snap.minutes).toBe(0);
    expect(snap.seconds).toBe(0);
  });

  it('computes Easter Sunday, Mother’s Day, and Thanksgiving 2027–2031 accurately', () => {
    expect([2027, 2028, 2029, 2030, 2031].map(computeGregorianEaster)).toEqual([
      { year: 2027, month: 3, day: 28 },
      { year: 2028, month: 4, day: 16 },
      { year: 2029, month: 4, day: 1 },
      { year: 2030, month: 4, day: 21 },
      { year: 2031, month: 4, day: 13 },
    ]);
    expect(resolveEasterTarget(new Date(2027, 2, 28, 10, 0, 0))).toEqual({ year: 2027, month: 3, day: 28 });
    expect(resolveEasterTarget(new Date(2027, 2, 29, 0, 1, 0))).toEqual({ year: 2028, month: 4, day: 16 });

    expect([2027, 2028, 2029, 2030, 2031].map((y) => computeNthWeekdayOfMonth(y, 5, 0, 2))).toEqual([
      { year: 2027, month: 5, day: 9 },
      { year: 2028, month: 5, day: 14 },
      { year: 2029, month: 5, day: 13 },
      { year: 2030, month: 5, day: 12 },
      { year: 2031, month: 5, day: 11 },
    ]);
    expect(resolveNthWeekdayTarget(5, 0, 2, new Date(2027, 4, 10, 8, 0, 0))).toEqual({
      year: 2028,
      month: 5,
      day: 14,
    });

    expect([2027, 2028, 2029, 2030, 2031].map((y) => computeNthWeekdayOfMonth(y, 11, 4, 4))).toEqual([
      { year: 2027, month: 11, day: 25 },
      { year: 2028, month: 11, day: 23 },
      { year: 2029, month: 11, day: 22 },
      { year: 2030, month: 11, day: 28 },
      { year: 2031, month: 11, day: 27 },
    ]);
    expect(resolveNthWeekdayTarget(11, 4, 4, new Date(2027, 10, 26, 8, 0, 0))).toEqual({
      year: 2028,
      month: 11,
      day: 23,
    });
  });

  it('computes rule-based holiday dates that match the 2027 calendar data', () => {
    const expected2027: Record<string, string> = {
      'mlk-day': '2027-01-18',
      'presidents-day': '2027-02-15',
      'st-patricks-day': '2027-03-17',
      'memorial-day': '2027-05-31',
      juneteenth: '2027-06-19',
      'independence-day': '2027-07-04',
      'labor-day': '2027-09-06',
      halloween: '2027-10-31',
      'fathers-day': '2027-06-20',
      'columbus-day': '2027-10-11',
      'veterans-day': '2027-11-11',
      'new-years-eve': '2027-12-31',
    };
    for (const [key, iso] of Object.entries(expected2027)) {
      const parts = computeHolidayRuleDate(RULE_HOLIDAYS[key as keyof typeof RULE_HOLIDAYS].rule, 2027);
      const actual = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
      expect(actual).toBe(iso);
      expect(HOLIDAYS_2027.some((h) => h.isoDate === iso)).toBe(true);
    }
  });

  it('computes last-weekday and federal observed shifts', () => {
    expect([2027, 2028, 2029, 2030, 2031].map((y) => computeLastWeekdayOfMonth(y, 5, 1))).toEqual([
      { year: 2027, month: 5, day: 31 },
      { year: 2028, month: 5, day: 29 },
      { year: 2029, month: 5, day: 28 },
      { year: 2030, month: 5, day: 27 },
      { year: 2031, month: 5, day: 26 },
    ]);
    expect(computeFederalObservedDate({ year: 2027, month: 6, day: 19 })).toEqual({ year: 2027, month: 6, day: 18 });
    expect(computeFederalObservedDate({ year: 2027, month: 7, day: 4 })).toEqual({ year: 2027, month: 7, day: 5 });
    expect(computeFederalObservedDate({ year: 2028, month: 1, day: 1 })).toEqual({ year: 2027, month: 12, day: 31 });
    expect(computeFederalObservedDate({ year: 2027, month: 1, day: 18 })).toEqual({ year: 2027, month: 1, day: 18 });
    expect(resolveHolidayRuleTarget(RULE_HOLIDAYS['mlk-day'].rule, new Date(2027, 0, 19, 0, 1, 0))).toEqual({
      year: 2028,
      month: 1,
      day: 17,
    });
    const juneteenthRows = getUpcomingRuleHolidayYears('juneteenth', 2027, 2, 'en');
    expect(juneteenthRows[0]?.note).toBe('Weekend · federal observed Fri, Jun 18');
    expect(juneteenthRows[1]?.note).toBe('Federal holiday · no weekend shift');
  });

  it('builds the 2028 calendar and weekend observed shifts from the rules', () => {
    const byName = new Map(HOLIDAYS_2028.map((h) => [h.name, h]));
    expect(byName.get("New Year's Day")?.observedNote).toBe('Federal observed: Friday, December 31, 2027');
    expect(byName.get('Martin Luther King Jr. Day')?.isoDate).toBe('2028-01-17');
    expect(byName.get('Easter Sunday')?.isoDate).toBe('2028-04-16');
    expect(byName.get('Juneteenth National Independence Day')?.weekday).toBe('Monday');
    expect(byName.get('Election Day')?.isoDate).toBe('2028-11-07');
    expect(byName.get('Veterans Day')?.observedNote).toBe('Federal observed: Friday, November 10, 2028');
    expect(byName.get('Thanksgiving Day')?.isoDate).toBe('2028-11-23');
    const federalDaysOffIn2028 = HOLIDAYS_2028.filter(
      (h) => h.category === 'Federal' && !(h.observedNote ?? '').includes('2027'),
    );
    expect(federalDaysOffIn2028).toHaveLength(10);
    expect(getWeekendObservedShifts(2029, 2030).map((r) => `${r.year} ${r.holiday}`)).toEqual(['2029 Veterans Day']);
    expect(getUpcomingRuleHolidayYears('new-years-eve', 2027, 1, 'en')[0]?.note).toBe("Federal observed New Year's Day 2028");
  });

  it.each([
    ['christmasTree', '/christmas-tree/', '/fr/sapin-de-noel-texte/', '/es/arbol-de-navidad-texto/'],
    ['valentineLoveNotes', '/valentine-love-notes/', '/fr/capsule-mots-doux-saint-valentin/', '/es/capsula-mensajes-san-valentin/'],
    ['loveNotesLibrary', '/14-days-of-love-notes/', '/fr/14-jours-de-mots-doux/', '/es/14-dias-de-mensajes-de-amor/'],
    ['newYearCard', '/new-year-card/', '/fr/carte-de-voeux-2027/', '/es/tarjeta-ano-nuevo-2027/'],
    ['couplesQuiz', '/couples-quiz/', '/fr/quiz-couple-saint-valentin/', '/es/test-pareja-san-valentin/'],
  ] as const)('emits symmetric en/fr/es/x-default hreflang for the %s group', (group, en, fr, es) => {
    expect(getHreflangLinks(group)).toEqual([
      { hreflang: 'en', href: `${SITE_ORIGIN}${en}` },
      { hreflang: 'fr', href: `${SITE_ORIGIN}${fr}` },
      { hreflang: 'es', href: `${SITE_ORIGIN}${es}` },
      { hreflang: 'x-default', href: `${SITE_ORIGIN}${en}` },
    ]);
    for (const p of [en, fr, es]) expect(SITEMAP_PATHS).toContain(p);
  });

  it('emits a single self hreflang for single-locale pages', () => {
    expect(getHreflangLinks('frHolidays2027')).toEqual([{ hreflang: 'fr', href: `${SITE_ORIGIN}/fr/jours-feries-2027/` }]);
    expect(getHreflangLinks('frPrivacy')).toEqual([{ hreflang: 'fr', href: `${SITE_ORIGIN}/fr/confidentialite/` }]);
    expect(getHreflangLinks('esPrivacy')).toEqual([{ hreflang: 'es', href: `${SITE_ORIGIN}/es/privacidad/` }]);
    expect(getHreflangLinks('frPonts2027')).toEqual([{ hreflang: 'fr', href: `${SITE_ORIGIN}/fr/ponts-2027/` }]);
    expect(getHreflangLinks('esHolidays2027')).toEqual([{ hreflang: 'es', href: `${SITE_ORIGIN}/es/dias-festivos-2027/` }]);
    expect(getHreflangLinks('esPuentes2027')).toEqual([{ hreflang: 'es', href: `${SITE_ORIGIN}/es/puentes-2027/` }]);
  });
});
