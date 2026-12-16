/**
 * Tree link codec (`?tree=` for new links so social previews can be personalized, `#tree=` still read): TreeState ⇄ UTF-8 → Base64URL JSON. Versioned, size-capped, and defensive:
 * any malformed, oversized, or unknown-version payload decodes to `null` so the page can fall back
 * to the default preset. Decoded values are always re-normalized (plain text, fixed lengths).
 */
import { TREE_SCHEMA_VERSION, normalizeLang, normalizeTree, resolvePresetId, type TreeLang, type TreeState } from './model';

export const HASH_KEY = 'tree';
/** Max length of the encoded payload (characters after `#tree=`). Far above any realistic tree. */
export const MAX_ENCODED_LENGTH = 8192;

/** Compact wire format; short keys keep links short. */
interface WireTreeV1 {
  v: 1;
  p: string;
  t: string;
  s: string;
  l: string[];
  g: string[];
  o: 'length' | 'keep';
  /** Optional, additive (links made before To/From have none): omitted when empty / 'en'. */
  to?: string;
  from?: string;
  lang?: TreeLang;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) return null;
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export type EncodeResult = { ok: true; value: string } | { ok: false; reason: 'too-long' };

export function encodeTree(state: TreeState): EncodeResult {
  const t = normalizeTree(state);
  const wire: WireTreeV1 = { v: TREE_SCHEMA_VERSION, p: t.preset, t: t.title, s: t.subtitle, l: t.lines, g: t.presents, o: t.order };
  if (t.to) wire.to = t.to;
  if (t.from) wire.from = t.from;
  if (t.lang !== 'en') wire.lang = t.lang;
  const value = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(wire)));
  return value.length > MAX_ENCODED_LENGTH ? { ok: false, reason: 'too-long' } : { ok: true, value };
}

/** Decode the payload after `#tree=`. Returns null for anything invalid. */
export function decodeTree(encoded: string): TreeState | null {
  if (typeof encoded !== 'string' || encoded.length === 0 || encoded.length > MAX_ENCODED_LENGTH) return null;
  const bytes = base64UrlToBytes(encoded);
  if (!bytes) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const w = parsed as Partial<Record<keyof WireTreeV1, unknown>>;
  if (w.v !== TREE_SCHEMA_VERSION) return null;
  if (!Array.isArray(w.l)) return null;
  return normalizeTree({
    // Retired ids from older links (corporate, tech) and unknown ids map to a current preset.
    preset: resolvePresetId(w.p),
    title: w.t as string,
    subtitle: w.s as string,
    lines: w.l as string[],
    presents: w.g as string[],
    order: w.o === 'keep' ? 'keep' : 'length',
    // Missing in links made before To/From existed → '' / '' / 'en'; unknown lang → 'en'.
    to: typeof w.to === 'string' ? w.to : '',
    from: typeof w.from === 'string' ? w.from : '',
    lang: normalizeLang(w.lang),
  });
}

export type HashReadResult = { status: 'none' } | { status: 'ok'; state: TreeState } | { status: 'invalid' };

/**
 * Read `location.hash` (with or without the leading '#').
 * Only a hash that starts with `tree=` is a tree link: anything else (no hash, `#top`, `#faq-heading`,
 * `#x=1&tree=…`) is `none`, so the page opens the default tree silently. A `#tree=` hash that fails to
 * decode is `invalid` (the page shows the "incomplete or damaged" notice). Trailing `&key=value`
 * parameters after the payload (e.g. added by messaging apps) are ignored.
 */
export function readTreeHash(hash: string): HashReadResult {
  const raw = (hash ?? '').replace(/^#/, '');
  const prefix = `${HASH_KEY}=`;
  if (!raw.startsWith(prefix)) return { status: 'none' };
  const payload = raw.slice(prefix.length).split('&')[0]!;
  const state = decodeTree(payload);
  return state ? { status: 'ok', state } : { status: 'invalid' };
}

/**
 * Read a tree from the page URL: `?tree=<payload>` first (links made since To/From, so crawlers can see the
 * payload and render a personalized preview image), then the legacy `#tree=<payload>`. Unrelated query or hash
 * parameters (`?utm_source=…`, `#faq-heading`) are `none`.
 */
export function readTreeLocation(search: string, hash: string): HashReadResult {
  const params = new URLSearchParams((search ?? '').replace(/^\?/, ''));
  if (params.has(HASH_KEY)) {
    const state = decodeTree(params.get(HASH_KEY) ?? '');
    return state ? { status: 'ok', state } : { status: 'invalid' };
  }
  return readTreeHash(hash);
}

/** Share link: `${origin}${path}?tree=<payload>` (the payload is Base64URL, so it needs no further escaping). */
export function buildShareUrl(origin: string, path: string, state: TreeState): EncodeResult {
  const enc = encodeTree(state);
  return enc.ok ? { ok: true, value: `${origin}${path}?${HASH_KEY}=${enc.value}` } : enc;
}

/** The legacy `#tree=` form (kept for tests and for anyone building old-style links). */
export function buildHashShareUrl(origin: string, path: string, state: TreeState): EncodeResult {
  const enc = encodeTree(state);
  return enc.ok ? { ok: true, value: `${origin}${path}#${HASH_KEY}=${enc.value}` } : enc;
}
