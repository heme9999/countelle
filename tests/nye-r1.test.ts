/**
 * Owner spec nye-r1 (2026-12-17): /new-years-eve/ title + second live countdown to the January 1 midnight moment,
 * and natural in-body tool links on the four FR/ES holiday pages.
 * Browser layout (both countdowns in the first screen, no overlap / overflow at 1440x900, 1366x768, 390x844)
 * is measured by scripts/check-fold.mjs (npm run check:fold).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeCountdown,
  computeNewYearMidnightCountdown,
  resolveHolidayRuleTarget,
  resolveNewYearMidnightTarget,
  RULE_HOLIDAYS,
} from '../src/lib/countdown';

const dist = resolve('dist');
const file = (route: string) => join(dist, route, 'index.html');
if (!existsSync(file('/new-years-eve/'))) throw new Error('dist/ is missing: run `npm run build` first.');

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const text = (html: string) => decode(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
const mainOf = (html: string) => html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)![1]!;

describe('resolveNewYearMidnightTarget (visitor-local January 1, 00:00:00)', () => {
  it('before 2027-01-01 00:00 local targets January 1, 2027', () => {
    expect(resolveNewYearMidnightTarget(new Date(2026, 11, 16, 12, 0, 0))).toEqual({ year: 2027, month: 1, day: 1 });
    expect(resolveNewYearMidnightTarget(new Date(2026, 11, 31, 23, 59, 59, 999))).toEqual({ year: 2027, month: 1, day: 1 });
  });

  it('at exactly 2027-01-01 00:00:00 local rolls to January 1, 2028', () => {
    expect(resolveNewYearMidnightTarget(new Date(2027, 0, 1, 0, 0, 0, 0))).toEqual({ year: 2028, month: 1, day: 1 });
  });

  it('after midnight and mid-2027 targets January 1, 2028', () => {
    expect(resolveNewYearMidnightTarget(new Date(2027, 0, 1, 0, 0, 1))).toEqual({ year: 2028, month: 1, day: 1 });
    expect(resolveNewYearMidnightTarget(new Date(2027, 6, 1, 15, 30, 0))).toEqual({ year: 2028, month: 1, day: 1 });
    expect(resolveNewYearMidnightTarget(new Date(2027, 11, 31, 23, 0, 0))).toEqual({ year: 2028, month: 1, day: 1 });
  });

  it('feeds computeCountdown with seconds precision up to the midnight moment', () => {
    const oneSecondLeft = new Date(2026, 11, 31, 23, 59, 59);
    const snap = computeCountdown(resolveNewYearMidnightTarget(oneSecondLeft), oneSecondLeft);
    expect([snap.days, snap.hours, snap.minutes, snap.seconds]).toEqual([0, 0, 0, 1]);
    expect(snap.isToday).toBe(false);

    const atMidnight = new Date(2027, 0, 1, 0, 0, 0);
    const rolled = computeCountdown(resolveNewYearMidnightTarget(atMidnight), atMidnight);
    expect(rolled.target).toEqual({ year: 2028, month: 1, day: 1 });
    expect(rolled.calendarDays).toBe(365);
    expect(rolled.isToday).toBe(false);
  });
});
describe('computeNewYearMidnightCountdown (Days mirror the main Dec 31 tile, +1)', () => {
  const main = (now: Date) => computeCountdown(resolveHolidayRuleTarget(RULE_HOLIDAYS['new-years-eve'].rule, now), now);
  const hms = (s: { hours: number; minutes: number; seconds: number }) => [s.hours, s.minutes, s.seconds];

  it('Dec 16 21:25 local: main reads 15d 02:35:00, midnight reads 16d 02:35:00', () => {
    const now = new Date(2026, 11, 16, 21, 25, 0);
    const m = main(now);
    const n = computeNewYearMidnightCountdown(now);
    expect(m.calendarDays).toBe(15);
    expect(hms(m)).toEqual([2, 35, 0]);
    expect(n.days).toBe(16);
    expect(hms(n)).toEqual([2, 35, 0]);
    expect(n.target).toEqual({ year: 2027, month: 1, day: 1 });
  });

  it('Dec 30 23:59:00 local: main 1d 00:01:00, midnight 2d 00:01:00', () => {
    const now = new Date(2026, 11, 30, 23, 59, 0);
    expect(main(now).calendarDays).toBe(1);
    expect(hms(main(now))).toEqual([0, 1, 0]);
    const n = computeNewYearMidnightCountdown(now);
    expect([n.days, ...hms(n)]).toEqual([2, 0, 1, 0]);
  });

  it('Dec 31 12:00 local: main is in its "today" state (0), midnight reads exact 0d 12:00:00', () => {
    const now = new Date(2026, 11, 31, 12, 0, 0);
    expect(main(now).isToday).toBe(true);
    expect(main(now).calendarDays).toBe(0);
    const n = computeNewYearMidnightCountdown(now);
    expect([n.days, ...hms(n)]).toEqual([0, 12, 0, 0]);
    const first = computeNewYearMidnightCountdown(new Date(2026, 11, 31, 0, 0, 1));
    expect([first.days, ...hms(first)]).toEqual([0, 23, 59, 59]);
    const last = computeNewYearMidnightCountdown(new Date(2026, 11, 31, 23, 59, 59));
    expect([last.days, ...hms(last)]).toEqual([0, 0, 0, 1]);
  });

  it('rolls over at Jan 1 00:00: both retarget and stay exactly one day apart', () => {
    for (const now of [new Date(2027, 0, 1, 0, 0, 0), new Date(2027, 0, 1, 0, 0, 1), new Date(2027, 6, 1, 15, 30, 0)]) {
      const m = main(now);
      const n = computeNewYearMidnightCountdown(now);
      expect(n.target).toEqual({ year: 2028, month: 1, day: 1 });
      expect(n.days).toBe(m.calendarDays + 1);
      expect(hms(n)).toEqual(hms(m));
    }
    expect(computeNewYearMidnightCountdown(new Date(2027, 0, 1, 0, 0, 1)).days).toBe(365);
  });

  it('every hour from Jan 1 to Dec 30: midnight Days = main Days + 1 and h/m/s identical', () => {
    for (let t = new Date(2026, 0, 1, 0, 30, 7).getTime(); t < new Date(2026, 11, 31).getTime(); t += 3_600_000 * 7) {
      const now = new Date(t);
      const m = main(now);
      const n = computeNewYearMidnightCountdown(now);
      expect(n.days).toBe(m.calendarDays + 1);
      expect(hms(n)).toEqual(hms(m));
    }
  });
});


describe('/new-years-eve/ static HTML', () => {
  const html = readFileSync(file('/new-years-eve/'), 'utf8');
  const main = mainOf(html);

  it('title contains "New Year\'s Eve Countdown"; h1 and canonical unchanged', () => {
    const title = decode(html.match(/<title>([^<]*)<\/title>/)![1]!);
    expect(title).toMatch(/^New Year's Eve Countdown \d{4}: Days Until December 31 \| Countelle$/);
    expect(title.length).toBeLessThanOrEqual(70);
    expect(decode(html.match(/property="og:title" content="([^"]*)"/)![1]!)).toBe(title);
    expect(decode(html.match(/name="twitter:title" content="([^"]*)"/)![1]!)).toBe(title);
    expect([...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => text(m[1]!))).toEqual([
      "How Many Days Until New Year's Eve?",
    ]);
    expect(html).toContain('<link rel="canonical" href="https://countelle.com/new-years-eve/"');
  });

  it('server-renders both countdown blocks with labels before JS runs, midnight block directly after the Dec 31 card', () => {
    const card = main.indexOf('data-countdown-root');
    const midnight = main.indexOf('data-nye-midnight-root');
    expect(card).toBeGreaterThan(-1);
    expect(midnight).toBeGreaterThan(card);
    expect(midnight).toBeLessThan(main.indexOf('<h2'));
    const block = main.slice(main.lastIndexOf('<section', midnight), main.indexOf('</section>', midnight));
    expect(text(block)).toMatch(/Countdown to Midnight/);
    expect(text(block)).toMatch(/January 1, \d{4} · 12:00:00 AM/);
    for (const unit of ['days', 'hours', 'minutes', 'seconds']) {
      expect(block).toMatch(new RegExp(`data-nye-unit="${unit}"[^>]*>\\d+<`));
    }
    for (const label of ['Days', 'Hours', 'Minutes', 'Seconds']) expect(text(block)).toContain(label);
  });

  it('body explains both timers and drops the old "use the New Year\'s Day page" note', () => {
    const body = text(main);
    expect(body).not.toContain('To count down to the stroke of midnight that ends the year, use the');
    expect(body).toContain('This page shows two live timers');
    expect(body).toContain('12:00:00 AM on January 1, the moment of the ball drop');
  });
});

describe('FR/ES holiday pages: in-body link to the matching tool inside <main>', () => {
  it.each([
    ['/fr/noel/', ['/fr/sapin-de-noel-texte/'], 'sapin de Noël en texte'],
    ['/es/navidad/', ['/es/arbol-de-navidad-texto/'], 'árbol de Navidad en texto'],
    [
      '/fr/saint-valentin/',
      ['/fr/capsule-mots-doux-saint-valentin/', '/fr/14-jours-de-mots-doux/'],
      'capsule de mots doux pour la Saint-Valentin',
    ],
    [
      '/es/dia-de-san-valentin/',
      ['/es/capsula-mensajes-san-valentin/', '/es/14-dias-de-mensajes-de-amor/'],
      'cápsula de mensajes de amor para San Valentín',
    ],
  ])('%s', (route, hrefs, anchorText) => {
    const main = mainOf(readFileSync(file(route), 'utf8'));
    const para = main.match(/<p[^>]*data-tool-body-link[^>]*>([\s\S]*?)<\/p>/)?.[1];
    expect(para, 'body paragraph').toBeTruthy();
    for (const href of hrefs) expect(para).toContain(`<a href="${href}"`);
    expect(text(para!)).toContain(anchorText);
    // A body sentence, separate from the above-the-fold CTA strip.
    expect(main.indexOf('data-tool-body-link')).toBeGreaterThan(main.indexOf('<h2'));
  });
});
