#!/usr/bin/env node
/**
 * Above-the-fold check (owner specs 2026-12-16: above-fold-r1 + trilingual-r1) for 9 pages:
 * the 6 countdown pages with one CTA strip, and the 3 homepages with two tool buttons (`dual`).
 *
 * Serves dist/ on a local port (or uses FOLD_BASE_URL, e.g. https://countelle.com after deploy) and, in headless
 * Chromium, asserts at 1440x900, 1366x768 and 390x844 that the visible CTA's getBoundingClientRect().bottom
 * <= window.innerHeight, and at 390x844 that all 4 countdown tiles are fully inside the viewport.
 *
 * Also checks /new-years-eve/: both live countdowns (Dec 31 + Jan 1 midnight) in the first screen, no overflow; the
 * three New Year wish card pages: h1, Download PNG button and the top of the live poster in the first screen, no
 * horizontal overflow; and the home dual cards at 800px (tablet): no overflow, no clipped / ellipsized text.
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
  { slug: 'home', path: '/', hrefs: ['/couples-quiz/', '/valentine-love-notes/'], dual: true },
  { slug: 'fr', path: '/fr/', hrefs: ['/fr/quiz-couple-saint-valentin/', '/fr/capsule-mots-doux-saint-valentin/'], dual: true },
  { slug: 'es', path: '/es/', hrefs: ['/es/test-pareja-san-valentin/', '/es/capsula-mensajes-san-valentin/'], dual: true },
  { slug: 'christmas', path: '/christmas/', hrefs: ['/christmas-tree/'] },
  { slug: 'valentines', path: '/valentines-day/', hrefs: ['/valentine-love-notes/'] },
  { slug: 'fr-noel', path: '/fr/noel/', hrefs: ['/fr/sapin-de-noel-texte/'] },
  { slug: 'es-navidad', path: '/es/navidad/', hrefs: ['/es/arbol-de-navidad-texto/'] },
  { slug: 'fr-saint-valentin', path: '/fr/saint-valentin/', hrefs: ['/fr/capsule-mots-doux-saint-valentin/'] },
  { slug: 'es-san-valentin', path: '/es/dia-de-san-valentin/', hrefs: ['/es/capsula-mensajes-san-valentin/'] },
];
// Mobile safety margin for browser bottom toolbars on the homepages (hard limit stays innerHeight).
const MOBILE_SOFT_LIMIT = 810;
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
      const m = await page.evaluate(({ hrefs, dual }) => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
        };
        const oneLine = (el) => {
          if (el.scrollWidth > el.clientWidth) return false;
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.bottom))).size <= 1;
        };
        const ctas = hrefs.map((href) => {
          // Scoped to the CTA group: body links to the same tool further down <main> (nye-r1) are expected.
          const scope = dual ? 'main [data-fold-dual] ' : 'main [data-fold-cta] ';
          const links = [...document.querySelectorAll(`${scope}a[href="${href}"]`)].filter(visible);
          const first = links.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
          const card = dual ? first : first?.closest('[data-fold-cta]');
          const label = dual ? first?.querySelector('.fold-dual-label') : first;
          const r = first?.getBoundingClientRect();
          const cr = card?.getBoundingClientRect();
          return {
            href,
            count: links.length,
            text: first?.textContent.replace(/\s+/g, ' ').trim() ?? null,
            top: r?.top ?? null,
            bottom: r?.bottom ?? null,
            height: r?.height ?? null,
            cardBottom: cr?.bottom ?? null,
            cardHeight: cr?.height ?? null,
            singleLine: label ? oneLine(label) : null,
          };
        });
        const tiles = [...document.querySelectorAll('main .countdown-tile')].map((t) => {
          const r = t.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        });
        return { innerHeight: window.innerHeight, innerWidth: window.innerWidth, ctas, tiles };
      }, { hrefs: pg.hrefs, dual: !!pg.dual });
      const problems = [];
      for (const c of m.ctas) {
        if (c.bottom == null) {
          problems.push(`no visible CTA link to ${c.href}`);
          continue;
        }
        if (c.count !== 1) problems.push(`${c.count} visible CTA links to ${c.href} (want 1)`);
        if (c.bottom > m.innerHeight) problems.push(`CTA ${c.href} bottom ${c.bottom} > ${m.innerHeight}`);
        if (c.cardBottom > m.innerHeight) problems.push(`CTA card ${c.href} bottom ${c.cardBottom} > ${m.innerHeight}`);
        if (vp.mobile) {
          if (c.height < 44) problems.push(`mobile pill ${c.href} only ${c.height}px tall`);
          if (!c.singleLine) problems.push(`mobile pill ${c.href} text is clipped or wraps (not a full single line)`);
          if (pg.dual && c.bottom > MOBILE_SOFT_LIMIT) problems.push(`mobile pill ${c.href} bottom ${c.bottom} > ${MOBILE_SOFT_LIMIT} (toolbar margin)`);
        } else {
          if (c.cardHeight > 84) problems.push(`desktop card ${c.href} ${c.cardHeight}px tall (> 84)`);
        }
      }
      if (pg.dual && !vp.mobile && m.ctas.length === 2 && m.ctas.every((c) => c.top != null)) {
        if (Math.abs(m.ctas[0].top - m.ctas[1].top) > 2) problems.push('desktop tool cards are not side by side');
      }
      if (vp.mobile) {
        if (m.tiles.length !== 4) problems.push(`${m.tiles.length} countdown tiles`);
        m.tiles.forEach((t, i) => {
          if (t.top < 0 || t.bottom > m.innerHeight || t.left < 0 || t.right > m.innerWidth)
            problems.push(`tile ${i} not fully visible (${JSON.stringify(t)})`);
        });
      }
      if (shotDir) await page.screenshot({ path: join(shotDir, `countelle-fold-${pg.slug}-${vp.width}.png`) });
      const ok = problems.length === 0;
      if (!ok) failed++;
      const maxBottom = Math.max(...m.ctas.map((c) => c.cardBottom ?? Infinity));
      const maxCard = Math.max(...m.ctas.map((c) => c.cardHeight ?? 0));
      rows.push(
        `${ok ? 'PASS' : 'FAIL'} ${pg.path} ${vp.width}x${vp.height}: ctaMaxBottom=${maxBottom.toFixed(1)} ` +
          `cardMaxHeight=${maxCard.toFixed(1)} innerHeight=${m.innerHeight}` +
          (vp.mobile ? ` tilesMaxBottom=${Math.max(...m.tiles.map((t) => t.bottom)).toFixed(1)}` : '') +
          ` ctas=${JSON.stringify(m.ctas.map((c) => c.text))}` +
          (ok ? '' : `\n    ${problems.join('\n    ')}`),
      );
      await ctx.close();
    }
  }
  // /new-years-eve/ (owner spec nye-r1, 2026-12-17): the Dec 31 countdown and the compact Jan 1 midnight countdown
  // both sit in the first screen, stacked without overlap, with no horizontal overflow of the page or any tile.
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.mobile ? 2 : 1,
      isMobile: !!vp.mobile,
      hasTouch: !!vp.mobile,
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await page.goto(base + '/new-years-eve/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts?.ready);
    const m = await page.evaluate(() => {
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
      };
      const main = document.querySelector('main .countdown-card');
      const mid = document.querySelector('main [data-nye-midnight-root]');
      const cells = [...document.querySelectorAll('main .countdown-tile, main .nye-midnight-cell')];
      return {
        innerHeight: window.innerHeight,
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        main: main && box(main),
        mid: mid && box(mid),
        cells: cells.map((c) => ({ ...box(c), clipped: c.scrollWidth > c.clientWidth + 1 })),
        midValues: [...document.querySelectorAll('[data-nye-unit]')].map((e) => e.textContent),
      };
    });
    const problems = [];
    if (!m.main || !m.mid) problems.push('missing a countdown block');
    else {
      if (m.mid.top < m.main.bottom) problems.push(`midnight block overlaps main card (${m.mid.top} < ${m.main.bottom})`);
      if (m.mid.bottom > m.innerHeight) problems.push(`midnight block bottom ${m.mid.bottom} > ${m.innerHeight}`);
    }
    if (m.scrollWidth > m.innerWidth) problems.push(`page overflows horizontally (${m.scrollWidth} > ${m.innerWidth})`);
    if (m.cells.length !== 8) problems.push(`${m.cells.length} countdown cells (want 8)`);
    m.cells.forEach((c, i) => {
      if (c.left < 0 || c.right > m.innerWidth || c.clipped) problems.push(`cell ${i} overflows (${JSON.stringify(c)})`);
    });
    if (shotDir) await page.screenshot({ path: join(shotDir, `countelle-nye-${vp.width}.png`) });
    if (problems.length) failed++;
    rows.push(
      `${problems.length ? 'FAIL' : 'PASS'} /new-years-eve/ ${vp.width}x${vp.height}: mainBottom=${m.main?.bottom.toFixed(1)} ` +
        `midnightBottom=${m.mid?.bottom.toFixed(1)} innerHeight=${m.innerHeight} midnight=${JSON.stringify(m.midValues)}` +
        (problems.length ? `\n    ${problems.join('\n    ')}` : ''),
    );
    await ctx.close();
  }
  // 2027 New Year Wish Card Maker (2026-12-26): the tool (Download PNG + top of the poster) is in the first screen.
  const CARD_PAGES = ['/new-year-card/', '/fr/carte-de-voeux-2027/', '/es/tarjeta-ano-nuevo-2027/'];
  for (const path of CARD_PAGES) {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.mobile ? 2 : 1,
        isMobile: !!vp.mobile,
        hasTouch: !!vp.mobile,
        reducedMotion: 'reduce',
      });
      const page = await ctx.newPage();
      await page.goto(base + path, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts?.ready);
      const m = await page.evaluate(() => {
        const box = (el) => el && el.getBoundingClientRect().toJSON();
        return {
          innerHeight: window.innerHeight,
          innerWidth: window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          h1: box(document.querySelector('main h1')),
          download: box(document.getElementById('ny-download')),
          poster: box(document.getElementById('ny-preview')),
        };
      });
      const problems = [];
      if (!m.h1 || m.h1.bottom > m.innerHeight) problems.push('h1 not in the first screen');
      if (!m.download || m.download.bottom > m.innerHeight) problems.push(`Download PNG bottom ${m.download?.bottom} > ${m.innerHeight}`);
      if (!m.poster || m.poster.top > m.innerHeight - 120) problems.push(`poster top ${m.poster?.top} not in the first screen`);
      if (m.scrollWidth > m.innerWidth) problems.push(`page overflows horizontally (${m.scrollWidth} > ${m.innerWidth})`);
      const slug = path.split('/').filter(Boolean).join('-');
      if (shotDir) await page.screenshot({ path: join(shotDir, `countelle-nycard-${slug}-${vp.width}.png`) });
      if (problems.length) failed++;
      rows.push(
        `${problems.length ? 'FAIL' : 'PASS'} ${path} ${vp.width}x${vp.height}: downloadBottom=${m.download?.bottom.toFixed(1)} ` +
          `posterTop=${m.poster?.top.toFixed(1)} innerHeight=${m.innerHeight}` +
          (problems.length ? `\n    ${problems.join('\n    ')}` : ''),
      );
      await ctx.close();
    }
  }
  // Couples quiz (2027-01-05): "← Previous" must really disappear (computed display, not just the hidden attribute) on
  // Q1 and on the result screen, where a visible button would be a dead click. Plays the quiz at 390x844.
  for (const path of ['/couples-quiz/', '/fr/quiz-couple-saint-valentin/', '/es/test-pareja-san-valentin/']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await ctx.route('**/*clarity.ms/**', (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'load' });
    const backShown = () => page.evaluate(() => {
      const b = document.getElementById('cq-back');
      return !!b && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 0;
    });
    const problems = [];
    if (await backShown()) problems.push('Previous visible on question 1');
    await page.locator('.cq-q:not([hidden]) .cq-choice').first().tap();
    await page.waitForTimeout(80);
    if (!(await backShown())) problems.push('Previous not visible on question 2');
    for (let i = 1; i < 10; i++) {
      await page.locator('.cq-q:not([hidden]) .cq-choice').first().tap();
      await page.waitForTimeout(40);
    }
    const resultShown = await page.evaluate(() => getComputedStyle(document.getElementById('cq-result')).display !== 'none');
    if (!resultShown) problems.push('result screen not shown after 10 answers');
    if (await backShown()) problems.push('Previous visible on the result screen');
    const hiddenLeaks = await page.evaluate(() =>
      [...document.querySelectorAll('#cq-app [hidden]')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.id || el.className),
    );
    if (hiddenLeaks.length) problems.push(`[hidden] elements still displayed: ${hiddenLeaks.join(', ')}`);
    if (problems.length) failed++;
    rows.push(`${problems.length ? 'FAIL' : 'PASS'} ${path} 390x844 quiz back/result visibility` + (problems.length ? `\n    ${problems.join('\n    ')}` : ''));
    await ctx.close();
  }
  // Home dual cards on a tablet (800px, inside the 768–1023px wrap range): side by side, nothing overflows its card,
  // and no subtitle or label is clipped with an ellipsis.
  for (const path of ['/', '/fr/', '/es/']) {
    const ctx = await browser.newContext({ viewport: { width: 800, height: 1000 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts?.ready);
    const m = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('main [data-fold-dual] .fold-dual-card')];
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        cards: cards.map((c) => {
          const cr = c.getBoundingClientRect();
          return {
            top: cr.top,
            overflow: c.scrollWidth > c.clientWidth + 1,
            parts: [...c.querySelectorAll('.fold-dual-sub, .fold-dual-label')].map((el) => {
              const r = el.getBoundingClientRect();
              return { clipped: el.scrollWidth > el.clientWidth + 1, outside: r.left < cr.left - 1 || r.right > cr.right + 1, text: el.textContent.trim() };
            }),
          };
        }),
      };
    });
    const problems = [];
    if (m.cards.length !== 2) problems.push(`${m.cards.length} dual cards`);
    else if (Math.abs(m.cards[0].top - m.cards[1].top) > 2) problems.push('tablet cards are not side by side');
    if (m.scrollWidth > m.innerWidth) problems.push(`page overflows horizontally (${m.scrollWidth} > ${m.innerWidth})`);
    m.cards.forEach((c, i) => {
      if (c.overflow) problems.push(`card ${i} overflows`);
      for (const p of c.parts) if (p.clipped || p.outside) problems.push(`card ${i} text clipped/outside: ${p.text}`);
    });
    const slug = path === '/' ? 'home' : path.replaceAll('/', '');
    if (shotDir) {
      const nav = await page.$('main [data-fold-dual]');
      await (nav ?? page).screenshot({ path: join(shotDir, `countelle-nycard-fold-${slug}-800.png`) });
    }
    if (problems.length) failed++;
    rows.push(`${problems.length ? 'FAIL' : 'PASS'} ${path} 800x1000 dual cards` + (problems.length ? `\n    ${problems.join('\n    ')}` : ''));
    await ctx.close();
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
