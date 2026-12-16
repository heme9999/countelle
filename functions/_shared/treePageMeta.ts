/**
 * `?tree=` share links on the three tree pages (/christmas-tree/, /fr/sapin-de-noel-texte/, /es/arbol-de-navidad-texto/).
 *
 * Clean URLs pass straight through to the static page (indexable, canonical intact). A `?tree=` URL is a private,
 * user-generated share: it always gets `X-Robots-Tag: noindex, nofollow` + one robots meta, and its canonical points at
 * the same-language clean URL. The <title>, hreflang links and JSON-LD stay exactly as built (static, never
 * personalized). When the payload decodes, only og:title / og:url / og:image (+ twitter:image, og:image:alt) point
 * at this tree so chat apps show a personalized card. Nothing is stored: the payload is decoded in memory only.
 */
import { MAX_ENCODED_LENGTH, decodeTree } from '../../src/lib/christmasTree/hash';
import { formatSignature, type TreeLang } from '../../src/lib/christmasTree/model';
import { escapeHtml } from '../../src/lib/capsule/escaping';
import type { PagesContext } from './types';

const SITE = 'https://countelle.com';

const ATTR = (v: string) => escapeHtml(v);

/**
 * Every rewrite below passes a replacer *function* to String.prototype.replace: user text (?tree= title / from) must
 * never be a replacement *string*, where `$&`, `$\``, `$'`, `$1`, `$<name>` are expanded into surrounding markup.
 * Values are HTML-escaped (& < > " ') before they enter an attribute or <title>.
 */
function setMeta(html: string, attr: 'property' | 'name', key: string, value: string): string {
  const re = new RegExp(`<meta ${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" content="[^"]*">`);
  const tag = `<meta ${attr}="${key}" content="${ATTR(value)}">`;
  return html.replace(re, () => tag);
}

/** The three tree pages' clean paths; anything else (e.g. `/christmas-tree` without slash) maps onto one of them. */
const TREE_PATHS = ['/christmas-tree/', '/fr/sapin-de-noel-texte/', '/es/arbol-de-navidad-texto/'] as const;
export function cleanTreePath(pathname: string): string {
  const withSlash = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return TREE_PATHS.find((p) => p === withSlash.toLowerCase()) ?? TREE_PATHS[0];
}

const ROBOTS_META = '<meta name="robots" content="noindex, nofollow">';

/** Pure HTML rewrite (exported for tests). `payload` is the raw `tree` query value. */
export function rewriteTreePageHtml(html: string, pathname: string, payload: string): string {
  const state = payload && payload.length <= MAX_ENCODED_LENGTH ? decodeTree(payload) : null;
  const clean = cleanTreePath(pathname);
  const canonical = `<link rel="canonical" href="${SITE}${clean}">`;
  // Exactly one canonical (same-language clean URL) followed by exactly one robots meta; nothing else in the head moves.
  let out = html.replace(/<meta name="robots" content="[^"]*">/g, '');
  if (/<link rel="canonical" href="[^"]*">/.test(out)) {
    out = out.replace(/<link rel="canonical" href="[^"]*">/, () => `${canonical}${ROBOTS_META}`);
  } else {
    out = out.replace('</head>', () => `${canonical}${ROBOTS_META}</head>`);
  }
  if (!state) return out.replace(/<meta property="og:url" content="[^"]*">/, '');
  const encoded = encodeURIComponent(payload);
  const shareUrl = `${SITE}${clean}?tree=${encoded}`;
  const imageUrl = `${SITE}/api/og/christmas-tree?tree=${encoded}`;
  const signature = formatSignature(state.from, state.lang as TreeLang);
  const ogTitle = `${state.title || signature} · ${signature} | Countelle`;
  out = setMeta(out, 'property', 'og:url', shareUrl);
  out = setMeta(out, 'property', 'og:image', imageUrl);
  out = setMeta(out, 'name', 'twitter:image', imageUrl);
  out = setMeta(out, 'property', 'og:title', ogTitle);
  out = setMeta(out, 'property', 'og:image:alt', `${state.title} — ${signature}`);
  // <title> and twitter:title deliberately stay the page's static title: names never reach <title>.
  return out;
}

export async function handleTreePageRequest(ctx: PagesContext): Promise<Response> {
  const url = new URL(ctx.request.url);
  if (!url.searchParams.has('tree')) return ctx.next();
  const upstream = await ctx.next();
  const headers = new Headers(upstream.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  const type = headers.get('Content-Type') ?? '';
  if (!upstream.ok || !type.includes('text/html')) return new Response(upstream.body, { status: upstream.status, headers });
  headers.delete('Content-Length');
  headers.delete('ETag');
  headers.set('Cache-Control', 'public, max-age=300');
  const html = rewriteTreePageHtml(await upstream.text(), url.pathname, url.searchParams.get('tree') ?? '');
  return new Response(html, { status: upstream.status, headers });
}
