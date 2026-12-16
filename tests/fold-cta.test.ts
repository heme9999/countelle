/**
 * Above-the-fold CTA round for /christmas/ and /valentines-day/ (owner spec 2026-12-16), static-HTML gate.
 * Layout (CTA bottom <= innerHeight at 1440x900 / 1366x768 / 390x844, 4 tiles visible on 390x844) is measured in a
 * real browser by scripts/check-fold.mjs; this file pins the copy, link structure and scoping.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from './fixtures/seo-baseline.json';

const dist = resolve('dist');
const file = (route: string) => join(dist, route, 'index.html');
if (!existsSync(file('/christmas/'))) throw new Error('dist/ is missing: run `npm run build` first.');

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const text = (html: string) => decode(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
const headings = (html: string, tag: string) =>
  [...html.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi'))].map((m) => text(m[1]!));
const pages = baseline.pages as Record<string, { title: string; description: string; h1: string; h2s: string[] }>;

const CASES = [
  {
    route: '/christmas/',
    href: '/christmas-tree/',
    firstH2: 'Christmas Countdown',
    label: 'TEXT CHRISTMAS TREE',
    sentence: 'Turn 9 short lines into a glowing Christmas tree poster to share with family, friends, or someone special.',
    button: 'Make Your Tree →',
    emoji: '🎄',
    pill: 'Turn 9 lines into a glowing Christmas tree →',
  },
  {
    route: '/valentines-day/',
    href: '/valentine-love-notes/',
    firstH2: "Valentine's Day Countdown",
    label: 'LOVE NOTES CAPSULE',
    sentence: 'Turn this countdown into a daily unlockable love-note capsule for your partner—online, no print needed.',
    button: 'Create Capsule →',
    emoji: '💌',
    pill: 'Turn this countdown into a daily love-note capsule →',
  },
] as const;

describe.each(CASES)('$route above-the-fold CTA', (c) => {
  const html = readFileSync(file(c.route), 'utf8');
  const start = html.indexOf('data-fold-cta');
  const cardOpen = html.lastIndexOf('<', start);
  const tag = html.slice(cardOpen + 1, html.indexOf(' ', cardOpen));
  const card = html.slice(cardOpen, html.indexOf(`</${tag}>`, start));

  it('keeps title / meta description / h1 / h2s identical to the baseline', () => {
    const want = pages[c.route]!;
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(want.title);
    expect(decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)![1]!)).toBe(want.description);
    expect(headings(html, 'h1')).toEqual([want.h1]);
    expect(headings(html, 'h2')).toEqual(want.h2s);
  });

  it('has exactly one CTA card, after the countdown and before the first h2, inside .fold-hero', () => {
    expect(html.match(/data-fold-cta/g)).toHaveLength(1);
    expect(start).toBeGreaterThan(html.indexOf('data-countdown-summary'));
    expect(start).toBeLessThan(html.search(new RegExp(`<h2[^>]*>${c.firstH2.replace("'", "(?:'|&#39;)")}</h2>`)));
    expect(html.indexOf('class="fold-hero')).toBeGreaterThan(-1);
    expect(html.indexOf('class="fold-hero')).toBeLessThan(html.indexOf('<h1'));
    expect(card).not.toMatch(/<h[1-6]\b/);
  });

  it('carries the owner copy: label, desktop sentence + button, mobile pill', () => {
    const t = text(card);
    expect(t).toContain(c.label);
    expect(t).toContain(c.sentence);
    const links = [...card.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
    expect(links).toHaveLength(2);
    for (const [, attrs] of links) expect(attrs).toContain(`href="${c.href}"`);
    const button = links.find(([, a]) => a!.includes('fold-cta-button'))!;
    const pill = links.find(([, a]) => a!.includes('fold-cta-pill'))!;
    expect(text(button[2]!)).toBe(c.button);
    expect(text(pill[2]!)).toBe(`${c.emoji} ${c.pill}`);
    // Emoji is decorative: hidden from assistive tech so the pill's accessible name is just the sentence.
    expect(pill[2]).toMatch(new RegExp(`<span[^>]*aria-hidden="true"[^>]*>${c.emoji}</span>`));
  });

  it('ships the fold styles: compact desktop row and a < 768px pill-only toggle', () => {
    const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    const linked = [...html.matchAll(/<link[^>]+href="(\/_astro\/[^"]+\.css)"/g)].map((m) =>
      readFileSync(join(dist, m[1]!), 'utf8'),
    );
    const all = [css, ...linked].join('\n');
    // Minifier reorders declarations, so check each one inside the rule body.
    const row = all.match(/\.fold-hero \.fold-cta\{([^}]*)\}/)![1]!;
    for (const decl of ['display:flex', 'align-items:center', 'justify-content:space-between', 'gap:16px', 'padding:14px 20px'])
      expect(row).toContain(decl);
    const mobile = all.match(/@media \((?:max-width:\s*767\.98px|width\s*<=\s*767\.98px)\)\{([\s\S]*?\})\}/)![1]!;
    expect(mobile).toMatch(/\.fold-hero \.fold-cta-text,\s*\.fold-hero \.fold-cta-button\{display:none\}/);
    expect(mobile).toMatch(/\.fold-hero \.fold-cta-pill\{[^}]*display:block/);
  });
});

describe('fold styles stay scoped to the two pages', () => {
  it('no other baseline route references .fold-hero / data-fold-cta', () => {
    for (const route of Object.keys(pages)) {
      if (route === '/christmas/' || route === '/valentines-day/') continue;
      const html = readFileSync(route === '/' ? join(dist, 'index.html') : file(route), 'utf8');
      expect(html, route).not.toMatch(/fold-hero|data-fold-cta|fold-cta/);
    }
  });
});
