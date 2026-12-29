/**
 * Request-time "Next up" refresh on /, /fr/, /es/ (functions/_shared/homeFeatured.ts): a stale static build must
 * never leave a past holiday in the server HTML, and a current build must pass through byte-identical.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { homeFeaturedValues, rewriteHomeHtml } from '../functions/_shared/homeFeatured';

// America/New_York noon on a given calendar day, as an absolute instant (EST = UTC-5 in Dec–Feb).
const nyNoon = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d, 17, 0, 0));

describe('homeFeaturedValues (America/New_York calendar day)', () => {
  it('features Christmas through Dec 25, New Year’s Day Dec 26–Jan 1, Valentine’s Day Jan 2–Feb 14', () => {
    expect(homeFeaturedValues('en', nyNoon(2026, 12, 21))).toMatchObject({ key: 'christmas', days: '4', festive: 'christmas' });
    expect(homeFeaturedValues('en', nyNoon(2026, 12, 25))).toMatchObject({ key: 'christmas', days: '0', daysAway: 'today' });
    expect(homeFeaturedValues('en', nyNoon(2026, 12, 26))).toMatchObject({ key: 'newYear', days: '6', href: '/new-years-day/' });
    expect(homeFeaturedValues('en', nyNoon(2027, 1, 1))).toMatchObject({ key: 'newYear', days: '0' });
    expect(homeFeaturedValues('fr', nyNoon(2027, 1, 2))).toMatchObject({ key: 'valentines', days: '43', href: '/fr/saint-valentin/' });
    expect(homeFeaturedValues('es', nyNoon(2027, 2, 15))).toMatchObject({ key: 'christmas', href: '/es/navidad/' });
  });

  it('uses the New York date, not UTC: 03:00 UTC on Dec 26 is still Christmas Day in New York', () => {
    expect(homeFeaturedValues('en', new Date(Date.UTC(2026, 11, 26, 3, 0, 0))).key).toBe('christmas');
    expect(homeFeaturedValues('en', new Date(Date.UTC(2026, 11, 26, 5, 30, 0))).key).toBe('newYear');
  });
});

const dist = resolve('dist');
const PAGES = [
  ['en', 'index.html'],
  ['fr', 'fr/index.html'],
  ['es', 'es/index.html'],
] as const;

describe.skipIf(!existsSync(join(dist, 'index.html')))('built home pages', () => {
  for (const [locale, file] of PAGES) {
    const html = readFileSync(join(dist, file), 'utf8');

    it(`${locale}: a current build passes through byte-identical`, () => {
      expect(rewriteHomeHtml(html, homeFeaturedValues(locale))).toBe(html);
    });

    it(`${locale}: a stale Dec 21 snapshot served on Dec 29 is rewritten to New Year’s Day`, () => {
      const stale = rewriteHomeHtml(html, homeFeaturedValues(locale, nyNoon(2026, 12, 21)));
      expect(stale).toContain(`data-next-link><strong data-next-name>`);
      const fixed = rewriteHomeHtml(stale, homeFeaturedValues(locale, nyNoon(2026, 12, 29)));
      const v = homeFeaturedValues(locale, nyNoon(2026, 12, 29));
      expect(v.key).toBe('newYear');
      expect(fixed).toContain(`data-live-days-away>${v.daysAway.replace(/'/g, '&#39;')}</span>`);
      expect(fixed).toContain('data-unit="days">3</span>');
      expect(fixed).toContain('data-theme="holidays"');
      expect(fixed).toContain('data-festive="valentines"');
      expect(fixed).not.toMatch(/data-next-link><strong data-next-name>(Christmas|Noël|Navidad)/);
      // Round trip back to today's values reproduces the static file exactly (no collateral edits).
      expect(rewriteHomeHtml(fixed, homeFeaturedValues(locale))).toBe(html);
    });

    it(`${locale}: Jan 2 rolls to Valentine’s Day; title, meta description and h1 never change`, () => {
      const out = rewriteHomeHtml(html, homeFeaturedValues(locale, nyNoon(2027, 1, 2)));
      const pick = (s: string, re: RegExp) => s.match(re)?.[0];
      for (const re of [/<title>[^<]*<\/title>/, /<meta name="description"[^>]*>/, /<h1>[\s\S]*?<\/h1>/, /<link rel="canonical"[^>]*>/]) {
        expect(pick(out, re)).toBe(pick(html, re));
      }
      expect(out).toContain('data-unit="days">43</span>');
      expect(out.length - html.length).toBeLessThan(400);
    });
  }
});
