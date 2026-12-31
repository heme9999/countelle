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
      const staleV = homeFeaturedValues(locale, nyNoon(2026, 12, 21));
      expect(staleV.key).toBe('christmas');
      expect(stale).toContain(`<a class="countdown-badge countdown-badge-link" data-countdown-badge href="${staleV.href}">`);
      const fixed = rewriteHomeHtml(stale, homeFeaturedValues(locale, nyNoon(2026, 12, 29)));
      const v = homeFeaturedValues(locale, nyNoon(2026, 12, 29));
      expect(v.key).toBe('newYear');
      expect(fixed).toContain(`data-live-days-away>${v.daysAway.replace(/'/g, '&#39;')}</span>`);
      expect(fixed).toContain('data-unit="days">3</span>');
      expect(fixed).toContain('data-theme="holidays"');
      expect(fixed).toContain('data-festive="valentines"');
      expect(fixed).not.toMatch(/data-next-link><strong data-next-name>(Christmas|Noël|Navidad)/);
      // The countdown badge is a link to the featured holiday page and follows the rewrite.
      expect(fixed).toContain(
        `<a class="countdown-badge countdown-badge-link" data-countdown-badge href="${v.href}">${v.badge.replace(/'/g, '&#39;')}</a>`,
      );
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
      expect(out).toMatch(/data-countdown-badge href="\/(fr\/saint-valentin|es\/dia-de-san-valentin|valentines-day)\/"/);
      expect(out.length - html.length).toBeLessThan(400);
    });
  }
});

describe('handleHomeRequest conditional GETs', () => {
  const STATIC = `<html lang="en" data-festive="christmas"><body><p>Next up: <a href="/christmas/" data-next-link><strong data-next-name>Christmas Day</strong></a> on <span data-live-next-date>Friday, December 25, 2026</span> (<span data-live-days-away>4 days away</span>).</p></body></html>`;

  // Simulates the Pages ASSETS handler: honours If-None-Match / If-Modified-Since with a bodiless 304.
  function fakeCtx(reqHeaders: Record<string, string>) {
    const seen: Headers[] = [];
    const ctx: { lastRequest?: Request; [k: string]: unknown } = {
      request: new Request('https://countelle.com/', { headers: reqHeaders }),
      env: {} as never,
      params: {},
      waitUntil() {},
      async next(input?: Request | string) {
        const req = input instanceof Request ? input : new Request('https://countelle.com/');
        seen.push(req.headers);
        ctx.lastRequest = req;
        const validators = { ETag: '"static-dec21"', 'Last-Modified': 'Mon, 21 Dec 2026 12:00:00 GMT' };
        if (req.headers.has('If-None-Match') || req.headers.has('If-Modified-Since')) {
          return new Response(null, { status: 304, headers: validators });
        }
        return new Response(STATIC, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', ...validators } });
      },
    };
    return { ctx, seen };
  }

  it('a revalidating client after a missed rebuild gets a fresh 200 with today’s holiday, never a stale 304', async () => {
    const { handleHomeRequest } = await import('../functions/_shared/homeFeatured');
    const { ctx, seen } = fakeCtx({ 'If-None-Match': '"static-dec21"', 'If-Modified-Since': 'Mon, 21 Dec 2026 12:00:00 GMT' });
    const res = await handleHomeRequest(ctx as never, 'en', nyNoon(2026, 12, 29));
    expect(seen[0]?.has('If-None-Match')).toBe(false);
    expect(seen[0]?.has('If-Modified-Since')).toBe(false);
    expect((ctx.lastRequest as Request | undefined)?.redirect).toBe('manual');
    expect(res.status).toBe(200);
    expect(res.headers.get('ETag')).toBeNull();
    expect(res.headers.get('Last-Modified')).toBeNull();
    const body = await res.text();
    expect(body).toContain("<strong data-next-name>New Year&#39;s Day</strong>");
    expect(body).toContain('data-live-days-away>3 days away<');
    expect(body).toContain('data-festive="valentines"');
  });

  it('a plain GET also drops the asset validators', async () => {
    const { handleHomeRequest } = await import('../functions/_shared/homeFeatured');
    const { ctx } = fakeCtx({});
    const res = await handleHomeRequest(ctx as never, 'en', nyNoon(2026, 12, 21));
    expect(res.status).toBe(200);
    expect(res.headers.get('ETag')).toBeNull();
    expect(res.headers.get('Last-Modified')).toBeNull();
  });
});
