/**
 * Author display rules (inline-flex buttons, flex banners) beat the UA `[hidden] { display: none }` rule unless the
 * component re-asserts it. Regression for the quiz "← Previous question" button that stayed visible on Q1 and on the
 * result screen (a dead click). jsdom always hides [hidden] regardless of author CSS, so this checks the built CSS;
 * the real-browser check (computed display on Q1 / result in Chrome) lives in scripts/check-fold.mjs.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const dist = resolve('dist');
const built = existsSync(join(dist, 'couples-quiz', 'index.html'));

function cssFor(page: string): string {
  const html = readFileSync(join(dist, page, 'index.html'), 'utf8');
  const hrefs = [...html.matchAll(/<link[^>]+href="(\/[^"]+\.css)"/g)].map((m) => m[1]!);
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  return hrefs.map((h) => readFileSync(join(dist, h), 'utf8')).join('\n') + inline;
}

describe('[hidden] stays authoritative in interactive tools', () => {
  it('component sources re-assert [hidden] { display: none !important }', () => {
    expect(readFileSync('src/components/CouplesQuizTool.astro', 'utf8')).toMatch(/\.cq-app \[hidden\] \{\s*display: none !important;/);
    expect(readFileSync('src/components/CapsuleCreatorTool.astro', 'utf8')).toMatch(/\.lc-tool \[hidden\] \{\s*display: none !important;/);
  });

  it('quiz Previous button is hidden in the static HTML (Q1) and the rule ships with every quiz page', () => {
    for (const page of ['couples-quiz', 'fr/quiz-couple-saint-valentin', 'es/test-pareja-san-valentin']) {
      if (!built) continue;
      const html = readFileSync(join(dist, page, 'index.html'), 'utf8');
      expect(html, page).toMatch(/<button[^>]*id="cq-back"[^>]*\shidden[\s>]/);
      expect(html, page).toMatch(/<section[^>]*id="cq-result"[^>]*\shidden[\s>]/);
      expect(cssFor(page), page).toMatch(/\.cq-app\[data-astro-cid-[\w-]+\] \[data-astro-cid-[\w-]+\]\[hidden\]\{display:none!important\}/);
    }
  });

  it('capsule builder pages ship the same rule', () => {
    if (!built) return;
    for (const page of ['valentine-love-notes', 'fr/capsule-mots-doux-saint-valentin', 'es/capsula-mensajes-san-valentin']) {
      expect(cssFor(page), page).toMatch(/\.lc-tool\[data-astro-cid-[\w-]+\] \[data-astro-cid-[\w-]+\]\[hidden\]\{display:none!important\}/);
    }
    expect(readdirSync(join(dist, '_astro')).length).toBeGreaterThan(0);
  });
});
