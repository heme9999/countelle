/**
 * /api/og/christmas-tree (1200×630 social card) and the `?tree=` page rewrite on the three tree pages.
 * The real resvg-wasm renderer runs here (the Worker's `.wasm` import is swapped for a Node-compiled module).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { buildOgSvg } from '../src/lib/christmasTree/ogScene';
import { buildPreset, type TreeState } from '../src/lib/christmasTree/model';
import { encodeTree } from '../src/lib/christmasTree/hash';
import { rewriteTreePageHtml, handleTreePageRequest } from '../functions/_shared/treePageMeta';
import type { CapsuleEnv, PagesContext } from '../functions/_shared/types';

vi.mock('../functions/_shared/resvgWasm', () => ({
  default: new WebAssembly.Module(readFileSync(resolve('node_modules/@resvg/resvg-wasm/index_bg.wasm'))),
}));
const { onRequestGet: ogHandler } = await import('../functions/api/og/christmas-tree');

const payload = (s: TreeState) => {
  const e = encodeTree(s);
  if (!e.ok) throw new Error('encode');
  return e.value;
};
const alex = (lang: 'en' | 'fr' | 'es') => ({ ...buildPreset('warm', 2026, lang), to: 'Sarah', from: 'Alex' });

function assetsEnv(over: Partial<CapsuleEnv> = {}): CapsuleEnv {
  return {
    DB: {} as CapsuleEnv['DB'],
    ASSETS: {
      fetch: async (input) => {
        const path = new URL(String(input instanceof Request ? input.url : input)).pathname;
        try {
          return new Response(readFileSync(resolve('public', `.${path}`)), { status: 200 });
        } catch {
          return new Response('nf', { status: 404 });
        }
      },
    },
    ...over,
  };
}

function ctx(url: string, env: CapsuleEnv, next?: () => Promise<Response>): PagesContext {
  return { request: new Request(url), env, params: {}, waitUntil: () => {}, next: next ?? (async () => new Response('static')) };
}

const pngSize = (bytes: Uint8Array) => {
  const dv = new DataView(bytes.buffer, bytes.byteOffset);
  return [dv.getUint32(16), dv.getUint32(20)];
};

describe('OG SVG composition', () => {
  it.each([
    ['en', 'For Sarah · Wishing you warmth, peace & joy', '— From Alex —'],
    ['fr', 'Pour Sarah · Paix, douceur et lumière', "— De la part d'Alex —"],
    ['es', 'Para Sarah · Paz, alegría y mucho amor', '— De parte de Alex —'],
  ] as const)('%s: title, prefixed subtitle, centered signature and countelle.com watermark', (lang, subtitle, sig) => {
    const { svg, text } = buildOgSvg(alex(lang));
    expect(text.subtitle).toBe(subtitle);
    expect(text.signature).toBe(sig);
    expect(svg).toContain('width="1200" height="630"');
    const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/'/g, '&#39;');
    expect(svg).toContain(`>${esc(sig)}</text>`);
    expect(svg).toContain('>countelle.com</text>');
    // No CSS filters or animation classes (expensive in resvg).
    expect(svg).not.toMatch(/drop-shadow|class="xt-/);
  });

  it('escapes hostile text', () => {
    const { svg } = buildOgSvg({ ...alex('en'), title: '<script>alert(1)</script>', from: '"><img src=x>' });
    expect(svg).not.toContain('<script');
    expect(svg).not.toContain('<img');
  });
});

describe('GET /api/og/christmas-tree', () => {
  it('serves the static fallback (never WASM) for missing / invalid / oversized payloads', async () => {
    for (const q of ['', '?tree=', '?tree=%%%', `?tree=${'A'.repeat(9000)}`]) {
      const res = await ogHandler(ctx(`https://countelle.com/api/og/christmas-tree${q}`, assetsEnv({ OG_DYNAMIC: '1' })));
      expect(res.status, q).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('image/png');
      expect(res.headers.get('X-OG-Fallback')).toBe('invalid');
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      const body = new Uint8Array(await res.arrayBuffer());
      expect(body).toEqual(new Uint8Array(readFileSync(resolve('public/og/og-christmas.png'))));
    }
  });

  it('serves the static image by default (dynamic rendering is off: CPU above the Workers Free limit)', async () => {
    const res = await ogHandler(ctx(`https://countelle.com/api/og/christmas-tree?tree=${payload(alex('fr'))}`, assetsEnv()));
    expect(res.status).toBe(200);
    expect(res.headers.get('X-OG-Fallback')).toBe('disabled');
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  it.each(['en', 'fr', 'es'] as const)('renders a real 1200×630 PNG for a valid %s payload when OG_DYNAMIC=1', async (lang) => {
    const res = await ogHandler(ctx(`https://countelle.com/api/og/christmas-tree?tree=${payload(alex(lang))}`, assetsEnv({ OG_DYNAMIC: '1' })));
    expect(res.status).toBe(200);
    expect(res.headers.get('X-OG-Fallback')).toBeNull();
    expect(res.headers.get('Content-Type')).toBe('image/png');
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(res.headers.get('Cache-Control')).toContain('immutable');
    const png = new Uint8Array(await res.arrayBuffer());
    expect([...png.slice(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(pngSize(png)).toEqual([1200, 630]);
  }, 20000);

  it('falls back (200, never 5xx) when the fonts cannot be loaded', async () => {
    const env = assetsEnv({ OG_DYNAMIC: '1' });
    const broken: CapsuleEnv = { ...env, ASSETS: { fetch: async (i) => (String(i instanceof Request ? i.url : i).includes('/fonts/') ? new Response('x', { status: 500 }) : env.ASSETS!.fetch(i)) } };
    vi.resetModules();
    const fresh = (await import('../functions/api/og/christmas-tree')).onRequestGet;
    const res = await fresh(ctx(`https://countelle.com/api/og/christmas-tree?tree=${payload(alex('en'))}`, broken));
    expect(res.status).toBe(200);
    expect(res.headers.get('X-OG-Fallback')).toBe('error');
  });
});

describe('?tree= page rewrite (noindex + personalized card)', () => {
  const html = readFileSync(resolve('dist/fr/sapin-de-noel-texte/index.html'), 'utf8');

  it('clean URLs pass straight through to the static page', async () => {
    let called = 0;
    const res = await handleTreePageRequest(ctx('https://countelle.com/fr/sapin-de-noel-texte/?utm_source=x', assetsEnv(), async () => (called++, new Response('STATIC'))));
    expect(called).toBe(1);
    expect(await res.text()).toBe('STATIC');
    expect(res.headers.get('X-Robots-Tag')).toBeNull();
  });

  it('a valid ?tree= link is noindex,nofollow (header + meta), canonical → clean URL, og:url / og:image at this tree', async () => {
    const p = payload(alex('fr'));
    const res = await handleTreePageRequest(
      ctx(`https://countelle.com/fr/sapin-de-noel-texte/?tree=${p}`, assetsEnv(), async () => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })),
    );
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const out = await res.text();
    expect(out).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(out).toContain('<link rel="canonical" href="https://countelle.com/fr/sapin-de-noel-texte/">');
    expect(out).toContain(`<meta property="og:url" content="https://countelle.com/fr/sapin-de-noel-texte/?tree=${p}">`);
    expect(out).toContain(`<meta property="og:image" content="https://countelle.com/api/og/christmas-tree?tree=${p}">`);
    expect(out).toContain(`<meta name="twitter:image" content="https://countelle.com/api/og/christmas-tree?tree=${p}">`);
    // Personalization lives in og:title only; <title> stays the static page title.
    expect(out).toContain('<meta property="og:title" content="Joyeux Noël 2026 · — De la part d&#39;Alex — | Countelle">');
    expect(out).toContain('<title>Générateur de Sapin de Noël Texte — Affiche Gratuite</title>');
  });

  it('an invalid ?tree= link is still noindex, keeps the clean canonical, loses og:url, keeps the static image', () => {
    const out = rewriteTreePageHtml(html, '/fr/sapin-de-noel-texte/', '%%%');
    expect(out).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(out).not.toContain('og:url');
    expect(out.match(/rel="canonical"/g)).toHaveLength(1);
    expect(out).toContain('<link rel="canonical" href="https://countelle.com/fr/sapin-de-noel-texte/">');
    expect(out).toContain('content="https://countelle.com/og/og-christmas.png"');
  });

  // Owner r4 P1: ?tree= head on all three pages — canonical to the same-language clean URL, one robots meta,
  // static <title> with no To / From / tree title, and hreflang + JSON-LD untouched (no duplicates).
  describe.each([
    ['en', '/christmas-tree/', 'Text Christmas Tree Generator — Free Shareable Tree Poster'],
    ['fr', '/fr/sapin-de-noel-texte/', 'Générateur de Sapin de Noël Texte — Affiche Gratuite'],
    ['es', '/es/arbol-de-navidad-texto/', 'Generador de Árbol de Navidad de Texto — Póster Gratis'],
  ] as const)('%s ?tree= head', (lang, page, staticTitle) => {
    const src = readFileSync(resolve(`dist${page}index.html`), 'utf8');
    const state = { ...alex(lang), to: 'Zelda Secret', from: 'Quentin Hidden', title: 'Tannenbaum Privé' };
    const out = rewriteTreePageHtml(src, page, payload(state));
    const h = out.slice(0, out.indexOf('</head>') + 7);
    const count = (re: RegExp) => (h.match(re) ?? []).length;

    it('canonical = clean same-language URL, exactly one robots noindex,nofollow meta', () => {
      expect(count(/<link rel="canonical"/g)).toBe(1);
      expect(h).toContain(`<link rel="canonical" href="https://countelle.com${page}">`);
      expect(count(/<meta name="robots"/g)).toBe(1);
      expect(h).toContain('<meta name="robots" content="noindex, nofollow">');
    });

    it('keeps the static <title> and twitter:title; no name or tree title leaks into <title>', () => {
      expect(count(/<title>/g)).toBe(1);
      expect(decode(h.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(staticTitle);
      expect(decode(h.match(/<meta name="twitter:title" content="([^"]*)">/)![1]!)).toBe(staticTitle);
      for (const secret of ['Zelda', 'Quentin', 'Tannenbaum']) expect(h.match(/<title>[^<]*<\/title>/)![0]).not.toContain(secret);
      expect(decode(h.match(/<meta property="og:title" content="([^"]*)">/)![1]!)).toContain('Tannenbaum Privé');
      expect(h).toContain('/api/og/christmas-tree?tree=');
    });

    it('hreflang (en, fr, es, x-default) and JSON-LD are complete and not duplicated', () => {
      for (const hl of ['en', 'fr', 'es', 'x-default']) expect(count(new RegExp(`<link rel="alternate" hreflang="${hl}"`, 'g')), hl).toBe(1);
      const srcHead = src.slice(0, src.indexOf('</head>'));
      expect(count(/<link rel="alternate" hreflang=/g)).toBe((srcHead.match(/<link rel="alternate" hreflang=/g) ?? []).length);
      const ld = (x: string) => [...x.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
      expect(ld(out)).toEqual(ld(src));
      const types = ld(out).map((j) => JSON.parse(j!)['@type']);
      expect(new Set(types).size).toBe(types.length);
    });

    it('is idempotent: rewriting twice never double-inserts canonical / robots', () => {
      const twice = rewriteTreePageHtml(out, page, payload(state));
      const h2 = twice.slice(0, twice.indexOf('</head>'));
      expect((h2.match(/<link rel="canonical"/g) ?? []).length).toBe(1);
      expect((h2.match(/<meta name="robots"/g) ?? []).length).toBe(1);
    });
  });

  it('escapes hostile titles in the rewritten head', () => {
    const out = rewriteTreePageHtml(html, '/fr/sapin-de-noel-texte/', payload({ ...alex('fr'), title: '"><script>x</script>' }));
    expect(out).not.toContain('<script>x');
  });

  // Regression (QA r1 BLOCKER 2): user text used to be a String.replace *replacement string*, so `$&` / `$\`` / `$'`
  // spliced the matched/preceding/following markup into content="…" and broke out of the attribute.
  const HOSTILE = [
    'Save $& now',
    'a $` b',
    "a $' b",
    'x $1 $2 $<n> $$ y',
    '"><meta x="',
    "it's \"quoted\"",
    '</meta></head><b>',
    '<script>alert(1)</script>',
    '$&</title><script>',
  ];
  const decode = (v: string) =>
    v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const head = (h: string) => h.slice(0, h.indexOf('</head>') + 7);

  it.each(HOSTILE.flatMap((t) => [['title', t], ['from', t]] as const))('%s = %j is inserted literally and escaped', (field, text) => {
    for (const [page, lang] of [['/christmas-tree/', 'en'], ['/fr/sapin-de-noel-texte/', 'fr'], ['/es/arbol-de-navidad-texto/', 'es']] as const) {
      const src = readFileSync(resolve(`dist${page}index.html`), 'utf8');
      const state = { ...alex(lang), [field]: text };
      const out = rewriteTreePageHtml(src, page, payload(state));
      const h = head(out);
      // The <head> keeps its exact structure: one <title>, one of each rewritten meta, no injected tags.
      expect(h.match(/<title>/g)).toHaveLength(1);
      expect(h.match(/<\/head>/g)).toHaveLength(1);
      expect(h.match(/<link rel="canonical"/g)).toHaveLength(1);
      for (const key of ['og:title', 'twitter:title', 'og:image:alt', 'og:url', 'og:image', 'twitter:image']) {
        expect(h.match(new RegExp(`<meta (?:property|name)="${key}" content="`, 'g')), key).toHaveLength(1);
      }
      expect(h).not.toMatch(/<script>|<b>|<meta x=/);
      // Exactly one extra <meta> (robots); canonical stays.
      expect(h.match(/<meta /g)?.length).toBe(head(src).match(/<meta /g)!.length + 1);
      // Attribute values round-trip to exactly the user's text (no `$` expansion).
      const ogTitle = decode(h.match(/<meta property="og:title" content="([^"]*)">/)![1]!);
      const title = decode(h.match(/<title>([^<]*)<\/title>/)![1]!);
      expect(title).toBe(decode(head(src).match(/<title>([^<]*)<\/title>/)![1]!));
      expect(ogTitle).toContain(field === 'title' ? text.trim() : text.trim().slice(0, 5));
      expect(ogTitle.endsWith(' | Countelle')).toBe(true);
      expect(decode(h.match(/<meta property="og:image:alt" content="([^"]*)">/)![1]!)).toContain(text.trim().slice(0, 5));
    }
  });
});

describe('robots.txt lets social crawlers fetch /api/og/ only', () => {
  it('Allow: /api/og/ precedes every Disallow: /api/ and /c/ is never disallowed', () => {
    const txt = readFileSync(resolve('public/robots.txt'), 'utf8');
    const disallows = txt.match(/Disallow: \/api\//g) ?? [];
    expect(disallows.length).toBeGreaterThan(0);
    expect((txt.match(/Allow: \/api\/og\/\nDisallow: \/api\//g) ?? []).length).toBe(disallows.length);
    expect(txt).not.toMatch(/Disallow: \/c\//);
  });
});
