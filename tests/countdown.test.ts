import { describe, expect, it } from 'vitest';
import {
  computeCountdown,
  formatPlainDate,
  getUpcomingFixedHolidayYears,
  resolveNextHoliday2027,
  resolveRollingDate,
  resolveValentinesTarget,
} from '../src/lib/countdown';
import { HOLIDAYS_2027 } from '../src/data/holidays2027';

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

  it('verifies all 17 2027 US holiday dates and weekdays match UTC calendar', () => {
    expect(HOLIDAYS_2027).toHaveLength(17);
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
  });
});
