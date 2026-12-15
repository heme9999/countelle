import { describe, expect, it } from 'vitest';
import {
  buildUnlockSchedule,
  getRecipientLocalDate,
  getStartDateForDuration,
  isDayUnlocked,
  parseTzOffsetMinutes,
  stripLockedDays,
} from '../src/lib/capsule/dates';
import type { CapsuleDayStored } from '../src/lib/capsule/types';
import { PRESET_CATEGORIES, presetNotesForDuration } from '../src/lib/capsule/presets';

const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay(); // 0 = Sun, 1 = Mon, 5 = Fri

describe('2027 capsule date alignment', () => {
  it('14-day runs Mon 2027-02-01 .. Sun 2027-02-14', () => {
    const s = buildUnlockSchedule(14);
    expect(s).toHaveLength(14);
    expect(s[0]).toBe('2027-02-01');
    expect(s[13]).toBe('2027-02-14');
    expect(weekday(s[0]!)).toBe(1);
    expect(weekday(s[13]!)).toBe(0);
    expect(getStartDateForDuration(14)).toBe('2027-02-01');
  });

  it('7-day runs Mon 2027-02-08 .. Sun 2027-02-14', () => {
    const s = buildUnlockSchedule(7);
    expect(s).toEqual(['2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13', '2027-02-14']);
    expect(weekday(s[0]!)).toBe(1);
    expect(weekday(s[6]!)).toBe(0);
  });

  it('3-day (free) runs Fri 2027-02-12 .. Sun 2027-02-14', () => {
    const s = buildUnlockSchedule(3);
    expect(s).toEqual(['2027-02-12', '2027-02-13', '2027-02-14']);
    expect(weekday(s[0]!)).toBe(5);
    expect(weekday(s[2]!)).toBe(0);
  });

  it('every schedule is consecutive and ends on Valentine’s Day 2027', () => {
    for (const d of [3, 7, 14] as const) {
      const s = buildUnlockSchedule(d);
      expect(s.at(-1)).toBe('2027-02-14');
      for (let i = 1; i < s.length; i++) {
        expect(Date.parse(s[i]!) - Date.parse(s[i - 1]!)).toBe(86_400_000);
      }
    }
  });

  it('rejects unsupported durations', () => {
    expect(() => getStartDateForDuration(5 as never)).toThrow();
  });
});

describe('recipient timezone handling', () => {
  it('parses tzOffset within -720..840 and defaults to 0', () => {
    expect(parseTzOffsetMinutes(undefined)).toBe(0);
    expect(parseTzOffsetMinutes(null)).toBe(0);
    expect(parseTzOffsetMinutes('')).toBe(0);
    for (const v of [-720, -300, 0, 480, 840]) {
      expect(parseTzOffsetMinutes(String(v))).toBe(v);
      expect(parseTzOffsetMinutes(v)).toBe(v);
    }
  });

  it('rejects out-of-range or malformed tzOffset', () => {
    for (const v of ['-721', '841', 'abc', '1.5', '0x10', '480; DROP TABLE']) {
      expect(() => parseTzOffsetMinutes(v)).toThrow(RangeError);
    }
    expect(() => parseTzOffsetMinutes(1.5)).toThrow(RangeError);
  });

  it('computes the local calendar date at zone boundaries', () => {
    const now = new Date('2027-02-11T23:30:00Z');
    expect(getRecipientLocalDate(now, 0)).toBe('2027-02-11');
    expect(getRecipientLocalDate(now, 480)).toBe('2027-02-12'); // UTC+8 already Feb 12
    expect(getRecipientLocalDate(now, 840)).toBe('2027-02-12'); // UTC+14
    expect(getRecipientLocalDate(now, -300)).toBe('2027-02-11'); // UTC-5
    expect(getRecipientLocalDate(new Date('2027-02-12T11:59:00Z'), -720)).toBe('2027-02-11'); // UTC-12
    expect(getRecipientLocalDate(new Date('2027-02-12T12:00:00Z'), -720)).toBe('2027-02-12');
  });

  it('isDayUnlocked compares strict ISO dates', () => {
    expect(isDayUnlocked('2027-02-12', '2027-02-12')).toBe(true);
    expect(isDayUnlocked('2027-02-12', '2027-02-11')).toBe(false);
    expect(isDayUnlocked('2027-02-12', '2027-03-01')).toBe(true);
    expect(isDayUnlocked('bad', '2027-02-12')).toBe(false);
  });
});

describe('server-side locked-day stripping', () => {
  const schedule = buildUnlockSchedule(3);
  const days: CapsuleDayStored[] = schedule.map((unlockDate, i) => ({
    day: i + 1,
    unlockDate,
    title: `SECRET_TITLE_${i + 1}`,
    message: `SECRET_MESSAGE_${i + 1}`,
    songUrl: `https://open.spotify.com/track/SECRET_SONG_${i + 1}`,
    couponText: `SECRET_COUPON_${i + 1}`,
  }));

  it('on 2027-02-12 only day 1 is open; days 2-3 contain nothing but day/unlockDate/locked', () => {
    const view = stripLockedDays(days, '2027-02-12');
    expect(view[0]).toMatchObject({ day: 1, locked: false, title: 'SECRET_TITLE_1', message: 'SECRET_MESSAGE_1' });
    expect(view[1]).toEqual({ day: 2, unlockDate: '2027-02-13', locked: true });
    expect(view[2]).toEqual({ day: 3, unlockDate: '2027-02-14', locked: true });
    const json = JSON.stringify(view);
    for (const n of [2, 3]) {
      for (const secret of ['TITLE', 'MESSAGE', 'SONG', 'COUPON']) expect(json).not.toContain(`SECRET_${secret}_${n}`);
    }
  });

  it('before the first day everything is locked', () => {
    const view = stripLockedDays(days, '2027-02-11');
    expect(view.every((d) => d.locked)).toBe(true);
    expect(JSON.stringify(view)).not.toContain('SECRET');
  });

  it('on Valentine’s Day everything is open; paid fields only when allowed', () => {
    expect(stripLockedDays(days, '2027-02-14').every((d) => !d.locked)).toBe(true);
    const free = JSON.stringify(stripLockedDays(days, '2027-02-14', false));
    expect(free).not.toContain('SECRET_SONG');
    expect(free).not.toContain('SECRET_COUPON');
  });
});

describe('presets', () => {
  it('has 4 categories x 14 notes within limits', () => {
    expect(PRESET_CATEGORIES.map((c) => c.key)).toEqual(['sweet', 'funny', 'long-distance', 'coupons']);
    for (const c of PRESET_CATEGORIES) {
      expect(c.notes).toHaveLength(14);
      for (const n of c.notes) {
        expect(n.message.length).toBeLessThanOrEqual(500);
        expect(n.title.length).toBeLessThanOrEqual(80);
      }
    }
  });

  it('shorter capsules use the final notes so the last lands on Feb 14', () => {
    const sweet = PRESET_CATEGORIES[0]!.notes;
    expect(presetNotesForDuration('sweet', 3)).toEqual(sweet.slice(11));
    expect(presetNotesForDuration('sweet', 7)).toEqual(sweet.slice(7));
    expect(presetNotesForDuration('sweet', 14)).toEqual(sweet);
  });
});
