/**
 * Live-preview envelope contrast gate for /valentine-love-notes/ (runs against the built dist/).
 *
 * Regression: global.css sets `p { color: var(--text) }` (#f8fafc). Without an explicit `color: inherit` inside
 * `.lc-env`, envelope text ignored --env-ink and rendered near-white on the light themes (~1.05:1).
 * This test loads the page's real built CSS into jsdom, builds an envelope per theme exactly like renderPreview()
 * (plus other text elements a future template might add), resolves the cascaded colour, and requires WCAG AA.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const dist = resolve('dist');
const pageFile = join(dist, 'valentine-love-notes', 'index.html');
if (!existsSync(pageFile)) {
  throw new Error('dist/ is missing: run `npm run build` before the preview contrast tests (npm run verify does this).');
}

const source = readFileSync(resolve('src/pages/valentine-love-notes/index.astro'), 'utf8');
const themeBlock = source.match(/const THEME_COLORS[^=]*=\s*\{([\s\S]*?)\n\s*\};/)?.[1] ?? '';
const THEMES = [...themeBlock.matchAll(/'([a-z-]+)':\s*\{\s*bg:\s*'(#[0-9a-f]{6})',\s*ink:\s*'(#[0-9a-f]{6})',\s*accent:\s*'(#[0-9a-f]{6})'/gi)].map(
  (m) => ({ id: m[1]!, bg: m[2]!, ink: m[3]!, accent: m[4]! }),
);

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** Resolve var(--x, fallback) chains against the element's inherited custom properties. */
function resolveVars(value: string, cs: CSSStyleDeclaration, depth = 0): string {
  if (depth > 10) throw new Error(`var() recursion too deep: ${value}`);
  const m = value.match(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/);
  if (!m) return value.trim();
  const custom = cs.getPropertyValue(m[1]!).trim();
  const replacement = custom || (m[2] ?? '').trim();
  return resolveVars(value.replace(m[0], replacement), cs, depth + 1);
}

// Load the built page with its real stylesheets inlined (jsdom does not fetch <link> files).
const html = readFileSync(pageFile, 'utf8');
const cssHrefs = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g), ...html.matchAll(/<link[^>]+href="([^"]+\.css)"[^>]+rel="stylesheet"/g)]
  .map((m) => m[1]!)
  .filter((h, i, a) => h.startsWith('/') && a.indexOf(h) === i);
const css = cssHrefs.map((h) => readFileSync(join(dist, h), 'utf8')).join('\n');
const inlineCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const dom = new JSDOM(html.replace(/<script[\s\S]*?<\/script>/gi, '').replace('</head>', `<style>${css}\n${inlineCss}</style></head>`));
const { document, getComputedStyle } = dom.window;

const TEXT_SELECTORS = ['p.day', 'p.title', 'p.msg', 'p.lc-env-coupon', 'p.lc-env-song', 'h3', 'small', 'li', 'a', 'strong', 'span'];

describe('/valentine-love-notes/ live-preview envelope contrast', () => {
  it('finds the built stylesheets, the preview container, and all 4 themes', () => {
    expect(css).toMatch(/\.lc-env/);
    expect(document.getElementById('lc-preview')?.classList.contains('lc-preview')).toBe(true);
    expect(THEMES.map((t) => t.id).sort()).toEqual(['blush-wax', 'classic-cream', 'midnight-gold', 'vintage-rose']);
  });

  it.each(THEMES)('$id: every envelope text element uses --env-ink at WCAG AA (≥ 4.5:1)', (t) => {
    const box = document.getElementById('lc-preview')!;
    const env = document.createElement('article');
    env.className = 'lc-env';
    env.style.setProperty('--env-bg', t.bg);
    env.style.setProperty('--env-ink', t.ink);
    env.style.setProperty('--env-accent', t.accent);
    env.innerHTML =
      '<p class="day">Day 1</p><p class="title">Title</p><p class="msg">Message</p>' +
      '<p class="lc-env-coupon">Date-night coupon: dinner</p><p class="lc-env-song">♫ Play our song</p>' +
      '<h3>Heading</h3><small>Small</small><ul><li>Item</li></ul><a href="#x">Link</a><strong>Bold</strong><span>Span</span>';
    box.replaceChildren(env);

    const envCs = getComputedStyle(env);
    // jsdom leaves var() in the `background` shorthand unresolved and reports background-color as transparent.
    const bgRaw = envCs.getPropertyValue('background-color').includes('var(') || envCs.backgroundColor === 'rgba(0, 0, 0, 0)' ? envCs.getPropertyValue('background') : envCs.backgroundColor;
    const bg = resolveVars(bgRaw, envCs).toLowerCase();
    expect(bg).toBe(t.bg);

    for (const sel of TEXT_SELECTORS) {
      const el = env.querySelector(sel)!;
      const cs = getComputedStyle(el);
      const color = resolveVars(cs.color, cs).toLowerCase();
      expect({ sel, color }).toEqual({ sel, color: t.ink });
      expect(contrast(color, bg), `${t.id} ${sel} ${color} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
