/**
 * `?tree=` share links on the three tree pages (/christmas-tree/, /fr/sapin-de-noel-texte/, /es/arbol-de-navidad-texto/).
 *
 * Clean URLs pass straight through to the static page (indexable, canonical intact). A `?tree=` URL is a private,
 * user-generated share: it always gets `X-Robots-Tag: noindex, nofollow` + a robots meta, loses its canonical, and —
 * when the payload decodes — its og:url / og:image / titles point at this tree so chat apps show a personalized card.
 * Nothing is stored: the payload is decoded in memory for this response only.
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

/** Pure HTML rewrite (exported for tests). `payload` is the raw `tree` query value. */
export function rewriteTreePageHtml(html: string, pathname: string, payload: string): string {
  const state = payload && payload.length <= MAX_ENCODED_LENGTH ? decodeTree(payload) : null;
  let out = html.replace(/<link rel="canonical" href="[^"]*">/, '<meta name="robots" content="noindex, nofollow">');
  if (!out.includes('<meta name="robots" content="noindex, nofollow">')) {
    out = out.replace('</head>', '<meta name="robots" content="noindex, nofollow"></head>');
  }
  if (!state) return out.replace(/<meta property="og:url" content="[^"]*">/, '');
  const encoded = encodeURIComponent(payload);
  const shareUrl = `${SITE}${pathname}?tree=${encoded}`;
  const imageUrl = `${SITE}/api/og/christmas-tree?tree=${encoded}`;
  const signature = formatSignature(state.from, state.lang as TreeLang);
  const title = `${state.title || signature} · ${signature} | Countelle`;
  out = setMeta(out, 'property', 'og:url', shareUrl);
  out = setMeta(out, 'property', 'og:image', imageUrl);
  out = setMeta(out, 'name', 'twitter:image', imageUrl);
  out = setMeta(out, 'property', 'og:title', title);
  out = setMeta(out, 'name', 'twitter:title', title);
  out = setMeta(out, 'property', 'og:image:alt', `${state.title} — ${signature}`);
  const titleTag = `<title>${escapeHtml(title)}</title>`;
  out = out.replace(/<title>[^<]*<\/title>/, () => titleTag);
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
