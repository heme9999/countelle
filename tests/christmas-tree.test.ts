// @vitest-environment jsdom
/**
 * /christmas-tree/ text Christmas tree generator — pure-logic tests:
 * `#tree=` codec (UTF-8 Base64URL JSON, versioned, size-capped), XSS safety of every renderer,
 * 9-line ordering, and the Canvas/SVG layout fit (no line ever wider than its tier).
 */
import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  LINE_COUNT,
  PRESETS,
  buildPreset,
  christmasSeasonYear,
  DEFAULT_PRESET,
  cleanText,
  normalizeTree,
  resolvePresetId,
  RANDOM_CONFIRM_MESSAGE,
  RANDOM_CYCLE,
  TREE_PRESETS,
  cleanRecipient,
  cleanSender,
  formatDisplaySubtitle,
  formatSignature,
  linesEdited,
  nextPresetKey,
  shouldElideFrenchDe,
  type PresetKey,
  type TreeState,
} from '../src/lib/christmasTree/model';
import { MAX_ENCODED_LENGTH, buildHashShareUrl, buildShareUrl, decodeTree, encodeTree, readTreeHash, readTreeLocation } from '../src/lib/christmasTree/hash';
import {
  LINE_FONT,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  PRESENT_FONT,
  buildTiers,
  estimateMeasure,
  fitText,
  layoutCrown,
  orderLines,
  type MeasureFn,
} from '../src/lib/christmasTree/layout';
import { buildScene } from '../src/lib/christmasTree/scene';
import { renderCanvas, renderSvgElement, renderSvgString, type Ctx2D } from '../src/lib/christmasTree/render';
import legacyV1 from './fixtures/christmas-tree-legacy-v1.json';

const XSS = `<img src=x onerror="alert(1)">`;
const BREAKOUT = `</text></svg><script>alert('x')</script>`;

function tree(overrides: Partial<TreeState> = {}): TreeState {
  return { ...buildPreset('custom', 2026), ...overrides };
}

function payloadOf(state: TreeState): string {
  const enc = encodeTree(state);
  if (!enc.ok) throw new Error('encode failed');
  return enc.value;
}

/** Base64URL-encode arbitrary JSON (to craft hostile payloads). */
function rawPayload(obj: unknown): string {
  const bytes = new TextEncoder().encode(typeof obj === 'string' ? obj : JSON.stringify(obj));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('presets', () => {
  it('has the 5 presets + Custom in order, each with 9 lines and 3 present labels; Warm Wishes is the default (Hello 2027 stays selectable)', () => {
    expect(PRESETS.map((p) => p.key)).toEqual(['warm', 'partner', 'family', 'humor', 'newyear', 'custom']);
    expect(PRESETS.map((p) => p.label)).toEqual(['Warm Wishes', 'For My Partner', 'Family & Home', 'Holiday Humor', '2027 New Year', 'Custom']);
    expect(DEFAULT_PRESET).toBe('warm');
    for (const p of PRESETS) {
      const s = p.build(2026);
      expect(s.lines).toHaveLength(LINE_COUNT);
      expect(s.presents).toHaveLength(3);
      expect(normalizeTree(s)).toEqual(s); // presets are already within every limit (no truncation)
    }
    expect(buildPreset('warm', 2026)).toEqual({
      preset: 'warm',
      lang: 'en',
      to: '',
      from: '',
      title: 'Merry Christmas 2026',
      subtitle: 'Wishing you warmth, peace & joy',
      lines: ['Joy', 'Peace', 'Hot cocoa', 'Warmth and light', 'Thank you for this year', 'Laughter around the table', 'May your days be merry and bright', 'Wishing you rest, love and good news', 'Every wish on this tree is for you, all year'],
      presents: ['Hugs', 'Good Health', 'Time Together'],
      order: 'length',
    });
    expect(buildPreset('partner', 2026)).toEqual({
      preset: 'partner',
      lang: 'en',
      to: '',
      from: '',
      title: 'My Favorite Gift Is You',
      subtitle: 'Merry Christmas, my love',
      lines: ['You', 'Us', 'Cozy nights', 'Every laugh we share', 'Thank you for being my home', 'More adventures in the new year', 'Every memory we made this year', 'You make ordinary days feel magical', 'All I want under the tree this year is you'],
      presents: ['Date Night', 'Road Trip', 'Forever'],
      order: 'length',
    });
    expect(buildPreset('humor', 2026)).toEqual({
      preset: 'humor',
      lang: 'en',
      to: '',
      from: '',
      title: 'Surviving December',
      subtitle: 'Powered by cocoa & holiday spirit',
      lines: ['Nap', 'Cookies', 'No plans', 'Cozy socks on', 'Out of office mode', 'Batteries not included', "Calories don't count in December", "Still haven't wrapped a single gift", 'All I want for Christmas is eight hours of sleep'],
      presents: ['Sleep', 'Leftovers', 'Zero Stress'],
      order: 'length',
    });
    expect(buildPreset('family', 2026)).toEqual({
      preset: 'family',
      lang: 'en',
      to: '',
      from: '',
      title: 'Home for the Holidays',
      subtitle: 'Grateful for our family',
      lines: ['Love', 'Family', 'Cozy fireside', 'Cookies by the tree', 'Grateful for every moment', "Memories we'll keep forever", 'Nothing beats being together again', 'Thankful for the love under this roof', 'Wishing our whole family a bright new year'],
      presents: ['Family', 'Traditions', 'New Memories'],
      order: 'length',
    });
    expect(buildPreset('newyear', 2026)).toEqual({
      preset: 'newyear',
      lang: 'en',
      to: '',
      from: '',
      title: 'Hello 2027',
      subtitle: "Everything I'm wishing for you",
      lines: ['Hope', 'Health', 'Fresh start', 'Big dreams ahead', 'Good energy only', 'New places to explore', 'Courage to chase what matters', 'Surrounded by people who love you', 'May 2027 bring your happiest chapter yet'],
      presents: ['Good Luck', 'Peace of Mind', 'Big Wins'],
      order: 'length',
    });
    expect(buildPreset('newyear', 2027).title).toBe('Hello 2027'); // fixed copy, not season-year driven
    expect(buildPreset('warm', 2027).title).toBe('Merry Christmas 2027');
    expect(buildPreset('custom', 2026).lines.every((l) => l === '')).toBe(true);
  });

  it('season year: January still counts as the previous Christmas', () => {
    expect(christmasSeasonYear(new Date(2027, 0, 3))).toBe(2026);
    expect(christmasSeasonYear(new Date(2026, 11, 16))).toBe(2026);
  });

  it('auto-sorted presets keep their long anchor lines at the base of the tree', () => {
    const anchors: Record<string, [string, string]> = {
      warm: ['Joy', 'Every wish on this tree is for you, all year'],
      partner: ['Us', 'All I want under the tree this year is you'],
      humor: ['Nap', 'All I want for Christmas is eight hours of sleep'],
      family: ['Love', 'Wishing our whole family a bright new year'],
      newyear: ['Hope', 'May 2027 bring your happiest chapter yet'],
    };
    for (const [key, [top, base]] of Object.entries(anchors)) {
      const s = buildPreset(key as PresetKey, 2026);
      const ordered = orderLines(s.lines, s.order, estimateMeasure);
      expect(ordered[0], key).toBe(top);
      expect(ordered[8], key).toBe(base);
    }
  });
});

describe('To / From signature', () => {
  it('formats the recipient prefix per language and keeps the subtitle field untouched', () => {
    expect(formatDisplaySubtitle('Sarah', 'Wishing you warmth, peace & joy', 'en')).toBe('For Sarah · Wishing you warmth, peace & joy');
    expect(formatDisplaySubtitle('Sarah', 'Paix, douceur et lumière', 'fr')).toBe('Pour Sarah · Paix, douceur et lumière');
    expect(formatDisplaySubtitle('Sarah', 'Paz, alegría y mucho amor', 'es')).toBe('Para Sarah · Paz, alegría y mucho amor');
    expect(formatDisplaySubtitle('Sarah', '', 'en')).toBe('For Sarah');
    expect(formatDisplaySubtitle('', 'Merry Christmas 2026', 'en')).toBe('Merry Christmas 2026');
    // A typed prefix is not doubled.
    expect(formatDisplaySubtitle('For Mom', 'x', 'en')).toBe('For Mom · x');
    expect(formatDisplaySubtitle('Pour Maman', 'x', 'fr')).toBe('Pour Maman · x');
    expect(formatDisplaySubtitle('para Mamá', 'x', 'es')).toBe('Para Mamá · x');
  });

  it('signature: "— From Alex —" / "— De parte de Alex —", and the default wish without a sender', () => {
    expect(formatSignature('Alex', 'en')).toBe('— From Alex —');
    expect(formatSignature('Alex', 'es')).toBe('— De parte de Alex —');
    expect(formatSignature('', 'en')).toBe('Warmest Holiday Wishes');
    expect(formatSignature('', 'fr')).toBe('Meilleurs vœux de Noël');
    expect(formatSignature('   ', 'es')).toBe('Con los mejores deseos');
    expect(formatSignature('From Alex', 'en')).toBe('— From Alex —');
    expect(formatSignature('de parte de Alex', 'es')).toBe('— De parte de Alex —');
  });

  it.each([
    ['Alex', "— De la part d'Alex —"],
    ['Élodie', "— De la part d'Élodie —"],
    ['Hélène', "— De la part d'Hélène —"],
    ['Hugo', "— De la part d'Hugo —"],
    ['Yves', "— De la part d'Yves —"],
    ['Œdipe', "— De la part d'Œdipe —"],
    ['emma', "— De la part d'emma —"],
    ['Marie', '— De la part de Marie —'],
    ['Lucas', '— De la part de Lucas —'],
    ['Henri', '— De la part de Henri —'],
    ['Yann', '— De la part de Yann —'],
    ['Sarah', '— De la part de Sarah —'],
  ])('French elision: %s → %s', (name, expected) => {
    expect(formatSignature(name, 'fr')).toBe(expected);
  });

  it('elision helper: vowels and mute h elide, consonants / aspirated h / semi-vowel y do not', () => {
    for (const n of ['Alex', 'Inès', 'Olivier', 'Ugo', 'Hortense', 'Yves', 'Æsa']) expect(shouldElideFrenchDe(n), n).toBe(true);
    for (const n of ['Marie', 'Henri', 'Hassan', 'Yann', 'Youssef', 'Zoé', '']) expect(shouldElideFrenchDe(n), n).toBe(false);
    // A typed "de la part d'" / "de la part de" prefix is dropped before formatting.
    expect(formatSignature("de la part d'Alex", 'fr')).toBe("— De la part d'Alex —");
    expect(formatSignature('De la part de Marie', 'fr')).toBe('— De la part de Marie —');
  });

  it('cleans To / From like every field (controls, bidi, whitespace) and caps them at 24 graphemes', () => {
    expect(cleanRecipient('  Mom  ')).toBe('Mom');
    expect(cleanRecipient('Grand\n\tma')).toBe('Grand ma');
    expect(cleanSender('Al‮ex\u0000')).toBe('Alex');
    expect(cleanRecipient('Fortune')).toBe('Fortune');
    expect(cleanSender('Fromage')).toBe('Fromage');
    expect(cleanRecipient('A'.repeat(80))).toBe('A'.repeat(LIMITS.to));
    expect(cleanSender('W'.repeat(80))).toBe('W'.repeat(LIMITS.from));
    const fam = '👨‍👩‍👧';
    expect(cleanSender(fam.repeat(30))).toBe(fam.repeat(LIMITS.from));
  });

  it.each(['en', 'fr', 'es'] as const)('scene (%s) draws the prefixed subtitle and a centered gold signature above the countelle.com watermark', (lang) => {
    const s = { ...buildPreset('warm', 2026, lang), to: 'Sarah', from: 'Alex' };
    const scene = buildScene(s, estimateMeasure);
    expect(scene.subtitle.text).toBe(formatDisplaySubtitle('Sarah', s.subtitle, lang));
    const expected = { en: '— From Alex —', fr: "— De la part d'Alex —", es: '— De parte de Alex —' }[lang];
    expect(scene.signature.text).toBe(expected);
    const texts = scene.items.filter((i) => i.k === 'text');
    const sig = texts.find((t) => t.k === 'text' && t.role === 'signature')!;
    const brand = texts.find((t) => t.k === 'text' && t.role === 'brand')!;
    if (sig.k !== 'text' || brand.k !== 'text') throw new Error('missing text');
    expect(sig.x).toBe(540);
    expect(sig.text).toBe(expected);
    expect(sig.fill).toEqual({ gradient: 'xt-sig-gold' });
    // Signature sits under the presents; the watermark is the last line, smaller and translucent, ~54 poster px lower.
    expect(sig.y).toBeGreaterThan(Math.max(...scene.presents.map((p) => p.bottom)));
    expect(brand.text).toBe('countelle.com');
    expect(brand.y - sig.y).toBeGreaterThanOrEqual(45);
    expect(brand.y).toBeLessThan(POSTER_HEIGHT);
    expect(brand.size).toBeLessThan(sig.size);
    expect(String(brand.fill)).toMatch(/rgba\(244,228,182,0\.4\d?\)/);
    expect(renderSvgString(scene)).toContain(expected.replace("'", '&#39;'));
  });

  it.each([
    ['<script>', '<script>alert(1)</script>'],
    ['markup', XSS],
    ['emoji', 'Mom 🎄❤️'],
    ['CJK', '妈妈'],
    ['Japanese', 'お母さん'],
  ])('a %s To/From round-trips through the link and renders only as inert text', (_n, raw) => {
    const state = normalizeTree({ ...buildPreset('warm', 2026), to: raw, from: raw });
    expect(state.to.length).toBeGreaterThan(0);
    const url = buildShareUrl('https://countelle.com', '/christmas-tree/', state);
    expect(url.ok).toBe(true);
    if (!url.ok) return;
    const u = new URL(url.value);
    expect(readTreeLocation(u.search, u.hash)).toEqual({ status: 'ok', state });
    const scene = buildScene(state, estimateMeasure);
    const svg = renderSvgString(scene);
    expect(svg).not.toContain('<script');
    expect(svg).not.toContain('<img');
    const el = renderSvgElement(document, scene, 't-');
    expect(el.querySelectorAll('script, img, foreignObject')).toHaveLength(0);
    expect([...el.querySelectorAll('text')].map((t) => t.textContent)).toContain(scene.signature.text);
  });
});

describe('FR / ES presets', () => {
  it('have the same keys and order as EN, each with 9 lines and 3 present labels, no English left in', () => {
    const keys = PRESETS.map((p) => p.key);
    for (const lang of ['fr', 'es'] as const) {
      const list = TREE_PRESETS[lang];
      expect(list.map((p) => p.key)).toEqual(keys);
      for (const p of list) {
        const st = p.build(2026);
        expect(st.lang).toBe(lang);
        expect(st.lines).toHaveLength(9);
        expect(st.presents).toHaveLength(3);
        expect(normalizeTree(st)).toEqual(st);
        const en = PRESETS.find((e) => e.key === p.key)!;
        expect(p.label, p.key).not.toBe(en.label);
        expect(p.description).not.toBe(en.description);
        if (p.key !== 'custom') expect(st.lines.some((l, i) => l === en.build(2026).lines[i]), p.key).toBe(false);
      }
    }
  });

  it('owner-specified defaults: Vœux Chaleureux and Buenos Deseos', () => {
    const fr = buildPreset('warm', 2026, 'fr');
    expect(TREE_PRESETS.fr[0]!.label).toBe('Vœux Chaleureux');
    expect([fr.title, fr.subtitle]).toEqual(['Joyeux Noël 2026', 'Paix, douceur et lumière']);
    expect(fr.lines).toEqual(expect.arrayContaining(['Joie', 'Paix', 'Chocolat chaud', 'Moments précieux', 'Merci pour cette belle année', 'Que ces fêtes soient douces et lumineuses']));
    expect(fr.presents).toEqual(['Tendresse', 'Santé', 'Retrouvailles']);
    const es = buildPreset('warm', 2026, 'es');
    expect(TREE_PRESETS.es[0]!.label).toBe('Buenos Deseos');
    expect([es.title, es.subtitle]).toEqual(['Feliz Navidad 2026', 'Paz, alegría y mucho amor']);
    expect(es.lines).toEqual(expect.arrayContaining(['Paz', 'Amor', 'Chocolate caliente', 'Noches en familia', 'Gracias por este gran año', 'Que la magia de la Navidad ilumine tu hogar']));
    expect(es.presents).toEqual(['Abrazos', 'Salud', 'Tiempo Juntos']);
    expect(TREE_PRESETS.fr.map((p) => p.label)).toEqual(['Vœux Chaleureux', 'Pour Mon Amour', 'En Famille', 'Humour de Noël', 'Cap sur 2027', 'Personnalisé']);
    expect(TREE_PRESETS.es.map((p) => p.label)).toEqual(['Buenos Deseos', 'Para Mi Pareja', 'En Familia', 'Humor Navideño', 'Bienvenido 2027', 'Personalizado']);
  });

  it.each(['fr', 'es'] as const)('every %s preset line fits its tier untruncated (estimate metrics)', (lang) => {
    for (const p of TREE_PRESETS[lang]) {
      const scene = buildScene({ ...p.build(2026), to: 'Sarah', from: 'Alexandre' }, estimateMeasure);
      for (const line of scene.crown) {
        expect(line.truncated, `${p.key}: ${line.source}`).toBe(false);
        expect(line.width).toBeLessThanOrEqual(line.tier.textWidth);
      }
      for (const b of scene.presents) expect(b.label.truncated, b.label.text).toBe(false);
      expect(scene.subtitle.width).toBeLessThanOrEqual(900);
      expect(scene.signature.width).toBeLessThanOrEqual(920);
    }
  });
});

describe('🎲 Random Preset', () => {
  it('cycles through the 5 presets in button order, never repeating the current one; Custom starts the cycle', () => {
    expect(RANDOM_CYCLE).toEqual(['warm', 'partner', 'family', 'humor', 'newyear']);
    expect(nextPresetKey('warm')).toBe('partner');
    expect(nextPresetKey('partner')).toBe('family');
    expect(nextPresetKey('family')).toBe('humor');
    expect(nextPresetKey('humor')).toBe('newyear');
    expect(nextPresetKey('newyear')).toBe('warm');
    expect(nextPresetKey('custom')).toBe('warm');
    let k: PresetKey = 'warm';
    const seen: PresetKey[] = [];
    for (let i = 0; i < 5; i++) {
      const n = nextPresetKey(k);
      expect(n).not.toBe(k);
      seen.push((k = n));
    }
    expect([...seen].sort()).toEqual([...RANDOM_CYCLE].sort());
  });

  it('asks for confirmation only when tree lines were edited by hand', () => {
    expect(RANDOM_CONFIRM_MESSAGE).toBe('Replace your current tree text with this preset?');
    for (const p of PRESETS) expect(linesEdited(p.build(2026), 2026), p.key).toBe(false);
    // Title / subtitle / present / To / From edits don't count as edited lines.
    const retitled: TreeState = { ...buildPreset('warm', 2026), title: 'X', subtitle: 'Merry', to: 'Mom', from: 'Alex', presents: ['a', 'b', 'c'] };
    expect(linesEdited(retitled, 2026)).toBe(false);
    const warm = buildPreset('warm', 2026);
    expect(linesEdited({ ...warm, lines: warm.lines.map((l, i) => (i === 3 ? `${l}!` : l)) }, 2026)).toBe(true);
    expect(linesEdited({ ...warm, lines: warm.lines.map((l, i) => (i === 0 ? '' : l)) }, 2026)).toBe(true);
    expect(linesEdited({ preset: 'custom', lines: ['Hi', '', '', '', '', '', '', '', ''] }, 2026)).toBe(true);
    // FR / ES presets compare against their own language.
    expect(linesEdited(buildPreset('humor', 2026, 'fr'), 2026)).toBe(false);
    expect(linesEdited(buildPreset('humor', 2026, 'es'), 2026)).toBe(false);
    // Surrounding whitespace the renderer would trim anyway isn't an edit.
    expect(linesEdited({ ...warm, lines: warm.lines.map((l, i) => (i === 1 ? ` ${l} ` : l)) }, 2026)).toBe(false);
  });

  it('confirm flow: cancel keeps everything, OK or unedited lines load the next preset', () => {
    // Mirrors the page handler: if (linesEdited(state) && !confirm(msg)) return; loadPreset(nextPresetKey(state.preset)).
    const click = (state: TreeState, answer: boolean) => {
      let asked = 0;
      const confirm = (msg: string) => (asked++, expect(msg).toBe(RANDOM_CONFIRM_MESSAGE), answer);
      if (linesEdited(state, 2026) && !confirm(RANDOM_CONFIRM_MESSAGE)) return { state, asked };
      return { state: buildPreset(nextPresetKey(state.preset), 2026), asked };
    };
    const warm = buildPreset('warm', 2026);
    expect(click(warm, false)).toEqual({ state: buildPreset('partner', 2026), asked: 0 });
    const edited = { ...warm, lines: [...warm.lines.slice(0, 8), 'My own line'] };
    expect(click(edited, false)).toEqual({ state: edited, asked: 1 });
    expect(click(edited, true)).toEqual({ state: buildPreset('partner', 2026), asked: 1 });
  });
});

describe('#tree= hash codec', () => {
  const intl: TreeState = tree({
    title: '🎄 圣诞快乐 & メリークリスマス',
    subtitle: `Tom & Jerry's "<Holiday>" 'Party'`,
    lines: [
      '🎅',
      '雪',
      'Café ☕ & crème brûlée',
      '圣诞快乐，新年快乐！',
      'メリークリスマス🎁',
      '<b>bold?</b> & "quotes" \'single\'',
      '👨‍👩‍👧‍👦 family emoji (ZWJ)',
      'naïve façade — ümlaut',
      'a < b > c && d',
    ],
    presents: ['🎁 Bonus', '休假', '定時退社'],
    order: 'keep',
  });

  it('round-trips Emoji, Chinese, Japanese and &<>"\' without mojibake', () => {
    const payload = payloadOf(intl);
    expect(payload).toMatch(/^[A-Za-z0-9_-]+$/); // Base64URL alphabet, no padding
    expect(decodeTree(payload)).toEqual(intl);
  });

  it('links made while Hello 2027 was the default still open their own preset (the default preset never leaks in)', () => {
    for (const preset of ['newyear', 'warm'] as const) {
      const made = buildPreset(preset, 2026);
      const payload = payloadOf(made);
      expect(readTreeLocation(`?tree=${payload}`, '')).toEqual({ status: 'ok', state: made });
      expect(readTreeLocation('', `#tree=${payload}`)).toEqual({ status: 'ok', state: made });
    }
    expect(DEFAULT_PRESET).toBe('warm');
  });

  it('new share links use ?tree= and round-trip through readTreeLocation (unrelated params are ignored)', () => {
    const url = buildShareUrl('https://countelle.com', '/fr/sapin-de-noel-texte/', { ...intl, lang: 'fr', to: 'Sarah', from: 'Alex' });
    expect(url.ok).toBe(true);
    if (!url.ok) return;
    expect(url.value.startsWith('https://countelle.com/fr/sapin-de-noel-texte/?tree=')).toBe(true);
    const u = new URL(url.value);
    expect(readTreeLocation(u.search, '')).toEqual({ status: 'ok', state: { ...intl, lang: 'fr', to: 'Sarah', from: 'Alex' } });
    expect(readTreeLocation(`${u.search}&utm_source=x`, '#faq-heading')).toMatchObject({ status: 'ok' });
    expect(readTreeLocation('?utm_source=x', '#faq-heading')).toEqual({ status: 'none' });
    expect(readTreeLocation('?tree=%%%', '')).toEqual({ status: 'invalid' });
    expect(readTreeLocation('?tree=', '')).toEqual({ status: 'invalid' });
    // The legacy #tree= form is still read when there is no ?tree=.
    const legacy = buildHashShareUrl('https://countelle.com', '/christmas-tree/', intl);
    if (!legacy.ok) throw new Error('encode');
    expect(readTreeLocation('', new URL(legacy.value).hash)).toEqual({ status: 'ok', state: intl });
  });

  it('to / from / lang are additive wire fields: omitted when empty / en, so EN links without them are unchanged', () => {
    const json = (st: TreeState) => {
      const p = payloadOf(st);
      const b64 = p.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (p.length % 4)) % 4);
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
    };
    expect(Object.keys(json(buildPreset('warm', 2026)))).toEqual(['v', 'p', 't', 's', 'l', 'g', 'o']);
    expect(json({ ...buildPreset('warm', 2026, 'es'), to: 'Sarah', from: 'Alex' })).toMatchObject({ to: 'Sarah', from: 'Alex', lang: 'es' });
    // Unknown lang coerces to en; non-string to/from are dropped.
    const base = json(buildPreset('warm', 2026));
    expect(decodeTree(rawPayload({ ...base, lang: 'de', to: 5, from: ['x'] }))).toMatchObject({ lang: 'en', to: '', from: '' });
  });

  it('readTreeHash / buildHashShareUrl round-trip through a full URL', () => {
    const url = buildHashShareUrl('https://countelle.com', '/christmas-tree/', intl);
    expect(url.ok).toBe(true);
    if (!url.ok) return;
    expect(url.value.startsWith('https://countelle.com/christmas-tree/#tree=')).toBe(true);
    const hash = new URL(url.value).hash;
    expect(readTreeHash(hash)).toEqual({ status: 'ok', state: intl });
    expect(readTreeHash(hash.slice(1))).toEqual({ status: 'ok', state: intl });
    expect(readTreeHash(`${hash}&utm=x`)).toEqual({ status: 'ok', state: intl });
    // Only a hash that starts with #tree= is a tree link.
    expect(readTreeHash(`#utm=x&${hash.slice(1)}`)).toEqual({ status: 'none' });
  });

  it('carries a schema version and rejects unknown versions', () => {
    const p = payloadOf(intl);
    const b64 = p.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (p.length % 4)) % 4);
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
    expect(json.v).toBe(1);
    expect(decodeTree(rawPayload({ ...json, v: 2 }))).toBeNull();
    expect(decodeTree(rawPayload({ ...json, v: '1' }))).toBeNull();
  });

  it('invalid hashes fall back gracefully (status "invalid" / "none", never a throw)', () => {
    expect(readTreeHash('')).toEqual({ status: 'none' });
    expect(readTreeHash('#')).toEqual({ status: 'none' });
    expect(readTreeHash('#preset=sweet')).toEqual({ status: 'none' });
    // Non-tree hashes never trigger the "damaged link" notice, even if they look broken.
    for (const other of ['#faq-heading', '#top', '#tree', '#treex=abc', '#x=1&tree=%%%', '#TREE=abc', '#%%%']) {
      expect(readTreeHash(other), other).toEqual({ status: 'none' });
    }
    for (const bad of ['#tree=', '#tree=%%%', '#tree=abc', '#tree=!!!!', `#tree=${rawPayload('not json')}`, `#tree=${rawPayload('[1,2,3]')}`, `#tree=${rawPayload('null')}`, `#tree=${rawPayload({ v: 1 })}`, `#tree=${btoa('\xff\xfe\xfd')}`]) {
      expect(readTreeHash(bad), bad).toEqual({ status: 'invalid' });
    }
  });

  it('enforces the size cap on decode and encode', () => {
    expect(decodeTree('A'.repeat(MAX_ENCODED_LENGTH + 4))).toBeNull();
    // Fields are capped before encoding, so even a hostile state stays a sane length.
    const huge = tree({ title: 'x'.repeat(10_000), lines: Array(9).fill('🎄'.repeat(5000)), presents: Array(3).fill('y'.repeat(999)) });
    const enc = encodeTree(huge);
    expect(enc.ok).toBe(true);
    if (enc.ok) expect(enc.value.length).toBeLessThanOrEqual(MAX_ENCODED_LENGTH);
  });

  it('decoded payloads are re-normalized: lengths capped, controls stripped, wrong types dropped', () => {
    const s = decodeTree(
      rawPayload({ v: 1, p: '__proto__', t: 'T'.repeat(500), s: 42, l: ['a\u0000b‮c', { x: 1 }, ...Array(20).fill('z')], g: ['g'.repeat(99)], o: 'evil', __proto__: { polluted: true } }),
    )!;
    expect(s.preset).toBe('custom');
    expect(s.title).toHaveLength(LIMITS.title);
    expect(s.subtitle).toBe('');
    expect(s.lines).toHaveLength(9);
    expect(s.lines[0]).toBe('abc');
    expect(s.lines[1]).toBe('');
    expect(s.presents).toEqual(['g'.repeat(LIMITS.present), '', '']);
    expect(s.order).toBe('length');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('cleanText never splits an emoji grapheme when truncating', () => {
    const family = '👨‍👩‍👧‍👦';
    expect(cleanText(family.repeat(20), 3)).toBe(family.repeat(3));
  });
});

describe('malicious hash cannot inject markup', () => {
  const hostile = tree({ title: XSS, subtitle: BREAKOUT, lines: [XSS, BREAKOUT, '<svg onload=alert(1)>', '', '', '', '', '', ''], presents: ['<a href="javascript:alert(1)">x</a>', '&amp;', '"><'] });
  const decoded = readTreeHash(`#tree=${payloadOf(hostile)}`);

  it('decodes to the same inert strings', () => {
    expect(decoded.status).toBe('ok');
  });

  it('live SVG renderer creates only SVG shapes and plain text nodes', () => {
    if (decoded.status !== 'ok') throw new Error('decode failed');
    const host = document.createElement('div');
    host.appendChild(renderSvgElement(document, buildScene(decoded.state, estimateMeasure), 'p-'));
    expect(host.querySelectorAll('img, script, a, foreignObject, iframe').length).toBe(0);
    expect(host.querySelectorAll('svg').length).toBe(1);
    for (const el of host.querySelectorAll('*')) {
      for (const attr of el.getAttributeNames()) expect(attr.startsWith('on'), `${el.tagName}[${attr}]`).toBe(false);
    }
    const texts = [...host.querySelectorAll('text')].map((t) => t.textContent);
    expect(texts).toContain(XSS);
    expect(texts).toContain(BREAKOUT);
    expect(host.querySelector('svg')!.getAttribute('aria-label')).toContain(XSS);
  });

  it('static SVG string renderer escapes every value', () => {
    if (decoded.status !== 'ok') throw new Error('decode failed');
    const svg = renderSvgString(buildScene(decoded.state, estimateMeasure));
    expect(svg).not.toContain('<img');
    expect(svg).not.toContain('<script');
    expect(svg).not.toContain('<a ');
    expect(svg).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelectorAll('script, img, a').length).toBe(0);
    expect([...doc.querySelectorAll('text')].map((t) => t.textContent)).toContain(BREAKOUT);
  });

  it('Canvas renderer passes user text to fillText verbatim', () => {
    if (decoded.status !== 'ok') throw new Error('decode failed');
    const drawn: string[] = [];
    const grad = { addColorStop() {} } as unknown as CanvasGradient;
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, prop: string) {
        if (prop === 'fillText') return (t: string) => drawn.push(t);
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
        if (prop in target) return target[prop];
        return () => undefined;
      },
      set(target, prop: string, v) {
        target[prop] = v;
        return true;
      },
    }) as unknown as Ctx2D;
    renderCanvas(ctx, buildScene(decoded.state, estimateMeasure), () => ({}) as Path2D);
    expect(drawn).toContain(XSS);
    expect(drawn).toContain(BREAKOUT);
    expect(drawn).toContain('countelle.com');
    expect(drawn).toContain('Warmest Holiday Wishes');
  });
});

describe('9-line layout ordering', () => {
  const lines = ['Looking forward to circling back next year', 'Yes', 'Per my last email', 'Noted', 'ab', 'cd', '圣诞', '', 'Quick sync?'];

  it("'length' sorts short → long by measured width, stable for ties, empties first", () => {
    const out = orderLines(lines, 'length', estimateMeasure);
    expect(out).toHaveLength(9);
    expect(out[0]).toBe('');
    expect(out.indexOf('ab')).toBeLessThan(out.indexOf('cd')); // tie keeps input order
    expect(out.at(-1)).toBe('Looking forward to circling back next year');
    const widths = out.map((l) => estimateMeasure(l, 100, 'line'));
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeGreaterThanOrEqual(widths[i - 1]!);
  });

  it("'keep' preserves the user's order exactly", () => {
    expect(orderLines(lines, 'keep', estimateMeasure)).toEqual(lines);
  });

  it('wide CJK characters count wider than Latin letters when sorting', () => {
    expect(orderLines(['abcd', '圣诞快乐'], 'length', estimateMeasure)).toEqual(['abcd', '圣诞快乐']);
  });

  it('layoutCrown places ordered lines on tiers top → bottom with widening tiers', () => {
    const crown = layoutCrown(lines, 'length', estimateMeasure);
    expect(crown.map((c) => c.source)).toEqual(orderLines(lines, 'length', estimateMeasure));
    const tiers = buildTiers();
    for (let i = 1; i < tiers.length; i++) {
      expect(tiers[i]!.textWidth).toBeGreaterThan(tiers[i - 1]!.textWidth);
      expect(tiers[i]!.yTop).toBeGreaterThan(tiers[i - 1]!.yTop);
    }
  });
});

describe('backward compatibility: #tree= links from the 8cd6cd0 encoder', () => {
  // Fixtures were produced by the live encoder at 8cd6cd0, one per old preset (corporate, warm, tech, custom)
  // plus an edited corporate tree in keep order. Retired preset ids must decode, never error.
  const fixtures = legacyV1 as unknown as Record<string, { hash: string; state: Omit<TreeState, 'lang' | 'to' | 'from'> }>;

  it('has a fixture for every old preset id (8cd6cd0) and for the f30891f presets', () => {
    expect(Object.keys(fixtures)).toEqual(expect.arrayContaining(['corporate', 'warm', 'tech', 'custom', 'corporate-edited-keep']));
    expect(Object.keys(fixtures)).toEqual(expect.arrayContaining(['f30891f-partner', 'f30891f-humor', 'f30891f-warm-edited-keep']));
  });

  it.each(Object.keys(legacyV1))('decodes and renders the old "%s" link with its original text', (name) => {
    const { hash, state: old } = fixtures[name]!;
    const res = readTreeHash(hash);
    expect(res.status).toBe('ok');
    if (res.status !== 'ok') return;
    // Text and order come through exactly; only the preset id is mapped to a current one, and the
    // To / From / lang fields that did not exist yet default to '', '' and 'en'.
    expect({ ...res.state, preset: old.preset }).toEqual({ ...old, lang: 'en', to: '', from: '' });
    expect(readTreeLocation('', hash)).toEqual(res);
    expect(res.state.preset).toBe(resolvePresetId(old.preset));
    const scene = buildScene(res.state, estimateMeasure);
    expect(scene.title.text).toBe(old.title);
    const drawn = scene.crown.map((l) => l.source).filter(Boolean);
    expect([...drawn].sort()).toEqual(old.lines.filter(Boolean).sort());
    const svg = renderSvgString(scene);
    expect(svg).toContain('<svg');
  });

  it('maps retired preset ids (corporate, tech) and unknown ids to Custom; current ids pass through', () => {
    expect(resolvePresetId('corporate')).toBe('custom');
    expect(resolvePresetId('tech')).toBe('custom');
    expect(resolvePresetId('warm')).toBe('warm');
    expect(resolvePresetId('humor')).toBe('humor');
    expect(resolvePresetId('family')).toBe('family');
    expect(resolvePresetId('newyear')).toBe('newyear');
    expect(resolvePresetId('__proto__')).toBe('custom');
    expect(resolvePresetId(42)).toBe('custom');
    expect(readTreeHash(fixtures.corporate!.hash)).toMatchObject({ status: 'ok', state: { preset: 'custom', title: 'Corporate Holiday Tree' } });
    expect(readTreeHash(fixtures.tech!.hash)).toMatchObject({ status: 'ok', state: { preset: 'custom', title: 'Dev Team Holiday Tree' } });
    expect(readTreeHash(fixtures.warm!.hash)).toMatchObject({ status: 'ok', state: { preset: 'warm', title: 'Our Family Christmas Tree' } });
  });

  it('new links still use wire version 1 (old pages can open links made today)', () => {
    const p = payloadOf(buildPreset('humor', 2026));
    expect(decodeTree(p)).toEqual(buildPreset('humor', 2026));
    expect(p.startsWith('eyJ2IjoxL')).toBe(true); // {"v":1,
  });
});

describe('Canvas layout fit: text never exceeds its tier', () => {
  // A deliberately different metric than the estimator (wider glyphs) to prove fitting uses the injected measure.
  const wideMeasure: MeasureFn = (text, size) => [...text].reduce((w, ch) => w + (/[^\x00-\x7f]/.test(ch) ? 1.1 : 0.66), 0) * size;
  const measures: [string, MeasureFn][] = [
    ['estimate', estimateMeasure],
    ['wide', wideMeasure],
  ];

  it('fitText shrinks to fit, never below the minimum, and ellipsizes when needed', () => {
    const fit = fitText('All I want for Christmas is eight hours of sleep', 600, wideMeasure, 'line', LINE_FONT);
    expect(fit.width).toBeLessThanOrEqual(600);
    expect(fit.size).toBeLessThan(LINE_FONT.max);
    expect(fit.size).toBeGreaterThanOrEqual(LINE_FONT.min);
    expect(fit.truncated).toBe(false);
    const tiny = fitText('All I want for Christmas is eight hours of sleep to circling back next year', 120, wideMeasure, 'line', LINE_FONT);
    expect(tiny.size).toBe(LINE_FONT.min);
    expect(tiny.truncated).toBe(true);
    expect(tiny.text.endsWith('…')).toBe(true);
    expect(tiny.width).toBeLessThanOrEqual(120);
    expect(fitText('Yes', 300, wideMeasure, 'line', LINE_FONT).size).toBe(LINE_FONT.max);
  });

  it.each(measures)('every preset and worst-case input fits every tier (%s metrics)', (_name, measure) => {
    const cases: TreeState[] = [
      ...PRESETS.map((p) => p.build(2026)),
      tree({ lines: Array(9).fill('W'.repeat(LIMITS.line)), order: 'keep' }),
      tree({ lines: Array(9).fill('圣'.repeat(LIMITS.line)) }),
      tree({ lines: Array(9).fill('🎄'.repeat(LIMITS.line)), title: '圣'.repeat(LIMITS.title), subtitle: 'M'.repeat(LIMITS.subtitle), presents: Array(3).fill('W'.repeat(LIMITS.present)) }),
    ];
    for (const s of cases) {
      const scene = buildScene(s, measure);
      for (const line of scene.crown) {
        expect(line.width, line.text).toBeLessThanOrEqual(line.tier.textWidth);
        if (line.text) {
          expect(measure(line.text, line.size, 'line')).toBeLessThanOrEqual(line.tier.textWidth);
          expect(line.size).toBeGreaterThanOrEqual(LINE_FONT.min);
          expect(line.size).toBeLessThanOrEqual(LINE_FONT.max);
        }
        // Tier text box sits inside the poster and inside the band.
        expect(line.tier.textWidth).toBeLessThan(line.tier.topWidth + 1e-9 + (line.tier.bottomWidth - line.tier.topWidth));
      }
      for (const b of scene.presents) {
        expect(b.label.width).toBeLessThanOrEqual(b.tag.w - 16);
        expect(b.label.size).toBeGreaterThanOrEqual(PRESENT_FONT.min);
      }
      expect(scene.title.width).toBeLessThanOrEqual(960);
      expect(scene.subtitle.width).toBeLessThanOrEqual(900);
    }
  });

  it.each(measures)('the longest new preset line fits inside the tree at a readable size, untruncated (%s metrics)', (_name, measure) => {
    const longest = 'All I want for Christmas is eight hours of sleep';
    const all = PRESETS.flatMap((p) => p.build(2026).lines);
    expect(Math.max(...all.map((l) => l.length))).toBe(longest.length);
    const scene = buildScene(buildPreset('humor', 2026), measure);
    const line = scene.crown.find((l) => l.source === longest)!;
    expect(line.text).toBe(longest);
    expect(line.truncated).toBe(false);
    expect(line.width).toBeLessThanOrEqual(line.tier.textWidth);
    expect(measure(line.text, line.size, 'line')).toBeLessThanOrEqual(line.tier.textWidth);
    expect(line.size).toBeGreaterThanOrEqual(LINE_FONT.min);
    expect(line.tier).toBe(scene.crown.at(-1)!.tier); // it sits on the widest (bottom) tier
  });

  it.each(measures)('the longest Family & Home and 2027 New Year lines fit untruncated at a readable size (%s metrics)', (_name, measure) => {
    for (const [key, longest] of [
      ['family', 'Wishing our whole family a bright new year'],
      ['newyear', 'May 2027 bring your happiest chapter yet'],
    ] as const) {
      const s = buildPreset(key, 2026);
      expect(Math.max(...s.lines.map((l) => l.length)), key).toBe(longest.length);
      for (const st of [s, { ...s, to: 'W'.repeat(40) }]) {
        const scene = buildScene(st, measure);
        const line = scene.crown.find((l) => l.source === longest)!;
        expect(line.text).toBe(longest);
        expect(line.truncated).toBe(false);
        expect(line.width).toBeLessThanOrEqual(line.tier.textWidth);
        expect(measure(line.text, line.size, 'line')).toBeLessThanOrEqual(line.tier.textWidth);
        expect(line.size).toBeGreaterThanOrEqual(LINE_FONT.min);
        expect(line.tier).toBe(scene.crown.at(-1)!.tier);
        expect(scene.subtitle.width).toBeLessThanOrEqual(900);
      }
    }
  });

  it('scene is a centered 1080×1440 poster: all text is center-anchored on x = 540', () => {
    const scene = buildScene(buildPreset(DEFAULT_PRESET, 2026), estimateMeasure);
    expect([scene.width, scene.height]).toEqual([POSTER_WIDTH, POSTER_HEIGHT]);
    const texts = scene.items.filter((i) => i.k === 'text');
    const crownTexts = texts.filter((t) => t.k === 'text' && t.role !== 'present');
    for (const t of crownTexts) if (t.k === 'text') expect(t.x).toBe(540);
    // Presents are mirrored around the center.
    const xs = scene.presents.map((p) => p.cx);
    expect(xs[0]! + xs[2]!).toBe(1080);
    expect(xs[1]).toBe(540);
    // Every primitive lies within the poster.
    for (const it of scene.items) {
      if (it.k === 'circle' || it.k === 'ellipse') {
        expect(it.cx).toBeGreaterThanOrEqual(0);
        expect(it.cx).toBeLessThanOrEqual(POSTER_WIDTH);
      }
    }
  });
});
