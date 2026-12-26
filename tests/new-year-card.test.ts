/**
 * 2027 New Year Wish Card Maker: card model, ?card= codec (round-trip, limits, unicode, malformed payloads),
 * localized presets, the poster text (never any seasonal winter-holiday wording), the ?card= page rewrite
 * (noindex + clean canonical, static <title>, `$&`-safe escaping), and the built pages (runs against dist/).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BADGE_COUNT,
  CARD_DEFAULT_SIGNATURE,
  CARD_DEFAULT_TEXT,
  CARD_LIMITS,
  CARD_PRESETS,
  CARD_PRESET_KEYS,
  WISH_COUNT,
  buildCardPreset,
  formatCardSignature,
  formatCardSubtitle,
  graphemes,
  inspirationPool,
  isEmptyCard,
  normalizeCard,
  randomInspiration,
  wishesEdited,
  type CardLang,
  type CardState,
} from '../src/lib/newYearCard/model';
import { CARD_PARAM, MAX_CARD_PAYLOAD, buildCardShareUrl, decodeCard, encodeCard, readCardLocation } from '../src/lib/newYearCard/codec';
import { CARD_HEIGHT, CARD_WIDTH, CARD_WATERMARK, buildCardScene, posterTexts } from '../src/lib/newYearCard/scene';
import { CARD_UI, cardShareMessage } from '../src/lib/newYearCard/i18n';
import { estimateMeasure } from '../src/lib/christmasTree/layout';
import { renderCanvas, renderSvgString, type Ctx2D } from '../src/lib/christmasTree/render';
import { cleanCardPath, handleCardPageRequest, rewriteCardPageHtml } from '../functions/_shared/cardPageMeta';

const LANGS: CardLang[] = ['en', 'fr', 'es'];
const SEASONAL = /christmas|xmas|no[eë]l|navidad|navide|merry|santa|sapin|[aá]rbol|\btree\b|pine|reindeer|holiday wishes|warmest|🎄|🎅|🤶|🦌|🎁/i;

const bytesToB64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const toBase64Url = (s: string) => bytesToB64Url(new TextEncoder().encode(s));

describe('card model', () => {
  it('every language has the same five presets in the same order, 7 wishes and 3 badges each, within limits', () => {
    for (const lang of LANGS) {
      expect(CARD_PRESETS[lang].map((p) => p.key)).toEqual([...CARD_PRESET_KEYS]);
      for (const p of CARD_PRESETS[lang]) {
        expect(p.wishes).toHaveLength(WISH_COUNT);
        expect(p.badges).toHaveLength(BADGE_COUNT);
        for (const w of p.wishes) expect(graphemes(w).length).toBeLessThanOrEqual(CARD_LIMITS.wish);
        for (const b of p.badges) expect(graphemes(b).length).toBeLessThanOrEqual(CARD_LIMITS.badge);
      }
    }
  });

  it('presets carry the owner names per language, Fresh Start first (default)', () => {
    expect(CARD_PRESETS.en.map((p) => p.label)).toEqual(['Fresh Start', 'For My Partner', 'Family & Friends', 'Big Goals & Career', '2027 Humor']);
    expect(CARD_PRESETS.fr.map((p) => p.label)).toEqual(['Nouveau départ', 'Pour mon amour', 'Famille et amis', 'Objectifs et carrière', 'Humour 2027']);
    expect(CARD_PRESETS.es.map((p) => p.label)).toEqual(['Nuevo comienzo', 'Para mi pareja', 'Familia y amigos', 'Metas y carrera', 'Humor 2027']);
    expect(CARD_PRESETS.en[4]!.wishes).toContain('Actually use my gym membership');
    expect(CARD_PRESETS.en[4]!.wishes).toContain('8 hours of sleep');
    expect(CARD_PRESETS.en[0]!.badges).toEqual(['Good Luck', 'Peace of Mind', 'Big Wins']);
    expect(buildCardPreset().preset).toBe('fresh');
  });

  it('default title / subtitle / signature per language', () => {
    expect(CARD_DEFAULT_TEXT.en).toEqual({ title: 'Happy New Year 2027', subtitle: "Everything I'm wishing for you" });
    expect(CARD_DEFAULT_TEXT.fr.title).toBe('Bonne Année 2027');
    expect(CARD_DEFAULT_TEXT.es.title).toBe('Feliz Año Nuevo 2027');
    expect(formatCardSignature('', 'en')).toBe('Wishing You a Bright 2027');
    expect(formatCardSignature('Alex', 'en')).toBe('— From Alex —');
    expect(formatCardSignature('From Alex', 'en')).toBe('— From Alex —');
    expect(formatCardSignature('Alex', 'fr')).toBe("— De la part d'Alex —");
    expect(formatCardSignature('Marie', 'fr')).toBe('— De la part de Marie —');
    expect(formatCardSignature('Alex', 'es')).toBe('— De parte de Alex —');
    expect(formatCardSubtitle('Sarah', "Everything I'm wishing for you", 'en')).toBe("For Sarah · Everything I'm wishing for you");
    expect(formatCardSubtitle('Sarah', 'Tout ce que je te souhaite', 'fr')).toBe('Pour Sarah · Tout ce que je te souhaite');
    expect(formatCardSubtitle('', 'Todo lo que te deseo', 'es')).toBe('Todo lo que te deseo');
  });

  it('normalizeCard fixes lengths, strips controls / bidi overrides and caps every field', () => {
    const c = normalizeCard({
      title: `  A\u0000B\u202Etitle ${'x'.repeat(100)}`,
      wishes: ['one', 'two'],
      badges: ['b'.repeat(40), 'ok', 'three', 'extra'],
      to: 'For ' + 'S'.repeat(60),
      preset: 'nope' as never,
      lang: 'de' as never,
    });
    expect(c.wishes).toHaveLength(WISH_COUNT);
    expect(c.wishes.slice(2)).toEqual(['', '', '', '', '']);
    expect(c.badges).toHaveLength(BADGE_COUNT);
    expect(graphemes(c.badges[0]!).length).toBe(CARD_LIMITS.badge);
    expect(c.title.startsWith('ABtitle')).toBe(true);
    expect(graphemes(c.title).length).toBeLessThanOrEqual(CARD_LIMITS.title);
    expect(c.to).toBe('S'.repeat(CARD_LIMITS.to));
    expect(c.preset).toBe('fresh');
    expect(c.lang).toBe('en');
  });

  it('random inspiration picks 7 distinct wishes from the language pool', () => {
    for (const lang of LANGS) {
      let seed = 7;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const picked = randomInspiration(lang, rand);
      expect(picked).toHaveLength(WISH_COUNT);
      expect(new Set(picked).size).toBe(WISH_COUNT);
      for (const w of picked) expect(inspirationPool(lang)).toContain(w);
    }
  });

  it('wishesEdited / isEmptyCard', () => {
    const c = buildCardPreset('goals', 'es');
    expect(wishesEdited(c)).toBe(false);
    expect(wishesEdited({ ...c, wishes: ['x', ...c.wishes.slice(1)] })).toBe(true);
    expect(isEmptyCard({ wishes: ['', ' ', '', '', '', '', ''] })).toBe(true);
    expect(isEmptyCard(c)).toBe(false);
  });
});

describe('?card= codec', () => {
  const full: CardState = {
    ...buildCardPreset('partner', 'fr'),
    to: 'Zoë 💛',
    from: 'Ålex & <Sam>',
    title: 'Bonne Année 2027 ✨',
    wishes: ['日本語の願い', 'Emoji 👨‍👩‍👧 family', 'Quotes "double" & \'single\'', '$& $1 $` $\'', 'Ünïcödé çà', '', '中文愿望'],
  };

  it('round-trips every field, including unicode, emoji, quotes and $-patterns', () => {
    const enc = encodeCard(full);
    expect(enc.ok).toBe(true);
    if (!enc.ok) return;
    expect(enc.value).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeCard(enc.value)).toEqual(normalizeCard(full));
  });

  it('round-trips each preset in each language', () => {
    for (const lang of LANGS) {
      for (const key of CARD_PRESET_KEYS) {
        const c = { ...buildCardPreset(key, lang), to: 'Sarah', from: 'Alex' };
        const enc = encodeCard(c);
        expect(enc.ok && decodeCard(enc.value)).toEqual(c);
      }
    }
  });

  it('caps field lengths on decode (a hand-made oversized payload is truncated, not rejected)', () => {
    const wire = { v: 1, p: 'fresh', t: 'T'.repeat(500), s: 'S', w: Array.from({ length: 10 }, () => 'w'.repeat(80)), b: ['b'.repeat(99)], fr: 'F'.repeat(99) };
    const c = decodeCard(toBase64Url(JSON.stringify(wire)))!;
    expect(c.title).toHaveLength(CARD_LIMITS.title);
    expect(c.wishes).toHaveLength(WISH_COUNT);
    for (const w of c.wishes) expect(w).toHaveLength(CARD_LIMITS.wish);
    expect(c.badges).toEqual(['b'.repeat(CARD_LIMITS.badge), '', '']);
    expect(c.from).toHaveLength(CARD_LIMITS.from);
  });

  it('a realistic maxed-out card fits in the link; an absurd payload length is refused', () => {
    const maxed = normalizeCard({
      ...buildCardPreset(),
      title: '愿'.repeat(60),
      subtitle: '愿'.repeat(60),
      wishes: Array.from({ length: 7 }, () => '愿'.repeat(60)),
      badges: Array.from({ length: 3 }, () => '愿'.repeat(60)),
      to: '愿'.repeat(60),
      from: '愿'.repeat(60),
    });
    const enc = encodeCard(maxed);
    expect(enc.ok).toBe(true);
    expect(enc.ok && enc.value.length).toBeLessThanOrEqual(MAX_CARD_PAYLOAD);
    expect(decodeCard('A'.repeat(MAX_CARD_PAYLOAD + 4))).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['not base64url', '%%%***'],
    ['bad length', 'abcde'],
    ['not JSON', toBase64Url('hello')],
    ['JSON array', toBase64Url('[1,2,3]')],
    ['JSON null', toBase64Url('null')],
    ['wrong version', toBase64Url(JSON.stringify({ v: 2, w: [] }))],
    ['no wishes array', toBase64Url(JSON.stringify({ v: 1, w: 'nope' }))],
    ['invalid UTF-8', bytesToB64Url(new Uint8Array([0x7b, 0xff, 0xfe, 0x7d]))],
  ])('malformed payload (%s) decodes to null', (_, payload) => {
    expect(decodeCard(payload)).toBeNull();
  });

  it('non-string values inside a valid payload are coerced, never trusted', () => {
    const c = decodeCard(toBase64Url(JSON.stringify({ v: 1, p: { x: 1 }, t: 42, s: null, w: [1, { a: 1 }, 'ok'], b: 'nope', to: ['x'], l: 'xx' })))!;
    expect(c.preset).toBe('fresh');
    expect(c.title).toBe('');
    expect(c.wishes.slice(0, 3)).toEqual(['', '', 'ok']);
    expect(c.badges).toEqual(['', '', '']);
    expect(c.to).toBe('');
    expect(c.lang).toBe('en');
  });

  it('readCardLocation: none / ok / invalid; share URL uses ?card=', () => {
    expect(readCardLocation('')).toEqual({ status: 'none' });
    expect(readCardLocation('?utm_source=x')).toEqual({ status: 'none' });
    expect(readCardLocation('?card=%%%')).toEqual({ status: 'invalid' });
    const url = buildCardShareUrl('https://countelle.com', '/new-year-card/', full);
    expect(url.ok).toBe(true);
    if (!url.ok) return;
    expect(url.value.startsWith(`https://countelle.com/new-year-card/?${CARD_PARAM}=`)).toBe(true);
    const res = readCardLocation(new URL(url.value).search);
    expect(res.status === 'ok' && res.state).toEqual(normalizeCard(full));
  });
});

describe('poster scene', () => {
  it('is 1080×1440 with the big 2027, title, subtitle, 7 wishes, 3 badges, signature and watermark', () => {
    const scene = buildCardScene({ ...buildCardPreset('fresh', 'en'), to: 'Sarah', from: 'Alex' }, estimateMeasure);
    expect([scene.width, scene.height]).toEqual([CARD_WIDTH, CARD_HEIGHT]);
    const texts = posterTexts(scene);
    expect(texts[0]).toBe('2027');
    expect(texts).toContain('Happy New Year 2027');
    expect(texts).toContain("For Sarah · Everything I'm wishing for you");
    expect(texts).toContain('— From Alex —');
    expect(texts).toContain(CARD_WATERMARK);
    for (const b of ['Good Luck', 'Peace of Mind', 'Big Wins']) expect(texts).toContain(b);
    expect(scene.wishes).toHaveLength(7);
    expect(scene.items.find((i) => i.k === 'rect')!).toMatchObject({ fill: { gradient: 'ny-bg' } });
    expect(scene.gradients.find((g) => g.id === 'ny-bg')!.stops.map((s) => s[1])).toEqual(['#070b19', '#0d152e', '#060913']);
  });

  it('signs off with the bright-year line when From is empty', () => {
    for (const lang of LANGS) {
      expect(posterTexts(buildCardScene(buildCardPreset('fresh', lang), estimateMeasure))).toContain(CARD_DEFAULT_SIGNATURE[lang]);
    }
  });

  it.each(LANGS)('no preset poster in %s contains seasonal winter-holiday words (Christmas / Noël / Navidad / Merry …)', (lang) => {
    for (const key of CARD_PRESET_KEYS) {
      for (const from of ['', 'Alex']) {
        const scene = buildCardScene({ ...buildCardPreset(key, lang), to: 'Sarah', from }, estimateMeasure);
        const all = [...posterTexts(scene), scene.label].join(' | ');
        expect(all).not.toMatch(SEASONAL);
        expect(all).not.toMatch(/Christmas|Noël|Navidad|Merry/);
      }
    }
  });

  it('the UI copy and presets never use seasonal winter-holiday words either', () => {
    const blob = JSON.stringify([CARD_UI, CARD_PRESETS, CARD_DEFAULT_TEXT, CARD_DEFAULT_SIGNATURE]);
    expect(blob).not.toMatch(SEASONAL);
  });

  it('long wishes shrink, then truncate, and never exceed their card', () => {
    const scene = buildCardScene({ ...buildCardPreset(), wishes: ['W'.repeat(48), 'short', '', '', '', '', ''] }, estimateMeasure);
    expect(scene.wishes).toHaveLength(2);
    expect(scene.wishes[0]!.width).toBeLessThanOrEqual(800 - 148);
    expect(scene.wishes[1]!.size).toBe(36);
  });

  it('user text is escaped in the static SVG and drawn as plain text on Canvas', () => {
    const evil = { ...buildCardPreset(), title: '<script>alert(1)</script>', wishes: ['"><img src=x onerror=alert(1)>', '', '', '', '', '', ''] };
    const svg = renderSvgString(buildCardScene(evil, estimateMeasure));
    expect(svg).not.toContain('<script>');
    expect(svg).not.toContain('<img');
    const drawn: string[] = [];
    const noop = () => {};
    const grad = { addColorStop: noop };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, k) => (k === 'fillText' ? (t: string) => drawn.push(t) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => grad : noop),
      set: () => true,
    }) as unknown as Ctx2D;
    renderCanvas(ctx, buildCardScene(evil, estimateMeasure), () => ({}) as Path2D);
    expect(drawn).toContain('"><img src=x onerror=alert(1)>');
  });

  it('share message ends with the link after one space', () => {
    expect(cardShareMessage(CARD_UI.en.runtime, 'https://x/y')).toBe('Happy New Year 2027! ✨ I made you a wish card: https://x/y');
  });
});

describe('?card= page rewrite (Pages Function)', () => {
  const page = (path: string) =>
    `<html><head><title>Static Title</title><meta name="description" content="d"><link rel="canonical" href="https://countelle.com${path}"><meta property="og:title" content="Static Title"><meta property="og:url" content="https://countelle.com${path}"><meta property="og:image:alt" content="alt"><meta name="twitter:title" content="Static Title"></head><body></body></html>`;
  const payload = (s: CardState) => {
    const e = encodeCard(s);
    if (!e.ok) throw new Error('encode');
    return e.value;
  };

  it('valid card: noindex once, canonical on the clean URL, static <title>, og:url removed, og:title personalized and escaped', () => {
    const state = { ...buildCardPreset('fresh', 'fr'), title: 'Bonne $& "Année" <b>', from: "$' Alex" };
    const out = rewriteCardPageHtml(page('/fr/carte-de-voeux-2027/'), '/fr/carte-de-voeux-2027/', payload(state));
    expect(out.match(/<meta name="robots" content="noindex, nofollow">/g)).toHaveLength(1);
    expect(out.match(/rel="canonical"/g)).toHaveLength(1);
    expect(out).toContain('<link rel="canonical" href="https://countelle.com/fr/carte-de-voeux-2027/">');
    expect(out).toContain('<title>Static Title</title>');
    expect(out).toContain('<meta name="twitter:title" content="Static Title">');
    expect(out).not.toContain('og:url');
    expect(out).toContain('content="Bonne $&amp; &quot;Année&quot; &lt;b&gt; · — De la part de $&#39; Alex — | Countelle"');
    expect(out).not.toContain('<b>');
  });

  it('invalid or oversized card: still noindex + clean canonical, nothing personalized', () => {
    for (const bad of ['%%%', 'A'.repeat(MAX_CARD_PAYLOAD + 10)]) {
      const out = rewriteCardPageHtml(page('/es/tarjeta-ano-nuevo-2027/'), '/es/tarjeta-ano-nuevo-2027', bad);
      expect(out).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(out).toContain('<link rel="canonical" href="https://countelle.com/es/tarjeta-ano-nuevo-2027/">');
      expect(out).toContain('<meta property="og:title" content="Static Title">');
    }
  });

  it('cleanCardPath maps unknown paths to the English page', () => {
    expect(cleanCardPath('/new-year-card')).toBe('/new-year-card/');
    expect(cleanCardPath('/FR/carte-de-voeux-2027/')).toBe('/fr/carte-de-voeux-2027/');
    expect(cleanCardPath('/other/')).toBe('/new-year-card/');
  });

  it('handler: clean URL passes through; ?card= gets X-Robots-Tag noindex', async () => {
    const upstream = () => new Response(page('/new-year-card/'), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    const clean = await handleCardPageRequest({ request: new Request('https://countelle.com/new-year-card/'), next: async () => upstream() } as never);
    expect(clean.headers.get('X-Robots-Tag')).toBeNull();
    const shared = await handleCardPageRequest({
      request: new Request(`https://countelle.com/new-year-card/?card=${payload(buildCardPreset())}`),
      next: async () => upstream(),
    } as never);
    expect(shared.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const html = await shared.text();
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(html).toContain('Happy New Year 2027 · Wishing You a Bright 2027 | Countelle');
  });
});

const dist = resolve('dist');
const PAGES = [
  { route: '/new-year-card/', lang: 'en' as const, title: '2027 New Year Wish Card Maker — Free Shareable Poster', h1: '2027 New Year Wish Card Maker' },
  { route: '/fr/carte-de-voeux-2027/', lang: 'fr' as const, title: 'Carte de vœux 2027 gratuite — Affiche personnalisée à partager', h1: 'Créateur de carte de vœux 2027' },
  { route: '/es/tarjeta-ano-nuevo-2027/', lang: 'es' as const, title: 'Tarjeta de Año Nuevo 2027 gratis — Póster personalizado para compartir', h1: 'Creador de tarjetas de Año Nuevo 2027' },
];
const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

describe.skipIf(!existsSync(join(dist, 'new-year-card', 'index.html')))('built New Year card pages', () => {
  it.each(PAGES)('$route: title, h1, canonical, reciprocal hreflang, JSON-LD, indexable, links', ({ route, lang, title, h1 }) => {
    const html = readFileSync(join(dist, route, 'index.html'), 'utf8');
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(title);
    expect([...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decode(m[1]!.trim()))).toEqual([h1]);
    expect(html).toContain(`<link rel="canonical" href="https://countelle.com${route}">`);
    expect(html).not.toMatch(/name="robots"/);
    for (const p of PAGES) expect(html).toContain(`<link rel="alternate" hreflang="${p.lang}" href="https://countelle.com${p.route}">`);
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://countelle.com/new-year-card/">');
    const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!)['@type']);
    expect(types).toEqual(expect.arrayContaining(['WebApplication', 'FAQPage', 'BreadcrumbList']));
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)![1]!;
    expect(main).not.toMatch(SEASONAL);
    const links = { en: ['/new-years-day/', '/new-years-eve/', '/holidays-2027/'], fr: ['/fr/jour-de-lan/', '/fr/jours-feries-2027/'], es: ['/es/ano-nuevo/', '/es/dias-festivos-2027/'] }[lang];
    for (const l of links) expect(main).toContain(`href="${l}"`);
    expect(main).toContain(`data-lang="${lang}"`);
  });
});
