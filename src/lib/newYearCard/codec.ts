/**
 * `?card=` link codec: CardState ⇄ UTF-8 JSON → Base64URL. Versioned, size-capped and defensive: any malformed,
 * oversized or unknown-version payload decodes to `null` so the page falls back to the default preset.
 * Decoded values are always re-normalized (plain text, fixed lengths). Nothing is stored anywhere.
 */
import { CARD_SCHEMA_VERSION, isCardPresetKey, normalizeCard, normalizeCardLang, type CardLang, type CardState } from './model';

export const CARD_PARAM = 'card';
/** Max length of the encoded payload. A full card with every field at its cap (and 4-byte emoji) stays below this. */
export const MAX_CARD_PAYLOAD = 6144;

/** Compact wire format; short keys keep links short. */
interface WireCardV1 {
  v: 1;
  p: string;
  t: string;
  s: string;
  w: string[];
  b: string[];
  to?: string;
  fr?: string;
  l?: CardLang;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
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

export type CardEncodeResult = { ok: true; value: string } | { ok: false; reason: 'too-long' };

export function encodeCard(state: CardState): CardEncodeResult {
  const c = normalizeCard(state);
  const wire: WireCardV1 = { v: CARD_SCHEMA_VERSION, p: c.preset, t: c.title, s: c.subtitle, w: c.wishes, b: c.badges };
  if (c.to) wire.to = c.to;
  if (c.from) wire.fr = c.from;
  if (c.lang !== 'en') wire.l = c.lang;
  const value = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(wire)));
  return value.length > MAX_CARD_PAYLOAD ? { ok: false, reason: 'too-long' } : { ok: true, value };
}

/** Decode a `card` payload. Returns null for anything invalid. */
export function decodeCard(encoded: unknown): CardState | null {
  if (typeof encoded !== 'string' || encoded.length === 0 || encoded.length > MAX_CARD_PAYLOAD) return null;
  const bytes = base64UrlToBytes(encoded);
  if (!bytes) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const w = parsed as Partial<Record<keyof WireCardV1, unknown>>;
  if (w.v !== CARD_SCHEMA_VERSION || !Array.isArray(w.w)) return null;
  return normalizeCard({
    preset: isCardPresetKey(w.p) ? w.p : undefined,
    lang: normalizeCardLang(w.l),
    title: typeof w.t === 'string' ? w.t : '',
    subtitle: typeof w.s === 'string' ? w.s : '',
    wishes: (w.w as unknown[]).map((x) => (typeof x === 'string' ? x : '')),
    badges: Array.isArray(w.b) ? (w.b as unknown[]).map((x) => (typeof x === 'string' ? x : '')) : [],
    to: typeof w.to === 'string' ? w.to : '',
    from: typeof w.fr === 'string' ? w.fr : '',
  });
}

export type CardReadResult = { status: 'none' } | { status: 'ok'; state: CardState } | { status: 'invalid' };

/** Read a card from `location.search`. No `card` parameter → none; one that fails to decode → invalid. */
export function readCardLocation(search: string): CardReadResult {
  const params = new URLSearchParams((search ?? '').replace(/^\?/, ''));
  if (!params.has(CARD_PARAM)) return { status: 'none' };
  const state = decodeCard(params.get(CARD_PARAM) ?? '');
  return state ? { status: 'ok', state } : { status: 'invalid' };
}

/** Share link: `${origin}${path}?card=<payload>` (Base64URL needs no further escaping). */
export function buildCardShareUrl(origin: string, path: string, state: CardState): CardEncodeResult {
  const enc = encodeCard(state);
  return enc.ok ? { ok: true, value: `${origin}${path}?${CARD_PARAM}=${enc.value}` } : enc;
}
