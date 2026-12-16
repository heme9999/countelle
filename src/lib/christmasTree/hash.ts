/**
 * `#tree=` codec: TreeState ⇄ UTF-8 → Base64URL JSON. Versioned, size-capped, and defensive:
 * any malformed, oversized, or unknown-version payload decodes to `null` so the page can fall back
 * to the default preset. Decoded values are always re-normalized (plain text, fixed lengths).
 */
import { TREE_SCHEMA_VERSION, isPresetKey, normalizeTree, type TreeState } from './model';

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
    preset: isPresetKey(w.p) ? w.p : 'custom',
    title: w.t as string,
    subtitle: w.s as string,
    lines: w.l as string[],
    presents: w.g as string[],
    order: w.o === 'keep' ? 'keep' : 'length',
  });
}

export type HashReadResult = { status: 'none' } | { status: 'ok'; state: TreeState } | { status: 'invalid' };

/** Read `location.hash` (with or without the leading '#'). Other hash params are ignored. */
export function readTreeHash(hash: string): HashReadResult {
  const raw = (hash ?? '').replace(/^#/, '');
  if (!raw) return { status: 'none' };
  let payload: string | null = null;
  for (const part of raw.split('&')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq) === HASH_KEY) payload = part.slice(eq + 1);
  }
  if (payload === null) return { status: 'none' };
  const state = decodeTree(payload);
  return state ? { status: 'ok', state } : { status: 'invalid' };
}

export function buildShareUrl(origin: string, path: string, state: TreeState): EncodeResult {
  const enc = encodeTree(state);
  return enc.ok ? { ok: true, value: `${origin}${path}#${HASH_KEY}=${enc.value}` } : enc;
}
