/**
 * `?card=` share links on the three New Year wish card pages (/new-year-card/, /fr/carte-de-voeux-2027/,
 * /es/tarjeta-ano-nuevo-2027/).
 *
 * Clean URLs pass straight through to the static page (indexable, canonical intact). A `?card=` URL is a private,
 * user-generated share: it always gets `X-Robots-Tag: noindex, nofollow` + one robots meta, and its canonical points at
 * the same-language clean URL. The <title>, hreflang links, JSON-LD and og:image stay exactly as built (static, never
 * personalized); og:url is dropped. When the payload decodes, only og:title / og:image:alt name this card so chat apps
 * show it. Nothing is stored: the payload is decoded in memory only.
 */
import { MAX_CARD_PAYLOAD, decodeCard } from '../../src/lib/newYearCard/codec';
import { formatCardSignature } from '../../src/lib/newYearCard/model';
import { escapeHtml } from '../../src/lib/capsule/escaping';
import type { PagesContext } from './types';

const SITE = 'https://countelle.com';

/**
 * Every rewrite passes a replacer *function* to String.prototype.replace: user text (?card= title / from) must never
 * be a replacement *string*, where `$&`, `` $` ``, `$'`, `$1`, `$<name>` would be expanded into surrounding markup.
 * Values are HTML-escaped (& < > " ') before they enter an attribute.
 */
function setMeta(html: string, attr: 'property' | 'name', key: string, value: string): string {
  const re = new RegExp(`<meta ${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" content="[^"]*">`);
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(value)}">`;
  return html.replace(re, () => tag);
}

export const CARD_PATHS = ['/new-year-card/', '/fr/carte-de-voeux-2027/', '/es/tarjeta-ano-nuevo-2027/'] as const;

/** Map any request path (missing slash, other case) onto one of the three clean card paths. */
export function cleanCardPath(pathname: string): string {
  const withSlash = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return CARD_PATHS.find((p) => p === withSlash.toLowerCase()) ?? CARD_PATHS[0];
}

const ROBOTS_META = '<meta name="robots" content="noindex, nofollow">';

/** Pure HTML rewrite (exported for tests). `payload` is the raw `card` query value. */
export function rewriteCardPageHtml(html: string, pathname: string, payload: string): string {
  const state = payload && payload.length <= MAX_CARD_PAYLOAD ? decodeCard(payload) : null;
  const clean = cleanCardPath(pathname);
  const canonical = `<link rel="canonical" href="${SITE}${clean}">`;
  let out = html.replace(/<meta name="robots" content="[^"]*">/g, () => '');
  if (/<link rel="canonical" href="[^"]*">/.test(out)) {
    out = out.replace(/<link rel="canonical" href="[^"]*">/, () => `${canonical}${ROBOTS_META}`);
  } else {
    out = out.replace('</head>', () => `${canonical}${ROBOTS_META}</head>`);
  }
  out = out.replace(/<meta property="og:url" content="[^"]*">/, () => '');
  if (!state) return out;
  const signature = formatCardSignature(state.from, state.lang);
  const name = state.title || signature;
  out = setMeta(out, 'property', 'og:title', `${name} · ${signature} | Countelle`);
  out = setMeta(out, 'property', 'og:image:alt', `${name} — ${signature}`);
  // <title> and twitter:title deliberately stay the page's static title: names never reach <title>.
  return out;
}

export async function handleCardPageRequest(ctx: PagesContext): Promise<Response> {
  const url = new URL(ctx.request.url);
  if (!url.searchParams.has('card')) return ctx.next();
  const upstream = await ctx.next();
  const headers = new Headers(upstream.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  const type = headers.get('Content-Type') ?? '';
  if (!upstream.ok || !type.includes('text/html')) return new Response(upstream.body, { status: upstream.status, headers });
  headers.delete('Content-Length');
  headers.delete('ETag');
  headers.set('Cache-Control', 'public, max-age=300');
  const html = rewriteCardPageHtml(await upstream.text(), url.pathname, url.searchParams.get('card') ?? '');
  return new Response(html, { status: upstream.status, headers });
}
