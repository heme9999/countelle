#!/usr/bin/env node
/**
 * Above-the-fold check for /christmas/ and /valentines-day/ (owner spec 2026-12-16).
 *
 * Serves dist/ on a local port (or uses FOLD_BASE_URL, e.g. https://countelle.com after deploy) and, in headless
 * Chromium, asserts at 1440x900, 1366x768 and 390x844 that the visible CTA's getBoundingClientRect().bottom
 * <= window.innerHeight, and at 390x844 that all 4 countdown tiles are fully inside the viewport.
 *
 * Usage: npm run build && node scripts/check-fold.mjs [--screenshots /tmp]
 * Browser: system Google Chrome (channel "chrome"); override with CHROME_PATH=/path/to/chrome.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const dist = resolve('dist');
const args = process.argv.slice(2);
const shotDir = args.includes('--screenshots') ? args[args.indexOf('--screenshots') + 1] : null;

const PAGES = [
  { slug: 'christmas', path: '/christmas/', href: '/christmas-tree/' },
  { slug: 'valentines', path: '/valentines-day/', href: '/valentine-love-notes/' },
];
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 390, height: 844, mobile: true },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

function serveDist() {
  const server = createServer(async (req, res) => {
    try {
      let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
      let f = join(dist, p);
      if (!f.startsWith(dist)) throw new Error('outside dist');
      if ((await stat(f).catch(() => null))?.isDirectory()) f = join(f, 'index.html');
      const body = await readFile(f);
      res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

const server = process.env.FOLD_BASE_URL ? null : await serveDist();
const base = process.env.FOLD_BASE_URL ?? `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);

let failed = 0;
const rows = [];
try {
  for (const pg of PAGES) {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.mobile ? 2 : 1,
        isMobile: !!vp.mobile,
        hasTouch: !!vp.mobile,
        reducedMotion: 'reduce',
      });
      const page = await ctx.newPage();
      await page.goto(base + pg.path, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts?.ready);
      const m = await page.evaluate((href) => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
        };
        const ctas = [...document.querySelectorAll(`main a[href="${href}"]`)].filter(visible);
        const first = ctas.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
        const card = first?.closest('[data-fold-cta]') ?? first;
        const tiles = [...document.querySelectorAll('main .countdown-tile')].map((t) => {
          const r = t.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        });
        return {
          innerHeight: window.innerHeight,
          innerWidth: window.innerWidth,
          scrollY: window.scrollY,
          ctaText: first?.textContent.replace(/\s+/g, ' ').trim() ?? null,
          ctaBottom: first?.getBoundingClientRect().bottom ?? null,
          ctaHeight: first?.getBoundingClientRect().height ?? null,
          // Single full line: no overflow, and every text fragment shares one line box.
          ctaTruncated: first
            ? first.scrollWidth > first.clientWidth ||
              (() => {
                const range = document.createRange();
                range.selectNodeContents(first);
                return new Set([...range.getClientRects()].map((r) => Math.round(r.bottom))).size > 1;
              })()
            : null,
          cardBottom: card?.getBoundingClientRect().bottom ?? null,
          cardHeight: card?.getBoundingClientRect().height ?? null,
          visibleCtas: ctas.length,
          tiles,
        };
      }, pg.href);
      const problems = [];
      if (m.ctaBottom == null) problems.push('no visible CTA link');
      else {
        if (m.ctaBottom > m.innerHeight) problems.push(`CTA bottom ${m.ctaBottom} > ${m.innerHeight}`);
        if (m.cardBottom > m.innerHeight) problems.push(`CTA card bottom ${m.cardBottom} > ${m.innerHeight}`);
      }
      if (m.visibleCtas !== 1) problems.push(`${m.visibleCtas} visible CTA links (want 1)`);
      if (vp.mobile) {
        if (m.tiles.length !== 4) problems.push(`${m.tiles.length} countdown tiles`);
        m.tiles.forEach((t, i) => {
          if (t.top < 0 || t.bottom > m.innerHeight || t.left < 0 || t.right > m.innerWidth)
            problems.push(`tile ${i} not fully visible (${JSON.stringify(t)})`);
        });
        if (m.ctaHeight != null && m.ctaHeight < 44) problems.push(`mobile pill only ${m.ctaHeight}px tall`);
        if (m.ctaTruncated) problems.push('mobile pill text is clipped or wraps (not a full single line)');
      } else if (m.cardHeight > 84) problems.push(`desktop card ${m.cardHeight}px tall (> 84)`);
      if (shotDir) await page.screenshot({ path: join(shotDir, `countelle-fold-${pg.slug}-${vp.width}.png`) });
      const ok = problems.length === 0;
      if (!ok) failed++;
      rows.push(
        `${ok ? 'PASS' : 'FAIL'} ${pg.path} ${vp.width}x${vp.height}: ctaBottom=${m.ctaBottom?.toFixed(1)} ` +
          `cardBottom=${m.cardBottom?.toFixed(1)} cardHeight=${m.cardHeight?.toFixed(1)} innerHeight=${m.innerHeight}` +
          (vp.mobile ? ` tilesMaxBottom=${Math.max(...m.tiles.map((t) => t.bottom)).toFixed(1)}` : '') +
          ` cta="${m.ctaText}"` +
          (ok ? '' : `\n    ${problems.join('\n    ')}`),
      );
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server?.close();
}
console.log(rows.join('\n'));
if (failed) {
  console.error(`\n${failed} fold check(s) failed`);
  process.exit(1);
}
console.log('\nAll fold checks passed');
