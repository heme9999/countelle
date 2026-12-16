/**
 * /christmas-tree/ built-page gate (runs against dist/; npm run verify builds first):
 * static HTML carries the title, all preset descriptions, the editor controls, the recipient CTA and the FAQ;
 * /christmas/ only gains a guide card between its countdown and first h2; no ads, no server calls.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from './fixtures/seo-baseline.json';
import { PRESETS, christmasSeasonYear } from '../src/lib/christmasTree/model';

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

  it('contains every preset name and description in the static HTML, buttons in order with Warm Wishes pressed', () => {
    for (const p of PRESETS) {
      expect(text).toContain(p.label);
      expect(text).toContain(p.description);
    }
    const buttons = [...html.matchAll(/<button type="button" class="xt-preset" data-preset="([^"]+)" aria-pressed="(true|false)"[^>]*>\s*([^<]*?)\s*<\/button>/g)].map((m) => [m[1], m[2], decode(m[3]!)]);
    expect(buttons).toEqual([
      ['warm', 'true', 'Warm Wishes'],
      ['partner', 'false', 'For My Partner'],
      ['family', 'false', 'Family & Home'],
      ['humor', 'false', 'Holiday Humor'],
      ['newyear', 'false', '2027 New Year'],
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
    const src = readFileSync(resolve('src/pages/christmas-tree/index.astro'), 'utf8');
    expect(src).toContain("notice.hidden = result.status !== 'invalid';");
  });

  it('renders the default Warm Wishes tree as static SVG for first paint', () => {
    const preview = html.match(/<div class="xt-poster" id="xt-preview"[^>]*>([\s\S]*?)<\/div>/)![1]!;
    expect(preview).toContain('<svg');
    expect(preview).toContain('viewBox="0 0 1080 1440"');
    const svgText = [...preview.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => decode(m[1]!));
    expect(svgText).toEqual(expect.arrayContaining([`Merry Christmas ${christmasSeasonYear()}`, 'Wishing you warmth, peace & joy', 'Joy', 'Peace', 'Hugs', 'Good Health', 'Time Together', 'countelle.com/christmas-tree']));
    expect(svgText.join(' ')).not.toMatch(/Corporate|Per my last email/);
    expect(html).toContain('id="xt-title" name="title" type="text" autocomplete="off" maxlength="40" value="Merry Christmas');
  });

  it('has the editor, sharing controls, and the hidden recipient view with its CTA', () => {
    for (const id of ['xt-title', 'xt-subtitle', 'xt-line-0', 'xt-line-8', 'xt-present-0', 'xt-present-2', 'xt-download', 'xt-copy', 'xt-shared', 'xt-shared-edit']) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html.match(/name="xt-order"/g)).toHaveLength(2);
    expect(text).toContain('Download Poster Image (PNG)');
    expect(text).toContain('Copy Shareable Link');
    expect(text).toContain('Create Your Own Text Christmas Tree →');
    expect(html).toMatch(/<section class="xt-shared" id="xt-shared"[^>]*hidden/);
    expect(html.match(/data-preset="/g)).toHaveLength(6);
  });

  it('has the optional Quick personalize field at the top of the editor, with the owner placeholder', () => {
    const editor = html.slice(html.indexOf('id="xt-form"'));
    expect(editor.indexOf('id="xt-name"')).toBeGreaterThan(-1);
    expect(editor.indexOf('id="xt-name"')).toBeLessThan(editor.indexOf('id="xt-title"'));
    expect(html).toMatch(/<input class="xt-input" id="xt-name" type="text" autocomplete="off" maxlength="\d+" placeholder="e\.g\. For Mom, Sarah, or Alex"/);
    expect(text).toContain('Quick personalize (optional)');
    // The name field has no name= attribute: it never ends up in the link, only the subtitle it writes does.
    expect(html).not.toMatch(/id="xt-name"[^>]*\sname=/);
    // Random Preset confirms with the owner's exact wording, and only when tree lines were edited.
    const src = readFileSync(resolve('src/pages/christmas-tree/index.astro'), 'utf8');
    expect(src).toContain('if (linesEdited(state, year) && !window.confirm(RANDOM_CONFIRM_MESSAGE)) return;');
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
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(5);
    expect(schemas.find((s) => s['@type'] === 'WebApplication')).toBeTruthy();
    // Prose after the tool (presets + how it works + captions + FAQ).
    const prose = textOf(main.slice(main.indexOf('Five Ready-Made Presets')));
    const words = prose.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(500);
    // Cap raised 900 → 1000 in the 5-preset round (two more preset descriptions + sample lines).
    expect(words).toBeLessThanOrEqual(1000);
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
