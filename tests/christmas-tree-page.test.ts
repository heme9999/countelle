/**
 * /christmas-tree/ built-page gate (runs against dist/; npm run verify builds first):
 * static HTML carries the title, all preset descriptions, the editor controls, the recipient CTA and the FAQ;
 * /christmas/ only gains a guide card between its countdown and first h2; no ads, no server calls.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from './fixtures/seo-baseline.json';
import { PRESETS, TREE_PRESETS } from '../src/lib/christmasTree/model';
import { TREE_UI, shareMessage } from '../src/lib/christmasTree/i18n';

const dist = resolve('dist');
const file = (route: string) => join(dist, route, 'index.html');
if (!existsSync(file('/christmas-tree/'))) throw new Error('dist/ is missing: run `npm run build` first.');

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const textOf = (html: string) =>
  decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
const headings = (html: string, tag: string) =>
  [...html.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi'))].map((m) => decode(m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()));

describe('/christmas-tree/ static HTML', () => {
  const html = readFileSync(file('/christmas-tree/'), 'utf8');
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)![1]!;
  const text = textOf(main);

  it('has its title, description, single h1, canonical, and is indexable', () => {
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe('Text Christmas Tree Generator — Free Shareable Tree Poster');
    const desc = decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)![1]!);
    expect(desc.length).toBeLessThanOrEqual(160);
    expect(headings(html, 'h1')).toEqual(['Text Christmas Tree Generator']);
    expect(html).toContain('<link rel="canonical" href="https://countelle.com/christmas-tree/"');
    expect(html).not.toMatch(/name="robots"\s+content="noindex/i);
  });

  it('contains every preset name and description in the static HTML, buttons in order with 2027 New Year pressed', () => {
    for (const p of PRESETS) {
      expect(text).toContain(p.label);
      expect(text).toContain(p.description);
    }
    const buttons = [...html.matchAll(/<button type="button" class="xt-preset" data-preset="([^"]+)" aria-pressed="(true|false)"[^>]*>\s*([^<]*?)\s*<\/button>/g)].map((m) => [m[1], m[2], decode(m[3]!)]);
    expect(buttons).toEqual([
      ['warm', 'false', 'Warm Wishes'],
      ['partner', 'false', 'For My Partner'],
      ['family', 'false', 'Family & Home'],
      ['humor', 'false', 'Holiday Humor'],
      ['newyear', 'true', '2027 New Year'],
      ['custom', 'false', 'Custom'],
    ]);
    // 🎲 Random Preset sits in the same row, after the preset buttons, and is not itself a preset.
    const row = html.match(/<div class="xt-presets"[^>]*>([\s\S]*?)<\/div>/)![1]!;
    expect(row.indexOf('id="xt-random"')).toBeGreaterThan(row.lastIndexOf('data-preset='));
    expect(row).toMatch(/<button type="button" class="xt-preset xt-random" id="xt-random"[^>]*>🎲 Random Preset<\/button>/);
  });

  it('has no retired preset copy and no banned commercial word in <main> text', () => {
    for (const gone of ['Corporate Survival', 'Per my last email', 'Tech & Dev', 'Corporate Holiday Tree', 'LGTM']) expect(text).not.toContain(gone);
    expect(text).not.toMatch(/\bgifts?\b/i);
  });

  it('keeps the heading hierarchy: h2s unchanged, h3s for presets and caption groups', () => {
    expect(headings(main, 'h3')).toEqual([
      'Warm Wishes',
      'For My Partner',
      'Family & Home',
      'Holiday Humor',
      '2027 New Year',
      'Custom',
      'For family and friends',
      'For your partner',
      'For a laugh with friends',
    ]);
  });

  it('hides the damaged-link notice in static HTML; the script only shows it for an invalid #tree= hash', () => {
    expect(html).toMatch(/<p id="xt-notice"[^>]*hidden/);
    const src = readFileSync(resolve('src/components/ChristmasTreeTool.astro'), 'utf8');
    expect(src).toContain("notice.hidden = result.status !== 'invalid';");
    expect(src).toContain('readTreeLocation(location.search, location.hash)');
  });

  it('renders the default 2027 New Year tree as static SVG for first paint', () => {
    const preview = html.match(/<div class="xt-poster" id="xt-preview"[^>]*>([\s\S]*?)<\/div>/)![1]!;
    expect(preview).toContain('<svg');
    expect(preview).toContain('viewBox="0 0 1080 1440"');
    const svgText = [...preview.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => decode(m[1]!));
    expect(svgText).toEqual(expect.arrayContaining(['Hello 2027', "Everything I'm wishing for you", 'Hope', 'Health', 'Good Luck', 'Peace of Mind', 'Big Wins', 'countelle.com']));
    expect(svgText.join(' ')).not.toMatch(/Corporate|Per my last email/);
    expect(html).toContain('id="xt-title" name="title" type="text" autocomplete="off" maxlength="40" value="Hello 2027"');
  });

  it('has the editor, sharing controls, and the hidden recipient view with its CTA', () => {
    for (const id of ['xt-title', 'xt-subtitle', 'xt-line-0', 'xt-line-8', 'xt-present-0', 'xt-present-2', 'xt-download', 'xt-copy', 'xt-share', 'xt-shared', 'xt-shared-edit']) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html.match(/name="xt-order"/g)).toHaveLength(2);
    expect(text).toContain('Download Poster (PNG)');
    expect(text).toContain('Copy Link');
    expect(text).toContain('Create Your Own Text Christmas Tree →');
    expect(html).toMatch(/<section class="xt-shared" id="xt-shared"[^>]*hidden/);
    expect(html.match(/data-preset="/g)).toHaveLength(6);
  });

  it('has optional To / From fields at the top of the editor (no more subtitle-rewriting Quick personalize)', () => {
    const editor = html.slice(html.indexOf('id="xt-form"'));
    expect(editor.indexOf('id="xt-to"')).toBeGreaterThan(-1);
    expect(editor.indexOf('id="xt-to"')).toBeLessThan(editor.indexOf('id="xt-from"'));
    expect(editor.indexOf('id="xt-from"')).toBeLessThan(editor.indexOf('id="xt-title"'));
    expect(html).not.toContain('id="xt-name"');
    expect(text).toContain('To (optional)');
    expect(text).toContain('From (optional)');
    expect(html).toMatch(/id="xt-to"[^>]*placeholder="e\.g\. Mom, Sarah, or Alex"/);
    expect(TREE_UI.en.whatsapp).toBe('Share on WhatsApp');
    // Random Preset confirms with the owner's exact wording, and only when tree lines were edited.
    const src = readFileSync(resolve('src/components/ChristmasTreeTool.astro'), 'utf8');
    expect(src).toContain('if (linesEdited(state, year) && !window.confirm(ui.randomConfirm)) return;');
    expect(TREE_UI.en.runtime.randomConfirm).toBe('Replace your current tree text with this preset?');
  });

  it('has an FAQ (h2 + details matching FAQPage JSON-LD) and ~500–600+ words of static copy', () => {
    expect(headings(html, 'h2')).toEqual([
      'Five Ready-Made Presets',
      'How the Text Christmas Tree Generator Works',
      'Caption Ideas for Your Tree',
      'Frequently Asked Questions',
    ]);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!));
    const faq = schemas.find((s) => s['@type'] === 'FAQPage');
    expect(faq.mainEntity.length).toBe((html.match(/<details\b/g) ?? []).length);
    expect(faq.mainEntity.length).toBe(8);
    expect(schemas.find((s) => s['@type'] === 'WebApplication')).toBeTruthy();
    // Prose after the tool (presets + how it works + captions + FAQ).
    const prose = textOf(main.slice(main.indexOf('Five Ready-Made Presets')));
    const words = prose.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(500);
    // Cap raised 900 → 1000 in the 5-preset round, → 1150 in r4 (To/From + digital card FAQs).
    expect(words).toBeLessThanOrEqual(1150);
  });

  it('loads no ads and its script never calls a server or stores data', () => {
    expect(html).not.toMatch(/adsbygoogle|googlesyndication/i);
    const scripts = [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map((m) => readFileSync(join(dist, m[1]!), 'utf8'));
    const inline = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1]!);
    const js = [...scripts, ...inline].join('\n');
    expect(js).toContain('tree');
    expect(js).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|localStorage|adsbygoogle/);
    expect(js).not.toMatch(/\.innerHTML\s*=|insertAdjacentHTML/);
  });
});

describe.each([
  ['fr', '/fr/sapin-de-noel-texte/', 'Générateur de Sapin de Noël Texte', 'Générateur de Sapin de Noël Texte — Affiche Gratuite', 'Cap sur 2027', 'Meilleurs vœux de Noël'],
  ['es', '/es/arbol-de-navidad-texto/', 'Generador de Árbol de Navidad de Texto', 'Generador de Árbol de Navidad de Texto — Póster Gratis', 'Bienvenido 2027', 'Con los mejores deseos'],
] as const)('%s tree page static HTML', (lang, route, h1, title, defaultTitle, wish) => {
  const html = readFileSync(file(route), 'utf8');
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)![1]!;
  const text = textOf(main);

  it('is indexable with its own title, h1, lang and symmetric hreflang', () => {
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(title);
    expect(headings(html, 'h1')).toEqual([h1]);
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toContain(`<link rel="canonical" href="https://countelle.com${route}"`);
    expect(html).not.toMatch(/name="robots"/i);
    for (const [hl, href] of [['en', '/christmas-tree/'], ['fr', '/fr/sapin-de-noel-texte/'], ['es', '/es/arbol-de-navidad-texto/'], ['x-default', '/christmas-tree/']]) {
      expect(html).toContain(`<link rel="alternate" hreflang="${hl}" href="https://countelle.com${href}">`);
    }
  });

  it('renders the localized tool: presets, To/From, buttons, static SVG of the default 2027 New Year preset', () => {
    const flat = (v: string) => v.replace(/\s+/g, ' ');
    for (const p of TREE_PRESETS[lang]) {
      expect(text).toContain(flat(p.label));
      expect(text).toContain(flat(p.description));
    }
    const t = TREE_UI[lang];
    for (const s of [t.download, t.copy, t.share, t.toLabel, t.fromLabel, t.random, t.createOwn, t.step1, t.step2, t.step3, t.emptyNote, t.howTitle, t.previewUp]) expect(text).toContain(flat(s));
    const preview = html.match(/<div class="xt-poster" id="xt-preview"[^>]*>([\s\S]*?)<\/div>/)![1]!;
    const svgText = [...preview.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => decode(m[1]!));
    expect(svgText).toEqual(expect.arrayContaining([defaultTitle, wish, 'countelle.com']));
    const pressed = [...html.matchAll(/data-preset="([^"]+)" aria-pressed="true"/g)].map((m) => m[1]);
    expect(pressed).toEqual(['newyear']);
    expect(html).toContain(`data-lang="${lang}" data-path="${route}"`);
    expect(text).not.toMatch(/\b(gifts?|cadeaux?|regalos?)\b/i);
    expect(html).not.toMatch(/adsbygoogle|googlesyndication/i);
  });

  it('has prose sections and an FAQ that matches its FAQPage JSON-LD', () => {
    expect(headings(html, 'h2').length).toBeGreaterThanOrEqual(4);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!));
    const faq = schemas.find((s) => s['@type'] === 'FAQPage');
    expect(faq.inLanguage).toBe(lang);
    expect(faq.mainEntity.length).toBe((html.match(/<details\b/g) ?? []).length);
    expect(text.split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(500);
  });
});

// ---------- Owner r4 (2026-12-17): P1/P2 fix round ----------
const TREE_PAGES = [
  ['en', '/christmas-tree/'],
  ['fr', '/fr/sapin-de-noel-texte/'],
  ['es', '/es/arbol-de-navidad-texto/'],
] as const;
const treeHtml = (route: string) => readFileSync(file(route), 'utf8');
const faqSchemaOf = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!)).find((s) => s['@type'] === 'FAQPage');

describe('r4: the three tree pages stay aligned', () => {
  it('have the same number of FAQ entries (8) in HTML and JSON-LD', () => {
    const counts = TREE_PAGES.map(([, route]) => {
      const html = treeHtml(route);
      expect(faqSchemaOf(html).mainEntity.length).toBe((html.match(/<details\b/g) ?? []).length);
      return faqSchemaOf(html).mainEntity.length;
    });
    expect(counts).toEqual([8, 8, 8]);
  });

  it('have aligned FAQ topics: EN To/From signature, FR/ES emoji & special characters, all a digital-card entry', () => {
    const q = (route: string) => faqSchemaOf(treeHtml(route)).mainEntity.map((e: { name: string }) => e.name);
    expect(q('/christmas-tree/')[2]).toMatch(/To and From/);
    expect(q('/fr/sapin-de-noel-texte/')[4]).toMatch(/emoji/);
    expect(q('/es/arbol-de-navidad-texto/')[4]).toMatch(/emojis/);
    expect(q('/christmas-tree/')[6]).toMatch(/digital Christmas card/);
    expect(q('/fr/sapin-de-noel-texte/')[6]).toMatch(/carte de Noël numérique/);
    expect(q('/es/arbol-de-navidad-texto/')[6]).toMatch(/tarjeta de Navidad digital/);
  });

  it.each(TREE_PAGES)('%s: buttons Copy Link (primary) → Share → Download Poster (outline), same ids and order', (lang, route) => {
    const html = treeHtml(route);
    const row = html.match(/<div class="xt-actions" id="xt-actions"[^>]*>([\s\S]*?)<\/div>/)![1]!;
    const btns = [...row.matchAll(/<button type="button" class="([^"]+)" id="([^"]+)"[^>]*>([^<]*)<\/button>/g)].map((m) => [m[2], m[1], decode(m[3]!)]);
    const t = TREE_UI[lang];
    expect(btns).toEqual([
      ['xt-copy', 'xt-btn xt-btn-primary', t.copy],
      ['xt-share', 'xt-btn', t.share],
      ['xt-download', 'xt-btn xt-btn-outline', t.download],
    ]);
  });

  it.each(TREE_PAGES)('%s: digital-card copy in the lead paragraph, body and FAQ — never in title / meta / h1', (lang, route) => {
    const html = treeHtml(route);
    const phrase = { en: 'digital Christmas card', fr: 'carte de Noël numérique', es: 'tarjeta de Navidad digital' }[lang];
    const lead = decode(html.match(/<p class="lead">([\s\S]*?)<\/p>/)![1]!.replace(/\s+/g, ' '));
    expect(lead).toContain(phrase);
    if (lang === 'en') expect(lead).toContain('printable & shareable digital Christmas card');
    else if (lang === 'fr') expect(lead).toContain('carte de Noël numérique à partager');
    else expect(lead).toContain('tarjeta de Navidad digital para compartir');
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head.match(/<title>[^<]*<\/title>/)![0]).not.toContain(phrase);
    expect(head.match(/<meta name="description" content="[^"]*"/)![0]).not.toContain(phrase);
    expect(headings(html, 'h1').join(' ')).not.toContain(phrase);
    const body = textOf(html.slice(html.indexOf('</h2>')));
    expect(body.split(phrase).length).toBeGreaterThanOrEqual(3); // body paragraph + FAQ
  });

  it.each(TREE_PAGES)('%s: three step labels as bold legends (no new h2/h3), soft counters, privacy box, sticky bar', (lang, route) => {
    const html = treeHtml(route);
    const t = TREE_UI[lang];
    const legends = [...html.matchAll(/<legend class="xt-step-label"[^>]*>([^<]*)<\/legend>/g)].map((m) => decode(m[1]!));
    expect(legends).toEqual([t.step1, t.step2, t.step3]);
    const app = html.slice(html.indexOf('id="xt-app"'), html.indexOf('id="xt-shared"'));
    expect(app).not.toMatch(/<h[1-6]\b/);
    // Step 1 holds the presets + To/From + title/subtitle; Step 2 the 9 lines; Step 3 the 3 presents.
    const step = (n: number) => html.slice(html.indexOf(`id="xt-step-${n}"`), html.indexOf('</fieldset>', html.indexOf(`id="xt-step-${n}"`)));
    for (const id of ['data-preset="warm"', 'id="xt-random"', 'id="xt-to"', 'id="xt-from"', 'id="xt-title"', 'id="xt-subtitle"']) expect(step(1)).toContain(id);
    expect(step(2).match(/id="xt-line-\d"/g)).toHaveLength(9);
    expect(step(3).match(/id="xt-present-\d"/g)).toHaveLength(3);
    // Counters "n/recommended": per-tier for lines (8 … 50), 12 for presents; hard caps unchanged (maxlength 50 / 14).
    const lineMax = [...step(2).matchAll(/data-count-for="xt-line-\d" data-max="(\d+)"[^>]*>(\d+)\/(\d+)</g)].map((m) => [Number(m[1]), Number(m[3])]);
    expect(lineMax.map(([a]) => a)).toEqual([8, 13, 19, 24, 30, 36, 41, 47, 50]);
    expect(lineMax.every(([a, b]) => a === b)).toBe(true);
    expect([...step(3).matchAll(/data-max="(\d+)"/g)].map((m) => m[1])).toEqual(['12', '12', '12']);
    expect(step(2).match(/maxlength="50"/g)).toHaveLength(9);
    expect(step(3).match(/maxlength="14"/g)).toHaveLength(3);
    // Privacy box below the editor.
    const how = html.match(/<aside class="xt-how"[\s\S]*?<\/aside>/)![0];
    expect(html.indexOf('class="xt-how"')).toBeGreaterThan(html.indexOf('id="xt-actions"'));
    for (const item of t.howItems) expect(decode(how)).toContain(item);
    expect(decode(how)).toContain('?tree=');
    // Sticky bar: hidden in static HTML, localized, Preview ↑ then primary Copy Link.
    const sticky = html.match(/<div class="xt-sticky" id="xt-sticky"[^>]*hidden[^>]*>([\s\S]*?)<\/div>/)![1]!;
    expect(decode(sticky)).toMatch(new RegExp(`${t.previewUp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*${t.copy}`));
    expect(html).toMatch(/<p class="xt-empty-note" id="xt-empty-note" role="status" hidden>/);
  });

  it('client script: IntersectionObserver on the live tree, footer hides the bar, safe-area padding, empty tree disables 3 buttons', () => {
    const src = readFileSync(resolve('src/components/ChristmasTreeTool.astro'), 'utf8');
    expect(src).toContain('new IntersectionObserver(');
    expect(src).toContain('io.observe(preview);');
    expect(src).toContain("document.querySelector('footer.site-footer')");
    expect(src).toContain('!seen.footer');
    expect(src).toContain("window.matchMedia('(max-width: 767px)')");
    expect(src).toContain('env(safe-area-inset-bottom)');
    expect(src).toContain("behavior: reduce ? 'auto' : 'smooth'");
    expect(src).toContain('for (const b of [copyBtn, shareBtn, downloadBtn, stickyCopy]) b.disabled = empty;');
    expect(src).toContain('return s.lines.every((l) => !l.trim());');
  });
});

describe('r4: share text', () => {
  it.each([
    ['en', 'Merry Christmas 2026! 🎄 I made you a text Christmas tree: https://countelle.com/christmas-tree/#x'],
    ['fr', 'Joyeux Noël 2026\u00a0! 🎄 Je t’ai préparé un sapin de Noël en texte\u00a0: https://countelle.com/christmas-tree/#x'],
    ['es', '¡Feliz Navidad 2026! 🎄 Te hice un árbol de Navidad de texto: https://countelle.com/christmas-tree/#x'],
  ] as const)('%s greeting has a space before the year and before the link', (lang, want) => {
    expect(shareMessage(TREE_UI[lang].runtime, 2026, 'https://countelle.com/christmas-tree/#x')).toBe(want);
    expect(shareMessage(TREE_UI[lang].runtime, 2026)).not.toMatch(/(Christmas|Noël|Navidad)20/);
  });

  it.each(TREE_PAGES)('%s: no glued "Christmas2026" / "Noël2026" / "Navidad2026" anywhere in the built page', (_lang, route) => {
    expect(textOf(treeHtml(route))).not.toMatch(/(Christmas|Noël|Navidad)\d{4}/);
  });
});

describe('r4: /guides/ tree entry (body only)', () => {
  const html = readFileSync(file('/guides/'), 'utf8');
  const want = (baseline.pages as Record<string, { title: string; description: string; h1: string; h2s: string[] }>)['/guides/']!;

  it('keeps title / description / h1 / h2s identical to the baseline', () => {
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(want.title);
    expect(decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)![1]!)).toBe(want.description);
    expect(headings(html, 'h1')).toEqual([want.h1]);
    expect(headings(html, 'h2')).toEqual(want.h2s);
  });

  it('lists the tree tool in EN, FR and ES', () => {
    const card = html.match(/<aside class="guide-tool-card[\s\S]*?<\/aside>/)![0];
    expect(card).toContain('href="/christmas-tree/"');
    expect(card).toContain('href="/fr/sapin-de-noel-texte/"');
    expect(card).toContain('href="/es/arbol-de-navidad-texto/"');
    const t = decode(card);
    for (const name of ['Text Christmas Tree Generator', 'Sapin de Noël en Texte', 'Árbol de Navidad de Texto']) expect(t).toContain(name);
    expect(card).not.toMatch(/<h[1-6]\b/);
  });
});

describe('/christmas/ guide card (additive only)', () => {
  const html = readFileSync(file('/christmas/'), 'utf8');
  const want = (baseline.pages as Record<string, { title: string; description: string; h1: string; h2s: string[] }>)['/christmas/']!;

  it('keeps title / description / h1 / h2s identical to the baseline', () => {
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(want.title);
    expect(decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)![1]!)).toBe(want.description);
    expect(headings(html, 'h1')).toEqual([want.h1]);
    expect(headings(html, 'h2')).toEqual(want.h2s);
  });

  it('adds one card linking to /christmas-tree/ right after the countdown, before the first h2', () => {
    const card = html.indexOf('class="tree-guide-card');
    expect(html.match(/class="tree-guide-card/g)).toHaveLength(1);
    expect(card).toBeGreaterThan(html.indexOf('data-countdown-summary'));
    expect(card).toBeLessThan(html.search(/<h2[^>]*>Christmas Countdown<\/h2>/));
    const cardHtml = html.slice(card, html.indexOf('</aside>', card));
    expect(cardHtml).toContain('href="/christmas-tree/"');
    expect(cardHtml).not.toMatch(/<h[1-6]\b/);
  });
});
