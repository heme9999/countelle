/**
 * GET /api/og/christmas-tree?tree=<payload> — 1200×630 social preview for a shared text Christmas tree.
 *
 * - Invalid / oversized / missing payloads never touch WASM: the static /og/og-christmas.png is served.
 * - Dynamic rendering (resvg-wasm) only runs when env.OG_DYNAMIC === '1'. Measured locally it needs ~45 ms CPU
 *   warm and 100–250 ms cold, which exceeds the Workers Free 10 ms CPU limit (Error 1102), so by default the
 *   static image is served (200 image/png, X-OG-Fallback). Any render error also falls back; never a 5xx.
 * - Always `X-Robots-Tag: noindex, nofollow` (user-generated images are not for search results).
 * - Nothing is stored: the payload is decoded in memory for this one response (and the edge cache keyed by URL).
 */
import { MAX_ENCODED_LENGTH, decodeTree } from '../../../src/lib/christmasTree/hash';
import { buildOgSvg } from '../../../src/lib/christmasTree/ogScene';
import { rasterizeOgSvg } from '../../_shared/ogImage';
import type { PagesHandler } from '../../_shared/types';

export const FALLBACK_OG_PATH = '/og/og-christmas.png';

function baseHeaders(): Headers {
  const h = new Headers();
  h.set('Content-Type', 'image/png');
  h.set('X-Robots-Tag', 'noindex, nofollow');
  h.set('X-Content-Type-Options', 'nosniff');
  return h;
}

async function fallback(env: Parameters<PagesHandler>[0]['env'], url: URL, reason: string): Promise<Response> {
  const headers = baseHeaders();
  headers.set('Cache-Control', 'public, max-age=300');
  headers.set('X-OG-Fallback', reason);
  try {
    const res = env.ASSETS ? await env.ASSETS.fetch(new URL(FALLBACK_OG_PATH, url.origin)) : null;
    if (res && res.ok) return new Response(res.body, { status: 200, headers });
  } catch {
    /* fall through to a redirect */
  }
  headers.delete('Content-Type');
  headers.set('Location', FALLBACK_OG_PATH);
  return new Response(null, { status: 302, headers });
}

interface EdgeCache {
  match(req: Request): Promise<Response | undefined>;
  put(req: Request, res: Response): Promise<void>;
}
const edgeCache = (): EdgeCache | null => (globalThis as { caches?: { default?: EdgeCache } }).caches?.default ?? null;

export const onRequestGet: PagesHandler = async ({ request, env, waitUntil }) => {
  const url = new URL(request.url);
  const payload = url.searchParams.get('tree') ?? '';
  const state = payload && payload.length <= MAX_ENCODED_LENGTH ? decodeTree(payload) : null;
  if (!state) return fallback(env, url, 'invalid');
  if (env.OG_DYNAMIC !== '1') return fallback(env, url, 'disabled');

  const cacheKey = new Request(`https://countelle.com/api/og/christmas-tree?tree=${payload}`);
  const cache = edgeCache();
  const hit = await cache?.match(cacheKey).catch(() => undefined);
  if (hit) return hit;
  try {
    const png = await rasterizeOgSvg(buildOgSvg(state).svg, env, url.origin);
    const headers = baseHeaders();
    headers.set('Cache-Control', 'public, max-age=86400, s-maxage=604800, immutable');
    const res = new Response(png as unknown as BodyInit, { status: 200, headers });
    if (cache) waitUntil(cache.put(cacheKey, res.clone()).catch(() => {}));
    return res;
  } catch {
    return fallback(env, url, 'error');
  }
};
