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

  it('a valid ?tree= link is noindex,nofollow (header + meta), drops canonical, and points og:url / og:image at this tree', async () => {
    const p = payload(alex('fr'));
    const res = await handleTreePageRequest(
      ctx(`https://countelle.com/fr/sapin-de-noel-texte/?tree=${p}`, assetsEnv(), async () => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })),
    );
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const out = await res.text();
    expect(out).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(out).not.toContain('rel="canonical"');
    expect(out).toContain(`<meta property="og:url" content="https://countelle.com/fr/sapin-de-noel-texte/?tree=${p}">`);
    expect(out).toContain(`<meta property="og:image" content="https://countelle.com/api/og/christmas-tree?tree=${p}">`);
    expect(out).toContain(`<meta name="twitter:image" content="https://countelle.com/api/og/christmas-tree?tree=${p}">`);
    expect(out).toContain('<title>Joyeux Noël 2026 · — De la part d&#39;Alex — | Countelle</title>');
  });

  it('an invalid ?tree= link is still noindex and loses og:url, keeping the static image', () => {
    const out = rewriteTreePageHtml(html, '/fr/sapin-de-noel-texte/', '%%%');
    expect(out).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(out).not.toContain('og:url');
    expect(out).not.toContain('rel="canonical"');
    expect(out).toContain('content="https://countelle.com/og/og-christmas.png"');
  });

  it('escapes hostile titles in the rewritten head', () => {
    const out = rewriteTreePageHtml(html, '/fr/sapin-de-noel-texte/', payload({ ...alex('fr'), title: '"><script>x</script>' }));
    expect(out).not.toContain('<script>x');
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
