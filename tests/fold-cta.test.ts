/**
 * Above-the-fold CTAs (owner specs 2026-12-16: above-fold-r1 + trilingual-r1), static-HTML gate:
 * single CTA strips on the 6 countdown pages, dual tool buttons on the 3 homepages.
 * Layout (CTA bottom <= innerHeight at 1440x900 / 1366x768 / 390x844, 4 tiles visible on 390x844) is measured in a
 * real browser by scripts/check-fold.mjs; this file pins the copy, link structure and scoping.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from './fixtures/seo-baseline.json';
import { FOLD_CTA_UI } from '../src/lib/foldCtaI18n';
import { HOME_TOOLS_UI } from '../src/lib/homeToolsI18n';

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
  ...([
    ['/fr/noel/', 'fr', 'tree', 'Compte à rebours de Noël', '🎄'],
    ['/es/navidad/', 'es', 'tree', 'Cuenta regresiva para Navidad', '🎄'],
    ['/fr/saint-valentin/', 'fr', 'capsule', 'Compte à rebours de la Saint-Valentin', '💌'],
    ['/es/dia-de-san-valentin/', 'es', 'capsule', 'Cuenta regresiva para el Día de San Valentín', '💌'],
  ] as const).map(([route, lang, kind, firstH2, emoji]) => {
    const c = FOLD_CTA_UI[lang][kind];
    return { route, href: c.href, firstH2, label: c.label, sentence: c.copy, button: c.button, emoji, pill: c.pill };
  }),
];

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

describe.each([
  ['/', 'en'],
  ['/fr/', 'fr'],
  ['/es/', 'es'],
] as const)('%s dual tool buttons', (route, lang) => {
  const html = readFileSync(route === '/' ? join(dist, 'index.html') : file(route), 'utf8');
  const ui = HOME_TOOLS_UI[lang];
  const start = html.indexOf('data-fold-dual');
  const open = html.lastIndexOf('<nav', start);
  const group = html.slice(open, html.indexOf('</nav>', start));

  it('keeps title / meta description / h1 / h2s identical to the baseline', () => {
    const want = pages[route]!;
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(want.title);
    expect(decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)![1]!)).toBe(want.description);
    expect(headings(html, 'h1')).toEqual([want.h1]);
    expect(headings(html, 'h2')).toEqual(want.h2s);
  });

  it('has exactly two tool links with the owner labels, right after the countdown, inside .fold-hero--home, no headings', () => {
    expect(html.match(/data-fold-dual/g)).toHaveLength(1);
    expect(start).toBeGreaterThan(html.indexOf('data-countdown-summary'));
    expect(start).toBeLessThan(html.indexOf('class="countdown-context-note'));
    expect(html.indexOf('class="fold-hero fold-hero--home"')).toBeGreaterThan(-1);
    expect(html.indexOf('class="fold-hero fold-hero--home"')).toBeLessThan(html.indexOf('<h1'));
    expect(group).not.toMatch(/<h[1-6]\b/);
    const links = [...group.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
    expect(links).toHaveLength(2);
    expect(links[0]![1]).toContain(`href="${ui.tree.href}"`);
    expect(links[1]![1]).toContain(`href="${ui.capsule.href}"`);
    expect(text(links[0]![2]!)).toContain(ui.tree.label);
    expect(text(links[1]![2]!)).toContain(ui.capsule.label);
    expect(links[0]![2]).toMatch(/<span[^>]*aria-hidden="true"[^>]*>💞<\/span>/);
    expect(links[1]![2]).toMatch(/<span[^>]*aria-hidden="true"[^>]*>💌<\/span>/);
  });

  it('owner labels are exact', () => {
    expect([HOME_TOOLS_UI.en.tree.label, HOME_TOOLS_UI.en.capsule.label]).toEqual(['Take the Couples Quiz →', 'Create Love Notes Capsule →']);
    expect([HOME_TOOLS_UI.fr.tree.label, HOME_TOOLS_UI.fr.capsule.label]).toEqual(['Faire le quiz de couple →', 'Créer une Capsule Saint-Valentin →']);
    expect([HOME_TOOLS_UI.es.tree.label, HOME_TOOLS_UI.es.capsule.label]).toEqual(['Hacer el test de pareja →', 'Crear Cápsula de Amor →']);
    // Valentine's Couples Quiz (owner decision, 2027-01-05 release): left card hrefs + subtitles (was the New Year card).
    expect([HOME_TOOLS_UI.en.tree.href, HOME_TOOLS_UI.fr.tree.href, HOME_TOOLS_UI.es.tree.href]).toEqual(['/couples-quiz/', '/fr/quiz-couple-saint-valentin/', '/es/test-pareja-san-valentin/']);
    expect([HOME_TOOLS_UI.en.tree.sub, HOME_TOOLS_UI.fr.tree.sub, HOME_TOOLS_UI.es.tree.sub]).toEqual([
      '10 quick questions to find your love notes style',
      '10 questions pour trouver votre style de mots doux',
      '10 preguntas para descubrir tu estilo de mensajes de amor',
    ]);
  });
});

const FOLD_ROUTES = ['/', '/fr/', '/es/', '/christmas/', '/valentines-day/', '/fr/noel/', '/es/navidad/', '/fr/saint-valentin/', '/es/dia-de-san-valentin/'];

describe('fold styles stay scoped to the nine fold pages', () => {
  it('no other baseline route references .fold-hero / data-fold-cta', () => {
    for (const route of Object.keys(pages)) {
      if (FOLD_ROUTES.includes(route)) continue;
      const html = readFileSync(route === '/' ? join(dist, 'index.html') : file(route), 'utf8');
      expect(html, route).not.toMatch(/fold-hero|data-fold-cta|fold-cta/);
    }
  });
});
