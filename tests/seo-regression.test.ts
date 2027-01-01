/**
 * SEO regression gate. Runs against the built site in dist/ (npm run verify builds before testing).
 * - All 55 existing routes keep their exact <title>, meta description, <h1>, and every <h2> (tests/fixtures/seo-baseline.json;
 *   the 53 pre-capsule h2s were captured from origin/main 12ee6bd before the round-2 capsule fixes; the 2 capsule pages
 *   were added from origin/main 0b66132 before the /christmas-tree/ build). The 3 New Year wish card pages were added
 *   on 2026-12-26 (the 55 earlier entries are byte-identical).
 * - sitemap.xml has exactly 68 URLs (58 baseline + /christmas-tree/ + 6 FR/ES tool pages + the 3 couples quiz pages added
 *   on 2027-01-05), no params, never any /c/* URL. The FR / ES privacy pages gained an owner-authorized h2 #7 that day.
 * - No built page loads AdSense; /valentines-day/ keeps its countdown and gains the capsule card.
 * - Legal pages carry the capsule data, payment, and refund terms.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from './fixtures/seo-baseline.json';
import routes from '../src/data/routes.json';
import { PRESET_CATEGORIES } from '../src/lib/capsule/presets';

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
  const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) =>
    decode(m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()),
  );
  return { title, description, h1s, h2s };
}

/** Visible text with tags removed (no extra spaces), for label checks like "Full Unlock ($9.99)". */
function flatText(html: string): string {
  return decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '));
}

const pages = baseline.pages as Record<string, { title: string; description: string; h1: string; h2s: string[] }>;

describe('58 baseline pages: zero title / description / h1 / h2 regression', () => {
  it('baseline covers 58 routes (55 earlier + the 3 New Year wish card pages)', () => {
    expect(Object.keys(pages)).toHaveLength(58);
    expect(baseline.routeCount).toBe(58);
    for (const r of ['/new-year-card/', '/fr/carte-de-voeux-2027/', '/es/tarjeta-ano-nuevo-2027/']) expect(pages[r], r).toBeTruthy();
  });

  it.each(Object.keys(pages))('%s', (route) => {
    const html = readFileSync(fileFor(route), 'utf8');
    const got = tdh(html);
    expect(got.title).toBe(pages[route]!.title);
    expect(got.description).toBe(pages[route]!.description);
    expect(got.h1s).toEqual([pages[route]!.h1]);
    expect(got.h2s).toEqual(pages[route]!.h2s);
  });

  it('/valentines-day/ keeps "When Is Valentine\'s Day?" without a year', () => {
    expect(pages['/valentines-day/']!.h2s).toContain("When Is Valentine's Day?");
    expect(tdh(readFileSync(fileFor('/valentines-day/'), 'utf8')).h2s).not.toContain("When Is Valentine's Day 2027?");
  });
});

describe('sitemap.xml', () => {
  const xml = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

  it('has exactly 68 URLs: the 58 baseline routes + /christmas-tree/ + the 6 FR/ES tool pages + the 3 quiz pages', () => {
    expect(locs).toHaveLength(68);
    expect(new Set(locs).size).toBe(68);
    const expected = [
      ...Object.keys(pages),
      '/christmas-tree/',
      '/fr/sapin-de-noel-texte/',
      '/fr/capsule-mots-doux-saint-valentin/',
      '/fr/14-jours-de-mots-doux/',
      '/es/arbol-de-navidad-texto/',
      '/es/capsula-mensajes-san-valentin/',
      '/es/14-dias-de-mensajes-de-amor/',
      '/couples-quiz/',
      '/fr/quiz-couple-saint-valentin/',
      '/es/test-pareja-san-valentin/',
    ].map((p) => `https://countelle.com${p}`);
    expect([...locs].sort()).toEqual(expected.sort());
    expect(routes.sitemapPaths).toHaveLength(68);
  });

  it('never lists parameter URLs (e.g. ?tree=)', () => {
    expect(locs.some((l) => l.includes('?') || l.includes('#'))).toBe(false);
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

  it('library page links every category into the generator with #preset= hash links (no ?preset=)', () => {
    const html = readFileSync(fileFor('/14-days-of-love-notes/'), 'utf8');
    for (const key of ['sweet', 'funny', 'long-distance', 'coupons']) {
      expect(html).toContain(`href="/valentine-love-notes/#preset=${key}&amp;days=14"`);
    }
    expect(html.match(/class="ln-note"/g)).toHaveLength(56);
    expect(html).not.toContain('?preset=');
  });

  it('library page has the "Love Notes Ideas and Examples" h2 and all 56 notes in the static HTML', () => {
    const html = readFileSync(fileFor('/14-days-of-love-notes/'), 'utf8');
    expect(tdh(html).h2s).toContain('Love Notes Ideas and Examples');
    const ideas = decode(html.slice(html.indexOf('Love Notes Ideas and Examples')));
    expect(ideas).toMatch(/love notes/);
    expect(ideas).toMatch(/Valentine's Day love notes/);
    const text = decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
    const all = PRESET_CATEGORIES.flatMap((c) => c.notes);
    expect(all).toHaveLength(56);
    for (const n of all) expect(text).toContain(n.message);
  });
});

describe('/valentine-love-notes/ generator (fixes 1–3)', () => {
  const html = readFileSync(fileFor('/valentine-love-notes/'), 'utf8');
  const text = flatText(html);

  it('defaults to the free 3-day capsule', () => {
    const radios = html.match(/<input[^>]*name="lc-duration"[^>]*>/g)!;
    expect(radios).toHaveLength(3);
    const checked = radios.filter((r) => /\schecked\b/.test(r));
    expect(checked).toHaveLength(1);
    expect(checked[0]).toContain('value="3"');
    expect(text).toContain('The 3-day capsule is free');
  });

  it('labels durations and themes with Free / Full Unlock ($9.99)', () => {
    for (const label of ['3 Days · Free', '7 Days · Full Unlock ($9.99)', '14 Days · Full Unlock ($9.99)', 'Included in $9.99 Unlock']) {
      expect(text).toContain(label);
    }
    expect(text.match(/Included in \$9\.99 Unlock/g)).toHaveLength(3);
  });

  it('shows custom link + PIN fields, Full Unlock badges, and a keepsake card thumbnail before payment', () => {
    expect(html).toContain('id="lc-slug"');
    expect(html).toContain('id="lc-pin"');
    expect(text).toContain('Full Unlock ($9.99)');
    expect(html).toContain('class="lc-keepsake-card"');
    expect(text).toContain('Printable 300-DPI Keepsake Card');
    // Per-note Song Link and Date Night Coupon inputs are rendered by the bundled script from the #lc-i18n strings.
    const runtime = JSON.parse(html.match(/<script type="application\/json" id="lc-i18n">([\s\S]*?)<\/script>/)?.[1] ?? '{}');
    expect(runtime.songLabel).toBe('Song Link (Spotify/YouTube)');
    expect(runtime.couponLabel).toBe('Date Night Coupon');
  });

  it('after creation offers share link, manage link, recovery code, copy-all, email backup, and share buttons', () => {
    for (const id of ['lc-share', 'lc-manage', 'lc-pass', 'lc-copy-all', 'lc-email-backup', 'lc-native-share', 'lc-whatsapp', 'lc-sms', 'lc-ics']) {
      expect(html).toContain(`id="${id}"`);
    }
    for (const label of ['Share Link', 'Manage Link', '3-Word Recovery Code', '1-Click Copy All', 'Email Backup to Myself', 'Copy Link', 'WhatsApp', 'SMS']) {
      expect(text).toContain(label);
    }
  });
});

describe('global footer and contrast', () => {
  it('every page shows "© <year> Countelle" with spaces', () => {
    const year = new Date().getFullYear();
    for (const route of routes.sitemapPaths) {
      const html = readFileSync(fileFor(route), 'utf8');
      expect(html, route).toContain(`© ${year} Countelle`);
      expect(html.replace(/<[^>]+>/g, ''), route).not.toMatch(/©\d{4}Countelle/);
    }
    expect(readFileSync(fileFor('/'), 'utf8')).not.toContain('©2026Countelle');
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
      // Card copy replaced by the above-the-fold round (owner spec 2026-12-16); see tests/fold-cta.test.ts.
      'Turn this countdown into a daily unlockable love-note capsule for your partner—online, no print needed.',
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
  it('_headers marks /c/* noindex + no-referrer as defense in depth', () => {
    const headers = readFileSync(join(dist, '_headers'), 'utf8');
    const block = headers.match(/^\/c\/\*\n((?:[ \t]+.*\n?)*)/m)![1]!;
    expect(block).toMatch(/X-Robots-Tag: noindex, nofollow/);
    // Detach the site-wide strict-origin-when-cross-origin so /c/* sends exactly one value.
    expect(block).toMatch(/! Referrer-Policy\n\s*Referrer-Policy: no-referrer\b/);
  });
  it('robots.txt never blocks /c/ (crawlers must see the noindex); /api/ is disallowed', () => {
    const robots = readFileSync(join(dist, 'robots.txt'), 'utf8');
    expect(robots).not.toMatch(/Disallow:\s*\/c\//i);
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('Sitemap: https://countelle.com/sitemap.xml');
  });
});

describe('legal pages', () => {
  const text = (route: string) => decode(readFileSync(fileFor(route), 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

  it('/privacy/ covers D1 storage, 2027-05-15 deletion, localStorage, Creem, and the new date', () => {
    const t = text('/privacy/');
    for (const s of ['Love Notes Capsules', 'Cloudflare D1', 'May 15, 2027', 'localStorage', 'Creem', 'Merchant of Record', '$9.99', '14-day', 'Last updated: December 25, 2026']) {
      expect(t).toContain(s);
    }
  });

  it('/terms/ covers one-time digital payments, Creem, 14-day refunds, contact, acceptable use, and the new date', () => {
    const t = text('/terms/');
    for (const s of ['Digital Products, Payments, and Refunds', 'one-time', '$9.99', 'never renews', 'Creem', '14 days', 'May 15, 2027', 'contact@countelle.com', 'harassing', 'Last reviewed: December 15, 2026']) {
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
