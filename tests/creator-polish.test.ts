/**
 * /valentine-love-notes/ creator-page polish round (2026-12-15):
 * - date-based duration disabling + countdown N (src/pages/valentine-love-notes/_creator.ts, local dates)
 * - Auto-Fill confirm before replacing existing notes
 * - placeholder + option sub-label contrast on the dark cards (built CSS in jsdom, like preview-contrast.test.ts)
 * - keepsake-card sentence, success-view notices, and unchanged title / meta description / h1 / h2s.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it, vi } from 'vitest';
import {
  REPLACE_CONFIRM,
  START,
  countdownText,
  daysUntilValentine,
  isPastStart,
  localIso,
  notesHaveContent,
  pickDuration,
  shouldApplyPreset,
} from '../src/pages/valentine-love-notes/_creator';

/** Local-time Date (month is 1-based here). */
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h, 0, 0);

describe('duration availability by local date', () => {
  it('start dates are the 2027 schedule', () => {
    expect(START).toEqual({ 3: '2027-02-12', 7: '2027-02-08', 14: '2027-02-01' });
  });

  it('before 2027-02-01: every length is open', () => {
    for (const now of [at(2026, 12, 15), at(2027, 1, 31, 23)]) {
      expect([3, 7, 14].map((d) => isPastStart(d as 3 | 7 | 14, now))).toEqual([false, false, false]);
    }
  });

  it('on a start day the length is still open (first note opens today)', () => {
    expect(isPastStart(14, at(2027, 2, 1, 0))).toBe(false);
    expect(isPastStart(7, at(2027, 2, 8, 23))).toBe(false);
    expect(isPastStart(3, at(2027, 2, 12, 23))).toBe(false);
  });

  it('between Feb 1 and Feb 12: 14-day closes after Feb 1, 7-day after Feb 8', () => {
    expect([3, 7, 14].map((d) => isPastStart(d as 3 | 7 | 14, at(2027, 2, 2)))).toEqual([false, false, true]);
    expect([3, 7, 14].map((d) => isPastStart(d as 3 | 7 | 14, at(2027, 2, 9)))).toEqual([false, true, true]);
    expect([3, 7, 14].map((d) => isPastStart(d as 3 | 7 | 14, at(2027, 2, 12)))).toEqual([false, true, true]);
  });

  it('after 2027-02-12: every length is closed', () => {
    for (const now of [at(2027, 2, 13, 0), at(2027, 2, 14), at(2027, 3, 1)]) {
      expect([3, 7, 14].map((d) => isPastStart(d as 3 | 7 | 14, now))).toEqual([true, true, true]);
    }
  });

  it('uses the local calendar date, not UTC', () => {
    // 23:30 local on Feb 1 is still Feb 1 locally whatever UTC says.
    expect(localIso(at(2027, 2, 1, 23))).toBe('2027-02-01');
    expect(isPastStart(14, new Date(2027, 1, 1, 23, 30))).toBe(false);
  });

  it('pickDuration keeps an open request and falls back to the longest shorter open length', () => {
    expect(pickDuration(14, at(2027, 1, 10))).toBe(14);
    expect(pickDuration(14, at(2027, 2, 3))).toBe(7);
    expect(pickDuration(14, at(2027, 2, 10))).toBe(3);
    expect(pickDuration(7, at(2027, 2, 10))).toBe(3);
    expect(pickDuration(3, at(2027, 2, 10))).toBe(3);
    expect(pickDuration(14, at(2027, 2, 13))).toBeNull();
  });
});

describe('countdown N', () => {
  it('counts whole local days until 2027-02-14', () => {
    expect(daysUntilValentine(at(2026, 12, 15))).toBe(61);
    expect(daysUntilValentine(at(2026, 12, 15, 0))).toBe(61);
    expect(daysUntilValentine(at(2026, 12, 15, 23))).toBe(61);
    expect(daysUntilValentine(at(2027, 2, 1))).toBe(13);
    expect(daysUntilValentine(at(2027, 2, 13))).toBe(1);
    expect(daysUntilValentine(at(2027, 2, 14))).toBe(0);
    expect(daysUntilValentine(at(2027, 2, 15))).toBe(-1);
  });

  it('is correct across the March DST-free winter and year boundary', () => {
    expect(daysUntilValentine(at(2026, 12, 31))).toBe(45);
    expect(daysUntilValentine(at(2027, 1, 1))).toBe(44);
  });

  it('renders the owner-specified sentence', () => {
    expect(countdownText(at(2026, 12, 15))).toBe(
      "61 days until Valentine's Day — start by Feb 1 for 14-day, Feb 8 for 7-day, or Feb 12 for 3-day.",
    );
    expect(countdownText(at(2027, 2, 13))).toMatch(/^1 day until Valentine's Day — /);
    expect(countdownText(at(2027, 2, 14))).toMatch(/^Today is Valentine's Day/);
    expect(countdownText(at(2027, 3, 1))).toMatch(/has passed/);
  });

  it('uses the mocked system clock when called with new Date()', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(at(2027, 2, 4));
      expect(daysUntilValentine(new Date())).toBe(10);
      expect(isPastStart(14, new Date())).toBe(true);
      expect(isPastStart(7, new Date())).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Auto-Fill confirm', () => {
  const empty = [
    { title: '', message: '' },
    { title: '  ', message: '\n' },
  ];
  const filled = [
    { title: '', message: '' },
    { title: '', message: 'I love you' },
  ];

  it('detects user content in a title or body', () => {
    expect(notesHaveContent(empty)).toBe(false);
    expect(notesHaveContent(filled)).toBe(true);
    expect(notesHaveContent([{ title: 'Hi', message: '' }])).toBe(true);
    expect(notesHaveContent([])).toBe(false);
  });

  it('non-empty notes → confirm with the exact prompt; cancel keeps content', () => {
    const confirmFn = vi.fn(() => false);
    expect(shouldApplyPreset(filled, confirmFn)).toBe(false);
    expect(confirmFn).toHaveBeenCalledTimes(1);
    expect(confirmFn).toHaveBeenCalledWith('Replace your existing notes with this preset?');
    expect(REPLACE_CONFIRM).toBe('Replace your existing notes with this preset?');
  });

  it('non-empty notes → OK replaces', () => {
    const confirmFn = vi.fn(() => true);
    expect(shouldApplyPreset(filled, confirmFn)).toBe(true);
    expect(confirmFn).toHaveBeenCalledTimes(1);
  });

  it('all empty → fills without a prompt', () => {
    const confirmFn = vi.fn(() => false);
    expect(shouldApplyPreset(empty, confirmFn)).toBe(true);
    expect(confirmFn).not.toHaveBeenCalled();
  });

  it('the page script gates applyPreset on shouldApplyPreset + window.confirm', () => {
    const src = readFileSync(resolve('src/components/CapsuleCreatorTool.astro'), 'utf8');
    expect(src).toMatch(/shouldApplyPreset\(visible, \(m\) => window\.confirm\(m\), rt\.replaceConfirm\)\) return;/);
  });
});

// ---------- built page checks ----------
const dist = resolve('dist');
const pageFile = join(dist, 'valentine-love-notes', 'index.html');
if (!existsSync(pageFile)) {
  throw new Error('dist/ is missing: run `npm run build` before the creator polish tests (npm run verify does this).');
}
const html = readFileSync(pageFile, 'utf8');

function decode(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
const flat = decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '));

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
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
function rgbToHex(v: string): string {
  const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return v.trim().toLowerCase();
  return `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
}
function resolveVars(value: string, cs: CSSStyleDeclaration, depth = 0): string {
  if (depth > 10) throw new Error(`var() recursion too deep: ${value}`);
  const m = value.match(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/);
  if (!m) return value.trim();
  const custom = cs.getPropertyValue(m[1]!).trim();
  return resolveVars(value.replace(m[0], custom || (m[2] ?? '').trim()), cs, depth + 1);
}
const colorOf = (v: string, cs: CSSStyleDeclaration) => rgbToHex(resolveVars(v, cs));

const cssHrefs = [...html.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map((m) => m[1]!).filter((h, i, a) => h.startsWith('/') && a.indexOf(h) === i);
const css = cssHrefs.map((h) => readFileSync(join(dist, h), 'utf8')).join('\n');
const inlineCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const dom = new JSDOM(html.replace(/<script[\s\S]*?<\/script>/gi, '').replace('</head>', `<style>${css}\n${inlineCss}</style></head>`));
const { document, getComputedStyle } = dom.window;

function bgOf(el: Element): string {
  for (let cur: Element | null = el; cur; cur = cur.parentElement) {
    const cs = getComputedStyle(cur);
    for (const raw of [cs.getPropertyValue('background-color'), cs.getPropertyValue('background')]) {
      if (!raw || raw === 'rgba(0, 0, 0, 0)' || raw === 'transparent' || raw === 'none') continue;
      const hex = colorOf(raw, cs);
      if (/^#[0-9a-f]{6}$/.test(hex)) return hex;
    }
  }
  throw new Error('no background found');
}

describe('dark-card small text contrast (WCAG AA ≥ 4.5:1)', () => {
  it('every duration / theme option sub-label is ≥ 4.5:1 on its card, full opacity', () => {
    const subs = [...document.querySelectorAll('.lc-option .lc-option-sub')];
    expect(subs.length).toBe(7); // 3 duration + 4 theme cards
    for (const el of subs) {
      const cs = getComputedStyle(el);
      const fg = colorOf(cs.color, cs);
      const bg = bgOf(el.closest('.lc-option')!);
      expect(cs.opacity === '' || cs.opacity === '1').toBe(true);
      expect(contrast(fg, bg), `${el.textContent} ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the "Past its start date" label is ≥ 4.5:1 on its card', () => {
    const el = document.querySelector('.lc-option-past')!;
    const cs = getComputedStyle(el);
    expect(contrast(colorOf(cs.color, cs), bgOf(el.closest('.lc-option')!))).toBeGreaterThanOrEqual(4.5);
  });

  it('input / textarea ::placeholder colour is ≥ 4.5:1 on the field background, opacity 1', () => {
    const rules: CSSStyleRule[] = [];
    for (const sheet of [...document.styleSheets]) {
      for (const r of [...sheet.cssRules]) if (r instanceof dom.window.CSSStyleRule && /::placeholder/.test(r.selectorText)) rules.push(r);
    }
    const sels = rules.map((r) => r.selectorText).join(' | ');
    expect(sels).toMatch(/\.lc-tool[^|]*input::placeholder/);
    expect(sels).toMatch(/\.lc-tool[^|]*textarea::placeholder/);
    const input = document.getElementById('lc-slug')!;
    const fieldBg = bgOf(input);
    // A textarea is styled by the same rule; check against the darkest and lightest card backgrounds too.
    const rootCs = getComputedStyle(document.documentElement);
    const backgrounds = [fieldBg, colorOf('var(--surface-muted)', rootCs), colorOf('var(--surface)', rootCs)];
    for (const r of rules.filter((x) => /\.lc-tool/.test(x.selectorText))) {
      const fg = rgbToHex(r.style.color);
      expect(r.style.opacity).toBe('1');
      for (const bg of backgrounds) expect(contrast(fg, bg), `${r.selectorText} ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('copy: keepsake sentence, countdown slot, success notices', () => {
  it('has the keepsake-card sentence near the unlock card', () => {
    const note = document.getElementById('lc-keepsake-note');
    expect(note?.closest('.lc-unlock-card')).not.toBeNull();
    expect(flat).toContain(
      'Printable A4 keepsake cards are unlocked on your manage/edit page right after checkout—print or save as PDF anytime.',
    );
  });

  it('countdown is a plain <p> under the hero subtitle (no new heading)', () => {
    const cd = document.getElementById('lc-countdown')!;
    expect(cd.tagName).toBe('P');
    expect(cd.previousElementSibling?.classList.contains('lead')).toBe(true);
  });

  it('each duration card carries a hidden "Past its start date" label', () => {
    const radios = [...document.querySelectorAll<HTMLInputElement>('input[name="lc-duration"]')];
    expect(radios.map((r) => r.value)).toEqual(['3', '7', '14']);
    for (const r of radios) expect(r.closest('label')!.querySelector('.lc-option-past')?.textContent).toBe('Past its start date');
  });

  it('success view has both notices, copy link, and quick-share buttons', () => {
    const result = document.getElementById('lc-result')!;
    const text = result.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Send this link to your partner yourself — Countelle does not email or text it.');
    expect(text).toContain('Save your edit passcode somewhere safe; it cannot be recovered.');
    expect(result.querySelector('[data-copy="lc-share"]')?.textContent).toBe('Copy Link');
    for (const id of ['lc-native-share', 'lc-whatsapp', 'lc-sms']) expect(result.querySelector(`#${id}`)).not.toBeNull();
  });
});

describe('/valentine-love-notes/ title / meta / h1 / h2 unchanged vs 5b938f0', () => {
  const BASELINE = {
    title: "Valentine's Day Love Notes Capsule — Online, No Print Needed",
    description:
      "Create a 3-, 7-, or 14-day Valentine's Day 2027 love notes countdown online — no printing needed. Unlock one daily digital envelope through February 14.",
    h1s: ["Valentine's Day Love Notes Capsule — Online, No Print Needed"],
    h2s: [
      'Step 1 — Choose how many days',
      'Step 2 — Pick a theme',
      'Step 3 — Names and notes',
      'Step 4 — Custom link and PIN (optional)',
      'Your capsule is ready',
      'How the Love Notes Capsule Works',
      'The 2027 Love Notes Schedule',
      'Free vs. Full Unlock',
      'Writing Notes Your Partner Will Keep',
      'Privacy',
      'Frequently Asked Questions',
    ],
  };
  const strip = (s: string) => decode(s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

  it('matches the baseline exactly', () => {
    expect(decode(html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? '')).toBe(BASELINE.title);
    expect(decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] ?? '')).toBe(BASELINE.description);
    expect([...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => strip(m[1]!))).toEqual(BASELINE.h1s);
    expect([...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => strip(m[1]!))).toEqual(BASELINE.h2s);
  });

  it('pricing copy unchanged: $9.99 one-time and free 3-day', () => {
    expect(flat).toContain('Full Unlock — $9.99 one-time');
    expect(flat).toContain('3 Days · Free');
  });
});
