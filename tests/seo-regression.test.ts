/**
 * SEO regression gate. Runs against the built site in dist/ (npm run verify builds before testing).
 * - All 53 pre-capsule routes keep their exact <title>, meta description, and <h1> (tests/fixtures/seo-baseline.json).
 * - sitemap.xml has exactly 55 URLs (53 + 2 capsule pages) and never any /c/* URL.
 * - No built page loads AdSense; /valentines-day/ keeps its countdown and gains the capsule card.
 * - Legal pages carry the capsule data, payment, and refund terms.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from './fixtures/seo-baseline.json';
import routes from '../src/data/routes.json';

const dist = resolve('dist');
const fileFor = (route: string) => (route === '/' ? join(dist, 'index.html') : join(dist, route, 'index.html'));

if (!existsSync(join(dist, 'sitemap.xml'))) {
  throw new Error('dist/ is missing: run `npm run build` before the SEO regression tests (npm run verify does this).');
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function tdh(html: string) {
  const title = decode(html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? '');
  const description = decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim() ?? '');
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    decode(m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()),
  );
  return { title, description, h1s };
}

const pages = baseline.pages as Record<string, { title: string; description: string; h1: string }>;

describe('53 existing pages: zero title / description / h1 regression', () => {
  it('baseline covers 53 routes', () => {
    expect(Object.keys(pages)).toHaveLength(53);
    expect(baseline.routeCount).toBe(53);
  });

  it.each(Object.keys(pages))('%s', (route) => {
    const html = readFileSync(fileFor(route), 'utf8');
    const got = tdh(html);
    expect(got.title).toBe(pages[route]!.title);
    expect(got.description).toBe(pages[route]!.description);
    expect(got.h1s).toEqual([pages[route]!.h1]);
  });
});

describe('sitemap.xml', () => {
  const xml = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

  it('has exactly 55 URLs: the 53 baseline routes + the 2 capsule pages', () => {
    expect(locs).toHaveLength(55);
    expect(new Set(locs).size).toBe(55);
    const expected = [...Object.keys(pages), '/valentine-love-notes/', '/14-days-of-love-notes/'].map((p) => `https://countelle.com${p}`);
    expect([...locs].sort()).toEqual(expected.sort());
    expect(routes.sitemapPaths).toHaveLength(55);
  });

  it('never lists /c/* capsule URLs', () => {
    expect(locs.some((l) => l.includes('/c/'))).toBe(false);
    expect(readFileSync(join(dist, 'llms.txt'), 'utf8')).not.toMatch(/countelle\.com\/c\//);
  });
});

describe('new capsule pages', () => {
  it.each([
    ['/valentine-love-notes/', "Valentine's Day Love Notes Capsule — Online, No Print Needed", 600],
    ['/14-days-of-love-notes/', "14 Days of Love Notes for Valentine's Day 2027", 1000],
  ])('%s is indexable with a unique h1 and enough body text', (route, h1, minWords) => {
    const html = readFileSync(fileFor(route), 'utf8');
    const got = tdh(html);
    expect(got.h1s).toEqual([h1]);
    expect(got.title.length).toBeLessThanOrEqual(70);
    expect(got.description.length).toBeLessThanOrEqual(160);
    expect(html).not.toMatch(/name="robots"\s+content="noindex/i);
    expect(html).toContain(`<link rel="canonical" href="https://countelle.com${route}"`);
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)![1]!
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    expect(main.split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(minWords as number);
  });

  it('library page links every category into the generator', () => {
    const html = readFileSync(fileFor('/14-days-of-love-notes/'), 'utf8');
    for (const key of ['sweet', 'funny', 'long-distance', 'coupons']) {
      expect(html).toContain(`href="/valentine-love-notes/?preset=${key}&amp;days=14"`);
    }
    expect(html.match(/class="ln-note"/g)).toHaveLength(56);
    expect(html).not.toMatch(/href="\/valentine-love-notes\/\?preset=[a-z-]+"/);
  });
});

describe('/valentines-day/ upgrade', () => {
  const html = readFileSync(fileFor('/valentines-day/'), 'utf8');
  it('keeps the countdown and adds the capsule card right after it', () => {
    const countdownIdx = html.indexOf('data-countdown-summary');
    const cardIdx = html.indexOf('class="capsule-promo-card');
    const firstH2Idx = html.search(/<h2[^>]*>Valentine&#39;s Day Countdown<\/h2>|<h2[^>]*>Valentine's Day Countdown<\/h2>/);
    expect(countdownIdx).toBeGreaterThan(-1);
    expect(cardIdx).toBeGreaterThan(countdownIdx);
    expect(cardIdx).toBeLessThan(firstH2Idx);
    expect(decode(html)).toContain(
      'Turn this countdown into a 3-, 7-, or 14-day Love Notes Capsule for your partner — online, no print needed.',
    );
    expect(html).toContain('href="/valentine-love-notes/"');
  });
});

describe('no ads anywhere in the static build', () => {
  function* htmlFiles(dir: string): Generator<string> {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) yield* htmlFiles(p);
      else if (p.endsWith('.html') || p.endsWith('.js')) yield p;
    }
  }
  it('no built HTML/JS references adsbygoogle', () => {
    for (const f of htmlFiles(dist)) expect(readFileSync(f, 'utf8'), f).not.toMatch(/adsbygoogle|googlesyndication/i);
  });
  it('_headers marks /c/* noindex as defense in depth', () => {
    expect(readFileSync(join(dist, '_headers'), 'utf8')).toMatch(/\/c\/\*\s*\n\s*X-Robots-Tag: noindex, nofollow/);
  });
});

describe('legal pages', () => {
  const text = (route: string) => decode(readFileSync(fileFor(route), 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

  it('/privacy/ covers D1 storage, 2027-05-15 deletion, localStorage, Creem, and the new date', () => {
    const t = text('/privacy/');
    for (const s of ['Love Notes Capsules', 'Cloudflare D1', 'May 15, 2027', 'localStorage', 'Creem', 'Merchant of Record', 'Last updated: December 15, 2026']) {
      expect(t).toContain(s);
    }
  });

  it('/terms/ covers one-time digital payments, Creem, 14-day refunds, contact, acceptable use, and the new date', () => {
    const t = text('/terms/');
    for (const s of ['Digital Products, Payments, and Refunds', 'one-time', 'never renews', 'Creem', '14 days', 'contact@countelle.com', 'harassing', 'Last reviewed: December 15, 2026']) {
      expect(t).toContain(s);
    }
  });

  it('/authors/ typos fixed and capsule noted', () => {
    const html = readFileSync(fileFor('/authors/'), 'utf8');
    expect(html).not.toContain("Spain's<em>");
    expect(html).toMatch(/Spain's\s+<em>Estatuto/);
    expect(html).not.toMatch(/strategies—\s+without/);
    expect(html).toContain('strategies—without');
    expect(text('/authors/')).toContain('also needs no account or sign-up');
  });
});
